import { useState, useEffect } from 'react';
import { Search, Save, Calculator, Loader2 } from 'lucide-react';
import { apiFetch } from '../services/api';

export default function Notes() {
  const [specialites, setSpecialites] = useState<any[]>([]);
  const [groupes, setGroupes] = useState<any[]>([]);
  const [matieres, setMatieres] = useState<any[]>([]);
  
  const [selectedSpecialite, setSelectedSpecialite] = useState('');
  const [selectedGroupe, setSelectedGroupe] = useState('');
  const [selectedMatiere, setSelectedMatiere] = useState('');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  
  const [students, setStudents] = useState<any[]>([]);
  const [currentMatiereId, setCurrentMatiereId] = useState<string>(''); 

  useEffect(() => {
    // Fetch specialites, groupes, matieres
    const loadData = async () => {
      try {
        const [specRes, grpRes, matRes] = await Promise.all([
          apiFetch('/api/admin/specialites'),
          apiFetch('/api/admin/groupes'),
          apiFetch('/api/admin/matieres')
        ]);
        if (specRes && !specRes.error) setSpecialites(specRes);
        if (grpRes && !grpRes.error) setGroupes(grpRes);
        if (matRes && !matRes.error) setMatieres(matRes);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  const handleLoadList = async () => {
    if (!selectedGroupe || !selectedMatiere) {
      alert("Veuillez sélectionner un groupe et une matière.");
      return;
    }
    setLoading(true);
    try {
      const data = await apiFetch(`/api/admin/notes?groupeId=${selectedGroupe}&matiereId=${selectedMatiere}`);
      if (data && !data.error) {
        setStudents(data);
        setCurrentMatiereId(selectedMatiere);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!currentMatiereId || students.length === 0) return;
    setSaving(true);
    try {
      const payload = {
        matiereId: currentMatiereId,
        notes: students.map(s => ({
          student_id: s.id,
          noteDs: s.noteDs,
          noteTp: s.noteTp,
          noteExam: s.noteExam
        }))
      };
      
      const res = await apiFetch('/api/admin/notes', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      
      if (res && res.success) {
        alert('Notes enregistrées avec succès!');
      } else {
        alert('Erreur lors de l\'enregistrement');
      }
    } catch (e) {
      console.error(e);
      alert('Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const calculateMoyenne = (ds: number, tp: number, exam: number) => {
    const d = parseFloat(ds as any) || 0;
    const t = parseFloat(tp as any) || 0;
    const e = parseFloat(exam as any) || 0;
    return ((d * 0.2) + (t * 0.2) + (e * 0.6)).toFixed(2);
  };

  const handleNoteChange = (studentId: string, field: string, value: string) => {
    const val = value === '' ? '' : parseFloat(value);
    setStudents(prev => prev.map(s => s.id === studentId ? { ...s, [field]: val } : s));
  };

  const filteredGroupes = groupes.filter(g => g.specialite_id === selectedSpecialite);
  const filteredMatieres = matieres.filter(m => m.specialite_id === selectedSpecialite);

  const filteredStudents = students.filter(s => 
    s.nom?.toLowerCase().includes(search.toLowerCase()) || 
    s.prenom?.toLowerCase().includes(search.toLowerCase()) ||
    s.cin?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-4 items-end">
        <div className="flex-1 space-y-1.5 w-full">
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Spécialité</label>
          <select 
            className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            value={selectedSpecialite}
            onChange={(e) => {
              setSelectedSpecialite(e.target.value);
              setSelectedGroupe('');
              setSelectedMatiere('');
            }}
          >
            <option value="">Sélectionner une spécialité...</option>
            {specialites.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
          </select>
        </div>
        <div className="flex-1 space-y-1.5 w-full">
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Groupe</label>
          <select 
            className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            value={selectedGroupe}
            onChange={(e) => setSelectedGroupe(e.target.value)}
            disabled={!selectedSpecialite}
          >
            <option value="">Sélectionner un groupe...</option>
            {filteredGroupes.map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
          </select>
        </div>
        <div className="flex-1 space-y-1.5 w-full">
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Matière</label>
          <select 
            className="w-full border border-slate-200 rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            value={selectedMatiere}
            onChange={(e) => setSelectedMatiere(e.target.value)}
            disabled={!selectedSpecialite}
          >
            <option value="">Sélectionner une matière...</option>
            {filteredMatieres.map(m => <option key={m.id} value={m.id}>{m.nom}</option>)}
          </select>
        </div>
        <button 
          onClick={handleLoadList}
          disabled={loading || !selectedGroupe || !selectedMatiere}
          className="py-2 px-4 bg-[#D32F2F] text-white rounded font-bold text-xs hover:bg-red-700 transition-colors w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          Charger la liste
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-220px)]">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h4 className="font-bold text-slate-800 text-sm">Notes des Étudiants</h4>
          <div className="flex items-center gap-3">
            <div className="relative w-64">
              <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher étudiant..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
              />
            </div>
            <button 
              onClick={handleSave}
              disabled={saving || students.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-white bg-[#1A237E] rounded hover:bg-blue-900 transition-colors disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Enregistrer
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10">
              <tr>
                <th className="px-4 py-3 w-1/4">Étudiant</th>
                <th className="px-4 py-3 text-center">Note DS (20%)</th>
                <th className="px-4 py-3 text-center">Note TP (20%)</th>
                <th className="px-4 py-3 text-center">Examen (60%)</th>
                <th className="px-4 py-3 text-right">Moyenne Finale</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 text-xs">
                    Aucun étudiant trouvé. Veuillez charger une liste.
                  </td>
                </tr>
              ) : null}
              {filteredStudents.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded bg-blue-100 text-[#1A237E] flex items-center justify-center font-bold text-[10px]">
                        {s.nom?.charAt(0)}{s.prenom?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-xs text-slate-700">{s.nom} {s.prenom}</p>
                        <p className="text-[10px] text-slate-400">CIN: {s.cin}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input 
                      type="number" 
                      value={s.noteDs === '' ? '' : s.noteDs}
                      onChange={(e) => handleNoteChange(s.id, 'noteDs', e.target.value)}
                      className="w-16 px-2 py-1 text-xs text-center border border-slate-200 rounded focus:outline-none focus:border-[#1A237E] focus:ring-1 focus:ring-[#1A237E]"
                      step="0.25" min="0" max="20"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input 
                      type="number" 
                      value={s.noteTp === '' ? '' : s.noteTp}
                      onChange={(e) => handleNoteChange(s.id, 'noteTp', e.target.value)}
                      className="w-16 px-2 py-1 text-xs text-center border border-slate-200 rounded focus:outline-none focus:border-[#1A237E] focus:ring-1 focus:ring-[#1A237E]"
                      step="0.25" min="0" max="20"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <input 
                      type="number" 
                      value={s.noteExam === '' ? '' : s.noteExam}
                      onChange={(e) => handleNoteChange(s.id, 'noteExam', e.target.value)}
                      className="w-16 px-2 py-1 text-xs text-center border border-slate-200 rounded focus:outline-none focus:border-[#1A237E] focus:ring-1 focus:ring-[#1A237E]"
                      step="0.25" min="0" max="20"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-slate-100 rounded text-slate-800 font-bold text-xs border border-slate-200">
                      <Calculator className="w-3 h-3 text-slate-400" />
                      {calculateMoyenne(s.noteDs, s.noteTp, s.noteExam)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
