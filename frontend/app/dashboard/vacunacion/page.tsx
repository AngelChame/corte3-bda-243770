'use client';
import { useState, useEffect } from 'react';
export default function VacunacionPage() {
  const [mascotas, setMascotas] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cacheHit, setCacheHit] = useState<boolean | null>(null);
  const [fetchTime, setFetchTime] = useState<number | null>(null);
  const fetchVacunacion = async () => {
    setLoading(true);
    setError(null);
    const start = performance.now();
    try {
      const role = localStorage.getItem('user_role') || 'recepcion';
      const vetId = localStorage.getItem('vet_id') || '';
      const tokenStr = `${role}:${vetId}`;
      const encodedToken = btoa(tokenStr);
      const res = await fetch(`http://localhost:3001/api/vacunacion-pendiente`, {
        headers: {
          'Authorization': `Bearer ${encodedToken}`
        }
      });
      const data = await res.json();
      const end = performance.now();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setMascotas(data.mascotas || []);
      setCacheHit(data.cache_hit);
      setFetchTime(end - start);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchVacunacion();
  }, []);
  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px'}}>
        <h1 className="page-title" style={{marginBottom: 0}}>Vacunación Pendiente</h1>
        <button className="btn-primary" onClick={fetchVacunacion} disabled={loading}>
          {loading ? 'Cargando...' : 'Actualizar y Medir'}
        </button>
      </div>
      {cacheHit !== null && fetchTime !== null && (
        <div className="glass-panel" style={{padding: '16px 24px', marginBottom: '24px', display: 'flex', gap: '24px', alignItems: 'center'}}>
          <div style={{fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px', color: cacheHit ? 'var(--success)' : 'var(--warning)'}}>
            <div style={{width: 12, height: 12, borderRadius: '50%', backgroundColor: cacheHit ? 'var(--success)' : 'var(--warning)'}}></div>
            {cacheHit ? 'CACHE HIT (Redis)' : 'CACHE MISS (PostgreSQL)'}
          </div>
          <div style={{color: 'var(--text-muted)'}}>
            Tiempo de respuesta: <span style={{color: 'var(--text-main)', fontWeight: 'bold'}}>{fetchTime.toFixed(2)} ms</span>
          </div>
        </div>
      )}
      {error && (
        <div className="glass-panel" style={{padding: '24px', borderColor: 'var(--danger)', color: 'var(--danger)'}}>
          <p>⚠️ Acceso denegado: {error}</p>
        </div>
      )}
      {!error && (
        <div className="card-grid">
          {mascotas.map((pet, i) => (
            <div key={`${pet.mascota_id}-${i}`} className="glass-panel pet-card">
              <h3>{pet.mascota_nombre} <span style={{fontSize: '0.8rem', fontWeight: 'normal', color: 'var(--text-muted)'}}>(ID: {pet.mascota_id})</span></h3>
              <div style={{display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-muted)', marginTop: '8px'}}>
                <p>💉 Vacuna: <span style={{color: 'var(--primary-color)', fontWeight: '600'}}>{pet.vacuna_nombre}</span></p>
                <p>📦 Stock: {pet.stock}</p>
                <p>👤 Dueño: {pet.dueno_nombre}</p>
                <p>📱 Temp: {pet.dueno_telefono}</p>
              </div>
            </div>
          ))}
          {mascotas.length === 0 && !loading && <p>No hay vacunaciones pendientes.</p>}
        </div>
      )}
    </div>
  );
}
