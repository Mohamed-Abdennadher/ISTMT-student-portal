import { useState, useEffect } from 'react';
import { Search, CheckCircle, ArrowRightCircle, Eye, X, XCircle } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { apiFetch } from '../services/api';

export default function Reclamations() {
  const [reclamations, setReclamations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [selected, setSelected] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const fetchReclamations = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/reclamations');
      if (data && !data.error) setReclamations(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReclamations();
  }, []);

  const updateStatus = async (id: string, statut: string) => {
    try {
      await apiFetch(`/api/reclamations/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statut })
      });
      fetchReclamations();
      if (selected && selected.id === id) {
        setSelected({ ...selected, statut });
        if (statut === 'traite' || statut === 'rejete') {
          setIsDialogOpen(false);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handlePrendreEnCharge = (r: any) => {
    if (r.statut === 'en_attente') {
      updateStatus(r.id, 'en_cours');
      setSelected({ ...r, statut: 'en_cours' });
    } else {
      setSelected(r);
    }
    setIsDialogOpen(true);
  };

  const filtered = reclamations.filter(r => 
    r.titre?.toLowerCase().includes(search.toLowerCase()) || 
    r.student?.nom?.toLowerCase().includes(search.toLowerCase()) ||
    r.referenceCode?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)]">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Gestion des Réclamations</h4>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher une réclamation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Référence / Titre</th>
                <th className="px-4 py-3">Étudiant</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Aucune réclamation trouvée.</td></tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-xs text-slate-800">{r.titre}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{r.referenceCode} • {r.typeReclamation}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-[10px]">
                          {r.student?.nom?.charAt(0) || '?'}{r.student?.prenom?.charAt(0) || '?'}
                        </div>
                        <span className="text-xs text-slate-700 font-medium">{r.student?.nom} {r.student?.prenom}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(r.submittedAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase
                        ${r.statut === 'en_attente' ? 'bg-amber-100 text-amber-700' : ''}
                        ${r.statut === 'en_cours' ? 'bg-blue-100 text-blue-700' : ''}
                        ${r.statut === 'traite' ? 'bg-emerald-100 text-emerald-700' : ''}
                        ${r.statut === 'rejete' ? 'bg-rose-100 text-rose-700' : ''}
                      `}>
                        {r.statut === 'en_attente' ? 'En attente' :
                         r.statut === 'en_cours' ? 'En cours' :
                         r.statut === 'traite' ? 'Traité' :
                         r.statut === 'rejete' ? 'Rejetée' : r.statut}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.statut === 'en_attente' ? (
                        <button 
                          onClick={() => handlePrendreEnCharge(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[10px] font-bold hover:bg-blue-100 transition-colors"
                        >
                          <ArrowRightCircle className="w-3 h-3" /> Prendre en charge
                        </button>
                      ) : (
                        <button 
                          onClick={() => handlePrendreEnCharge(r)}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-slate-50 text-slate-700 border border-slate-200 rounded text-[10px] font-bold hover:bg-slate-100 transition-colors"
                        >
                          <Eye className="w-3 h-3" /> Voir détails
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-xl shadow-xl w-full max-w-2xl z-50 overflow-hidden flex flex-col max-h-[90vh]">
            {selected && (
              <>
                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
                  <Dialog.Title className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    Réclamation {selected.referenceCode}
                  </Dialog.Title>
                  <Dialog.Close className="text-slate-400 hover:text-slate-600">
                    <X className="w-4 h-4" />
                  </Dialog.Close>
                </div>
                
                <div className="p-6 overflow-y-auto flex-1 space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Détails de la réclamation</h3>
                      <p className="text-sm font-medium text-slate-800">{selected.titre}</p>
                      <p className="text-xs text-slate-500 mt-1">Type: {selected.typeReclamation}</p>
                      <p className="text-xs text-slate-500 mt-1">Date: {new Date(selected.submittedAt).toLocaleDateString('fr-FR')}</p>
                    </div>
                    <div>
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Étudiant</h3>
                      <p className="text-sm font-medium text-slate-800">{selected.student?.nom} {selected.student?.prenom}</p>
                      <p className="text-xs text-slate-500 mt-1">CIN: {selected.student?.cin || 'N/A'}</p>
                      <p className="text-xs text-slate-500 mt-1">Niveau: {selected.student?.niveauEtudes || 'N/A'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-2">Description</h3>
                    <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 whitespace-pre-wrap border border-slate-100">
                      {selected.description || <span className="italic text-slate-400">Aucune description fournie.</span>}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-between items-center">
                  <div>
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase
                      ${selected.statut === 'en_attente' ? 'bg-amber-100 text-amber-700' : ''}
                      ${selected.statut === 'en_cours' ? 'bg-blue-100 text-blue-700' : ''}
                      ${selected.statut === 'traite' ? 'bg-emerald-100 text-emerald-700' : ''}
                      ${selected.statut === 'rejete' ? 'bg-rose-100 text-rose-700' : ''}
                    `}>
                      Statut actuel : {selected.statut === 'en_attente' ? 'En attente' :
                                       selected.statut === 'en_cours' ? 'En cours' :
                                       selected.statut === 'traite' ? 'Traité' :
                                       selected.statut === 'rejete' ? 'Rejetée' : selected.statut}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {selected.statut === 'en_cours' && (
                      <>
                        <button 
                          onClick={() => updateStatus(selected.id, 'rejete')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-rose-200 text-rose-600 rounded text-xs font-bold hover:bg-rose-50 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Rejeter
                        </button>
                        <button 
                          onClick={() => updateStatus(selected.id, 'traite')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-bold hover:bg-emerald-700 transition-colors"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Marquer comme Traité
                        </button>
                      </>
                    )}
                    {(selected.statut === 'traite' || selected.statut === 'rejete') && (
                      <Dialog.Close className="px-4 py-2 bg-slate-200 text-slate-700 rounded text-xs font-bold hover:bg-slate-300 transition-colors">
                        Fermer
                      </Dialog.Close>
                    )}
                  </div>
                </div>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
