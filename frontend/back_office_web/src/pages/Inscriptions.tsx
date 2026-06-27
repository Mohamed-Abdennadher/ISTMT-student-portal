import { useEffect, useState } from 'react';
import { Search, CheckCircle, XCircle, FileText, Download } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { apiFetch } from '../services/api';

export default function Inscriptions() {
  const [inscriptions, setInscriptions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Detail View State
  const [selected, setSelected] = useState<any | null>(null);
  const [documents, setDocuments] = useState<any[]>([]);
  const [feedback, setFeedback] = useState('');

  const fetchPending = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/inscriptions/pending');
      setInscriptions(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleSelect = async (ins: any) => {
    setSelected(ins);
    // Fetch docs
    try {
      const data = await apiFetch(`/api/inscriptions/${ins.id}/documents`);
      setDocuments(data);
    } catch(e) {
      console.error(e);
    }
  };

  const handleApprove = async () => {
    if (!selected) return;
    await apiFetch(`/api/inscriptions/${selected.id}/approve`, { method: 'POST' });
    setSelected(null);
    fetchPending();
  };

  const handleReject = async () => {
    if (!selected || !feedback) return;
    await apiFetch(`/api/inscriptions/${selected.id}/reject`, { 
      method: 'POST',
      body: JSON.stringify({ adminFeedback: feedback })
    });
    setSelected(null);
    setFeedback('');
    fetchPending();
  };

  const filtered = inscriptions.filter(i => 
    i.student?.nom?.toLowerCase().includes(search.toLowerCase()) || 
    i.student?.prenom?.toLowerCase().includes(search.toLowerCase()) ||
    i.student?.cin?.includes(search)
  );

  return (
    <div className="space-y-6">
      {/* Removed old title header */}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)]">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Registre des Inscriptions</h4>
          <div className="relative w-64">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un étudiant..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3">Étudiant</th>
                <th className="px-4 py-3">CIN</th>
                <th className="px-4 py-3">Date Naissance</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">Chargement...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500 text-xs">Aucune demande en attente.</td></tr>
              ) : (
                filtered.map((ins) => (
                  <tr key={ins.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded bg-blue-100 text-[#1A237E] flex items-center justify-center font-bold text-[10px]">
                          {ins.student?.nom?.charAt(0) || ''}{ins.student?.prenom?.charAt(0) || ''}
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-slate-700">{ins.student?.nom} {ins.student?.prenom}</p>
                          <p className="text-[10px] text-slate-400">{ins.student?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{ins.student?.cin}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{ins.student?.dateNaissance}</td>
                    <td className="px-4 py-3 text-right">
                      <button 
                        onClick={() => handleSelect(ins)}
                        className="px-2 py-1 bg-[#1A237E] text-white rounded text-[10px] font-bold hover:bg-blue-900 transition-colors"
                      >
                        Valider
                      </button>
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
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl bg-white rounded-xl shadow-xl z-50 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-200 bg-slate-50/50">
              <Dialog.Title className="text-xl font-semibold text-slate-900">
                Dossier: {selected?.student?.nom} {selected?.student?.prenom}
              </Dialog.Title>
              <Dialog.Description className="text-sm text-slate-500 mt-1">
                CIN: {selected?.student?.cin} • Email: {selected?.student?.email}
              </Dialog.Description>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">Informations de l'étudiant</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                  <div><span className="text-slate-500">Nom:</span> <span className="font-medium">{selected?.student?.nom}</span></div>
                  <div><span className="text-slate-500">Prénom:</span> <span className="font-medium">{selected?.student?.prenom}</span></div>
                  <div><span className="text-slate-500">CIN:</span> <span className="font-medium">{selected?.student?.cin}</span></div>
                  <div><span className="text-slate-500">Email:</span> <span className="font-medium">{selected?.student?.email}</span></div>
                  <div><span className="text-slate-500">Date de Naissance:</span> <span className="font-medium">{selected?.student?.dateNaissance}</span></div>
                  <div><span className="text-slate-500">Lieu de Naissance:</span> <span className="font-medium">{selected?.student?.lieuNaissance}</span></div>
                  <div><span className="text-slate-500">Genre:</span> <span className="font-medium">{selected?.student?.genre}</span></div>
                  <div><span className="text-slate-500">Téléphone:</span> <span className="font-medium">{selected?.student?.tel}</span></div>
                  <div className="col-span-2"><span className="text-slate-500">Adresse:</span> <span className="font-medium">{selected?.student?.adresse}</span></div>
                  <div><span className="text-slate-500">Niveau:</span> <span className="font-medium">{selected?.student?.niveau}</span></div>
                  {/* Assuming specialiteId and groupeId could be joined later or just shown as ID for now */}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">Documents fournis</h3>
                {documents.length === 0 ? (
                  <p className="text-sm text-slate-500 italic">Aucun document attaché.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {documents.map((doc, idx) => (
                      <div key={idx} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors bg-white">
                        <div className="w-10 h-10 bg-indigo-50 rounded flex items-center justify-center text-[#1A237E]">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{doc.documentType}</p>
                          <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-0.5">
                            <Download className="w-3 h-3" /> Télécharger
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-3">Décision</h3>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-700">Commentaire de rejet (obligatoire si rejet)</label>
                    <textarea 
                      value={feedback}
                      onChange={e => setFeedback(e.target.value)}
                      placeholder="Ex: CIN illisible, veuillez le renvoyer."
                      className="w-full min-h-[100px] p-3 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1A237E]/20 focus:border-[#1A237E]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-3">
              <button 
                onClick={() => setSelected(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200 rounded-md transition-colors"
              >
                Fermer
              </button>
              <button 
                onClick={handleReject}
                disabled={!feedback}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#D32F2F] bg-red-50 hover:bg-red-100 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <XCircle className="w-4 h-4" />
                Rejeter
              </button>
              <button 
                onClick={handleApprove}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-green-600 hover:bg-green-700 rounded-md transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Approuver
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
