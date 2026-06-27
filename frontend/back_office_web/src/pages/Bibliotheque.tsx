import React, { useState, useEffect } from 'react';
import { Search, Book, User, Calendar, Tag, Plus, Trash2 } from 'lucide-react';
import { apiFetch } from '../services/api';

export default function Bibliotheque() {
  const [bibliotheque, setBibliotheque] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [titre, setTitre] = useState('');
  const [auteur, setAuteur] = useState('');
  const [type, setType] = useState('Livre');
  const [annee, setAnnee] = useState('');
  const [specialiteId, setSpecialiteId] = useState('');
  const [specialites, setSpecialites] = useState<any[]>([]);

  const fetchBibliotheque = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/bibliotheque');
      if (data) setBibliotheque(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchSpecialites = async () => {
    try {
      const data = await apiFetch('/api/specialites');
      if (data) setSpecialites(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchBibliotheque();
    fetchSpecialites();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre || !auteur || !annee) return;

    try {
      await apiFetch('/api/bibliotheque', {
        method: 'POST',
        body: JSON.stringify({ 
          titre, 
          auteur, 
          type, 
          annee: parseInt(annee), 
          specialiteId: specialiteId || null 
        })
      });
      setTitre('');
      setAuteur('');
      setAnnee('');
      setType('Livre');
      setSpecialiteId('');
      fetchBibliotheque();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet élément ?')) return;
    try {
      await apiFetch(`/api/bibliotheque/${id}`, { method: 'DELETE' });
      fetchBibliotheque();
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = bibliotheque.filter(b => 
    b.titre?.toLowerCase().includes(search.toLowerCase()) || 
    b.auteur?.toLowerCase().includes(search.toLowerCase()) ||
    b.referenceCode?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-140px)]">
      <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Ressources de la Bibliothèque</h4>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher livre, auteur, réf..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <span className="text-slate-500 text-sm">Chargement...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center h-32">
              <span className="text-slate-500 text-sm">Aucune ressource trouvée.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-md transition-shadow bg-white">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase rounded flex items-center gap-1">
                        <Book className="w-3 h-3" /> {item.type}
                      </span>
                      <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded ${
                        item.disponibilite === 'Disponible' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {item.disponibilite}
                      </span>
                    </div>
                    <h5 className="font-bold text-sm text-slate-800 mb-1 truncate" title={item.titre}>{item.titre}</h5>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-2">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate max-w-[200px]">{item.auteur || 'Inconnu'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.annee || 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono text-[10px] bg-slate-100 px-1 py-0.5 rounded">{item.referenceCode}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="shrink-0 flex items-center justify-end sm:justify-center">
                    <button onClick={() => handleDelete(item.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Form */}
      <div className="w-full lg:w-80 bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col shrink-0">
        <h4 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#1A237E]" />
          Nouvelle Ressource
        </h4>
        <form onSubmit={handleSubmit} className="space-y-4 flex-1">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Titre</label>
            <input 
              type="text" 
              value={titre}
              onChange={e => setTitre(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]" 
              placeholder="Titre du livre/document"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Auteur</label>
            <input 
              type="text" 
              value={auteur}
              onChange={e => setAuteur(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]" 
              placeholder="Nom de l'auteur"
              required
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Type</label>
              <select 
                value={type}
                onChange={e => setType(e.target.value)}
                className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
              >
                <option>Livre</option>
                <option>Manuel</option>
                <option>Thèse</option>
                <option>PFE</option>
                <option>Mémoire</option>
              </select>
            </div>
            <div className="w-24">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Année</label>
              <input 
                type="number" 
                value={annee}
                onChange={e => setAnnee(e.target.value)}
                className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]" 
                placeholder="Ex: 2023"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Spécialité (Optionnelle)</label>
            <select 
              value={specialiteId}
              onChange={e => setSpecialiteId(e.target.value)}
              className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            >
              <option value="">Général</option>
              {specialites.map(s => (
                <option key={s.id} value={s.id}>{s.nom}</option>
              ))}
            </select>
          </div>
          
          <button type="submit" className="w-full py-2 mt-4 bg-[#1A237E] text-white rounded font-bold text-xs hover:bg-indigo-700 transition-colors">
            Ajouter à la bibliothèque
          </button>
        </form>
      </div>
    </div>
  );
}
