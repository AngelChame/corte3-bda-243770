'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  useEffect(() => {
    const userRole = localStorage.getItem('user_role');
    if (!userRole) {
      router.push('/');
    } else {
      setRole(userRole);
    }
  }, [router]);
  const handleLogout = () => {
    localStorage.removeItem('user_role');
    localStorage.removeItem('vet_id');
    router.push('/');
  };
  if (!role) return null;
  return (
    <div className="app-container">
      <aside className="sidebar">
        <div>
          <h2>Clínica Vet</h2>
          <span style={{color: 'var(--text-muted)', fontSize: '0.9rem', textTransform: 'capitalize'}}>Rol: {role}</span>
        </div>
        <nav style={{display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px'}}>
          <Link href="/dashboard" className="btn-outline" style={{textAlign: 'left', border: 'none'}}>Inicio</Link>
          <Link href="/dashboard/mascotas" className="btn-outline" style={{textAlign: 'left', border: 'none'}}>Buscar Mascotas</Link>
          <Link href="/dashboard/vacunacion" className="btn-outline" style={{textAlign: 'left', border: 'none'}}>Vacunación Pendiente</Link>
        </nav>
        <div style={{marginTop: 'auto'}}>
          <button className="btn-outline" style={{width: '100%', borderColor: 'var(--danger)', color: 'var(--danger)'}} onClick={handleLogout}>
            Cerrar Sesión
          </button>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
