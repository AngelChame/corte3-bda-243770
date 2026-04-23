'use client';
import { useState, useEffect } from 'react';
export default function MascotasPage() {
  const [query, setQuery] = useState('');
  const [mascotas, setMascotas] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fetchMascotas = async (searchQuery: string = '') => {
    setLoading(true);
    setError(null);
    try {
      const role = localStorage.getItem('user_role') || 'recepcion';
      const vetId = localStorage.getItem('vet_id') || '';
      const tokenStr = `${role}:${vetId}`;
      const encodedToken = btoa(tokenStr);
      const res = await fetch(`http://localhost:3001/api/mascotas?q=${encodeURIComponent(searchQuery)}`, {
        headers: {
          'Authorization': `Bearer ${encodedToken}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      setMascotas(data.mascotas || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchMascotas();
  }, []);
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchMascotas(query);
  };
  return (
    <div>
      <h1 className="page-title">Directorio de Mascotas</h1>
      <div className="glass-panel" style={{padding: '24px', marginBottom: '32px'}}>
        <form onSubmit={handleSearch} style={{display: 'flex', gap: '16px'}}>
          <input 
            type="text" 
            className="input-elegant" 
            placeholder="Buscar por nombre de mascota... (Prueba inyección SQL aquí: ' OR '1'='1)" 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>
        {error && <p style={{color: 'var(--danger)', marginTop: '16px'}}>{error}</p>}
      </div>
      <div className="card-grid">
        {mascotas.length === 0 && !loading && !error && (
          <p style={{color: 'var(--text-muted)'}}>No se encontraron mascotas.</p>
        )}
        {mascotas.map(pet => (
          <div key={pet.id} className="glass-panel pet-card">
            <h3>{pet.nombre}</h3>
            <div style={{display: 'flex', flexDirection: 'column', gap: '8px', color: 'var(--text-muted)'}}>
              <p>🧬 Especie: {pet.especie}</p>
              <p>🎂 Nacimiento: {new Date(pet.fecha_nacimiento).toLocaleDateString()}</p>
              <p>👤 Dueño ID: {pet.dueno_id}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
