import React, { useState, useEffect } from 'react';
import { Search, Plus, Calendar, AlertCircle, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';

export default function Annonces() {
  const [annonces, setAnnonces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form state
  const [titre, setTitre] = useState('');
  const [categorie, setCategorie] = useState('Scolarité');
  const [contenu, setContenu] = useState('');
  const [urgent, setUrgent] = useState(false);

  const fetchAnnonces = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/annonces');
      if (data) setAnnonces(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnonces();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre || !contenu) return;

    try {
      await apiFetch('/api/annonces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titre, categorie, contenu, urgent })
      });
      setTitre('');
      setContenu('');
      setUrgent(false);
      fetchAnnonces();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cette annonce ?')) return;
    try {
      await apiFetch(`/api/annonces/${id}`, { method: 'DELETE' });
      fetchAnnonces();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-140px)]">
      {/* List */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Annonces Publiées</h4>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher une annonce..."
              className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            />
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4 space-y-4">
          {loading ? (
            <div className="text-center text-xs text-slate-500 py-8">Chargement...</div>
          ) : annonces.length === 0 ? (
            <div className="text-center text-xs text-slate-500 py-8">Aucune annonce trouvée.</div>
          ) : (
            annonces.map((a: any) => (
              <div key={a.id} className={`p-4 rounded-lg border ${a.urgent ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-white'}`}>
                <div className="flex justify-between items-start mb-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${a.urgent ? 'bg-red-200 text-red-800' : 'bg-slate-100 text-slate-600'}`}>
                    {a.categorie}
                  </span>
                  <div className="flex gap-3 items-center">
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(a.publishedAt).toLocaleDateString('fr-FR')}
                    </span>
                    <button onClick={() => handleDelete(a.id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h5 className={`text-sm font-bold ${a.urgent ? 'text-red-900' : 'text-slate-800'}`}>{a.titre}</h5>
                <p className={`text-xs mt-1 line-clamp-2 ${a.urgent ? 'text-red-800/80' : 'text-slate-600'}`}>{a.contenu}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Form */}
      <div className="w-full lg:w-80 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col shrink-0">
        <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#1A237E]" />
          Nouvelle Annonce
        </h4>
        <form onSubmit={handleSubmit} className="space-y-4 flex-1">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Titre</label>
            <input 
              type="text" 
              value={titre}
              onChange={e => setTitre(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]" 
              placeholder="Objet de l'annonce"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Catégorie</label>
            <select 
              value={categorie}
              onChange={e => setCategorie(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            >
              <option>Scolarité</option>
              <option>Examens</option>
              <option>Stages</option>
              <option>Événements</option>
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Contenu</label>
            <textarea 
              value={contenu}
              onChange={e => setContenu(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs min-h-[120px] focus:outline-none focus:ring-1 focus:ring-[#1A237E]" 
              placeholder="Détails de l'annonce..."
              required
            />
          </div>
          <div className="flex items-center gap-2 py-1">
            <input 
              type="checkbox" 
              id="urgent" 
              checked={urgent}
              onChange={e => setUrgent(e.target.checked)}
              className="rounded text-[#D32F2F] focus:ring-[#D32F2F] w-4 h-4"
            />
            <label htmlFor="urgent" className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1">
              Urgent
              <AlertCircle className="w-3 h-3 text-[#D32F2F]" />
            </label>
          </div>
          <button type="submit" className="w-full py-2 mt-4 bg-[#D32F2F] text-white rounded font-bold text-xs hover:bg-red-700 transition-colors">
            Publier l'annonce
          </button>
        </form>
      </div>
    </div>
  );
}
