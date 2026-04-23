'use client';
export default function DashboardHome() {
  return (
    <div>
      <h1 className="page-title">Bienvenido al Sistema</h1>
      <div className="glass-panel" style={{padding: '24px'}}>
        <p style={{fontSize: '1.2rem', marginBottom: '16px'}}>Has iniciado sesión de manera segura. Desde el menú lateral puedes acceder a:</p>
        <ul style={{listStyleType: 'disc', marginLeft: '24px', color: 'var(--text-muted)'}}>
          <li>Búsqueda de Mascotas (Protegido por Inyección SQL y RLS)</li>
          <li>Vacunación Pendiente (Optimizado con Caché Redis)</li>
        </ul>
      </div>
    </div>
  );
}
