import React, { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import type { CredentialResponse } from '@react-oauth/google';
import axios from 'axios';
import { API_URL } from '../api';
import { guardarSesion } from '../auth';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

export const GoogleAuthPopupPage: React.FC = () => {
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    document.title = 'Acceder: Cuentas de Google';
  }, []);

  const cerrarVentana = () => {
    window.close();
  };

  const handleSuccess = async (respuesta: CredentialResponse) => {
    if (!respuesta.credential) {
      setErrorMsg('Google no devolvió una credencial válida.');
      return;
    }
    setErrorMsg('');
    setCargando(true);
    try {
      const respuestaApi = await axios.post(`${API_URL}/auth/google`, {
        credential: respuesta.credential,
      });
      guardarSesion(respuestaApi.data);

      if (window.opener) {
        window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS' }, '*');
      }

      localStorage.setItem('titanv_auth_sync', Date.now().toString());

      setTimeout(() => window.close(), 300);
    } catch (error: any) {
      setErrorMsg(
        error.response?.data?.detail || error.message || 'No se pudo iniciar sesión con Google.'
      );
      setCargando(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f1f3f4',
        fontFamily: 'Roboto, Arial, sans-serif',
        padding: '24px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '40px 32px 28px',
          boxSizing: 'border-box',
          textAlign: 'center',
        }}
      >
        <div style={{ marginBottom: '8px' }}>
          <span
            style={{
              fontFamily: "'Product Sans', Roboto, sans-serif",
              fontSize: '24px',
              fontWeight: 500,
              letterSpacing: '-0.5px',
            }}
          >
            <span style={{ color: '#4285F4' }}>G</span>
            <span style={{ color: '#EA4335' }}>o</span>
            <span style={{ color: '#FBBC05' }}>o</span>
            <span style={{ color: '#4285F4' }}>g</span>
            <span style={{ color: '#34A853' }}>l</span>
            <span style={{ color: '#EA4335' }}>e</span>
          </span>
        </div>

        <h1 style={{ fontSize: '22px', fontWeight: 400, color: '#202124', margin: '0 0 6px' }}>
          Acceder
        </h1>
        <p style={{ fontSize: '14px', color: '#5f6368', margin: '0 0 24px' }}>
          Usa tu Cuenta de Google
        </p>

        {errorMsg && (
          <div style={{ color: '#d93025', fontSize: '13px', marginBottom: '16px' }}>
            {errorMsg}
          </div>
        )}

        {CLIENT_ID ? (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            {cargando ? (
              <span style={{ fontSize: '14px', color: '#5f6368' }}>Conectando con Google...</span>
            ) : (
              <GoogleLogin
                onSuccess={handleSuccess}
                onError={() => setErrorMsg('No se pudo completar el login con Google.')}
                useOneTap={false}
              />
            )}
          </div>
        ) : (
          <p style={{ fontSize: '13px', color: '#d93025' }}>
            Google no está configurado. Falta la variable VITE_GOOGLE_CLIENT_ID.
          </p>
        )}

        <button
          type="button"
          onClick={cerrarVentana}
          disabled={cargando}
          style={{
            marginTop: '24px',
            background: 'none',
            border: 'none',
            color: '#1a73e8',
            fontSize: '14px',
            fontWeight: 500,
            cursor: cargando ? 'not-allowed' : 'pointer',
            padding: '8px 16px',
          }}
        >
          Cerrar
        </button>
      </div>
    </div>
  );
};

export default GoogleAuthPopupPage;
