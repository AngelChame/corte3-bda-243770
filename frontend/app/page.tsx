'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const handleLogin = async (role: string, vetId: string | null = null) => {
    setLoading(true);
    localStorage.setItem('user_role', role);
    if (vetId) {
      localStorage.setItem('vet_id', vetId);
    } else {
      localStorage.removeItem('vet_id');
    }
    setTimeout(() => {
      router.push('/dashboard');
    }, 600);
  };
  return (
    <div className="auth-wrapper">
      <div className="glass-panel auth-box">
        <h1 className="page-title">Clínica Vet Segura</h1>
        <p style={{ color: 'var(--text-muted)' }}>Selecciona tu rol de acceso</p>
        <div className="role-selector">
          <button 
            className="role-btn"
            onClick={() => handleLogin('veterinario', '1')}
            disabled={loading}
          >
            👨‍⚕️ Veterinario (Dr. López - ID: 1)
          </button>
          <button 
            className="role-btn"
            onClick={() => handleLogin('veterinario', '2')}
            disabled={loading}
          >
            👩‍⚕️ Veterinario (Dra. García - ID: 2)
          </button>
          <button 
            className="role-btn"
            onClick={() => handleLogin('recepcion')}
            disabled={loading}
          >
            💁 Recepción
          </button>
          <button 
            className="role-btn"
            onClick={() => handleLogin('administrador')}
            disabled={loading}
          >
            🔐 Administrador
          </button>
        </div>
        {loading && <p style={{ marginTop: '20px', color: 'var(--primary-color)' }}>Autenticando...</p>}
      </div>
    </div>
  );
}
