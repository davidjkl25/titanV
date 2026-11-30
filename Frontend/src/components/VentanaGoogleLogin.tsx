import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import type { CredentialResponse } from '@react-oauth/google';
import axios from 'axios';
import { API_URL } from '../api';
import { guardarSesion } from '../auth';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';

interface VentanaGoogleLoginProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const VentanaGoogleLogin: React.FC<VentanaGoogleLoginProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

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
      localStorage.setItem('titanv_auth_sync', Date.now().toString());
      onSuccess();
    } catch (error: any) {
      setErrorMsg(
        error.response?.data?.detail || error.message || 'No se pudo iniciar sesión con Google.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(0, 0, 0, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        fontFamily: 'Roboto, Arial, sans-serif',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !cargando) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '36px 32px 28px',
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

        <h2 style={{ fontSize: '20px', fontWeight: 400, color: '#202124', margin: '0 0 6px' }}>
          Iniciar sesión
        </h2>
        <p style={{ fontSize: '14px', color: '#5f6368', margin: '0 0 24px' }}>
          Usa tu cuenta de Google para entrar a Titan V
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
          onClick={onClose}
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
          Cancelar
        </button>
      </div>
    </div>
  );
};
