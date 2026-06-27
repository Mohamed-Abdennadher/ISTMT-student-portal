import { useState, useEffect } from 'react';
import { Search, CheckCircle, XCircle, FileText, Eye } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { apiFetch } from '../services/api';

export default function Absences() {
  const [absences, setAbsences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any | null>(null);

  const fetchAbsences = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/absences');
      if (data) setAbsences(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAbsences();
  }, []);

  const handleUpdateJustif = async (absenceId: string, justifId: string, statutAbsence: string, statutJustif: string) => {
    try {
      await apiFetch(`/api/absences/${absenceId}/justificatif/${justifId}/status`, {
        method: 'POST',
        body: JSON.stringify({ statutAbsence, statutJustif })
      });
      setSelected(null);
      fetchAbsences();
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = absences.filter(a => 
    a.student?.nom?.toLowerCase().includes(search.toLowerCase()) || 
    a.student?.prenom?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)]">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Suivi des Absences</h4>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher étudiant..."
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
                <th className="px-4 py-3">Étudiant</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Séance</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Justificatif</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Aucune absence enregistrée.</td></tr>
              ) : (
                filtered.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-[10px]">
                          {a.student?.nom?.charAt(0) || '?'}{a.student?.prenom?.charAt(0) || '?'}
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-slate-800">{a.student?.nom} {a.student?.prenom}</p>
                          <p className="text-[10px] text-slate-400">CIN: {a.student?.cin}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {a.dateAbsence ? new Date(a.dateAbsence).toLocaleDateString('fr-FR') : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {a.emploi?.typeSeance || 'Cours'} {a.emploi?.nomProfesseur ? `- ${a.emploi.nomProfesseur}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase
                        ${a.statutJustif === 'En attente' ? 'bg-amber-100 text-amber-700' : ''}
                        ${a.statutJustif === 'Validé' ? 'bg-emerald-100 text-emerald-700' : ''}
                        ${a.statutJustif === 'Refusé' ? 'bg-rose-100 text-rose-700' : ''}
                        ${!a.justificatif && !a.statutJustif ? 'bg-slate-100 text-slate-500' : ''}
                      `}>
                        {a.statutJustif || 'Non justifié'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {a.justificatif ? (
                        <button 
                          onClick={() => setSelected(a)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded text-[10px] font-bold hover:bg-slate-50 transition-colors"
                        >
                          <Eye className="w-3 h-3" /> Examiner
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Aucun doc.</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog.Root open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-xl shadow-xl z-50 overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 bg-slate-50/50">
              <Dialog.Title className="text-sm font-bold text-slate-900">
                Examen du Justificatif
              </Dialog.Title>
              <Dialog.Description className="text-xs text-slate-500 mt-1">
                Étudiant: {selected?.student?.nom} {selected?.student?.prenom}
              </Dialog.Description>
            </div>
            
            <div className="p-5 space-y-4">
              <div>
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Motif</h5>
                <p className="text-sm text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {selected?.justificatif?.motif || 'Aucun motif fourni'}
                </p>
              </div>
              <div>
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Document Joint</h5>
                <a 
                  href={selected?.justificatif?.fileUrl || '#'} 
                  target="_blank" 
                  rel="noreferrer"
                  className="flex items-center gap-2 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <div className="w-8 h-8 bg-indigo-50 text-[#1A237E] rounded flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-slate-800">Voir le fichier complet</p>
                    <p className="text-[10px] text-slate-500">Ouvre dans un nouvel onglet</p>
                  </div>
                </a>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => handleUpdateJustif(selected.id, selected.justificatif.id, 'non_justifie', 'refuse')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                Refuser
              </button>
              <button 
                onClick={() => handleUpdateJustif(selected.id, selected.justificatif.id, 'justifie', 'accepte')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Accepter
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
