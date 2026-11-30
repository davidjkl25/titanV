import os

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app import models  # noqa: F401
from app.core.database import Base, engine
from app.routers.auth_router import router as auth_router
from app.routers.bitacora_router import router as bitacora_router
from app.routers.colaborador_router import router as colaborador_router
from app.routers.evidencia_router import router as evidencia_router
from app.routers.invitacion_router import router as invitacion_router
from app.routers.material_router import router as material_router
from app.routers.movimiento_router import router as movimiento_router
from app.routers.proyecto_router import router as proyecto_router
from app.routers.solicitud_router import router as solicitud_router
from app.routers.subcontratista_router import router as subcontratista_router
from app.routers.tarea_router import router as tarea_router
from app.routers.turno_router import router as turno_router
from app.routers.usuario_router import router as usuario_router


def _limpiar_origen(valor: str) -> str:
    return valor.strip().strip('"').strip("'").strip().rstrip("/")


def _origenes_permitidos() -> list[str]:
    origenes = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://titanv-1.onrender.com",
    ]
    for variable in ("CORS_ORIGINS", "FRONTEND_URL"):
        valor = os.getenv(variable, "")
        for origen in valor.split(","):
            origen = _limpiar_origen(origen)
            if origen and origen not in origenes:
                origenes.append(origen)
    return origenes


def _asegurar_esquema() -> None:
    try:
        Base.metadata.create_all(bind=engine)
        if engine.dialect.name == "postgresql":
            with engine.begin() as conexion:
                conexion.execute(text("""
                    CREATE OR REPLACE FUNCTION validar_stock_antes_de_movimiento()
                    RETURNS TRIGGER AS $$
                    DECLARE
                        stock_actual FLOAT;
                    BEGIN
                        IF NEW.tipo_movimiento = 'Salida' THEN
                            SELECT cantidad_disponible INTO stock_actual
                            FROM inventario_obras
                            WHERE proyecto_id = NEW.proyecto_id AND material_id = NEW.material_id;

                            IF stock_actual IS NULL THEN
                                RAISE EXCEPTION
                                    'No hay inventario registrado para el material % en el proyecto %',
                                    NEW.material_id, NEW.proyecto_id;
                            END IF;

                            IF stock_actual < NEW.cantidad THEN
                                RAISE EXCEPTION
                                    'Stock insuficiente: disponible %, solicitado % (material %, proyecto %)',
                                    stock_actual, NEW.cantidad, NEW.material_id, NEW.proyecto_id;
                            END IF;
                        END IF;

                        RETURN NEW;
                    END;
                    $$ LANGUAGE plpgsql;
                """))
                conexion.execute(text("DROP TRIGGER IF EXISTS trigger_validar_stock ON historial_movimientos"))
                conexion.execute(text("""
                    CREATE TRIGGER trigger_validar_stock
                        BEFORE INSERT ON historial_movimientos
                        FOR EACH ROW
                        EXECUTE FUNCTION validar_stock_antes_de_movimiento();
                """))
        print("[Titan V OK] Esquema de base de datos verificado.")
    except Exception as error:
        print(f"[Titan V WARN] No se pudo verificar el esquema de la base de datos: {error}")


_asegurar_esquema()

app = FastAPI(title="Titan V API", version="1.0.0")


@app.exception_handler(RequestValidationError)
async def validacion_amigable(request, exc: RequestValidationError):
    mensajes = []
    for error in exc.errors():
        campo = ".".join(str(parte) for parte in error["loc"][1:]) or "cuerpo"
        mensajes.append(f"{campo}: {error['msg']}")
    return JSONResponse(status_code=422, content={"detail": "; ".join(mensajes)})


app.add_middleware(
    CORSMiddleware,
    allow_origins=_origenes_permitidos(),
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_ROUTERS = [
    auth_router,
    usuario_router,
    proyecto_router,
    colaborador_router,
    material_router,
    tarea_router,
    turno_router,
    movimiento_router,
    evidencia_router,
    invitacion_router,
    solicitud_router,
    subcontratista_router,
    bitacora_router,
]
for router in API_ROUTERS:
    app.include_router(router, prefix="/api")


@app.get("/")
def read_root():
    return {"status": "online"}
