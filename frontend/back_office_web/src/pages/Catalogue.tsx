import React, { useState, useEffect } from 'react';
import { Search, Layers, Users, BookOpen, User, Plus, Trash2, X } from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import * as Dialog from '@radix-ui/react-dialog';
import { apiFetch } from '../services/api';
import bcrypt from 'bcryptjs';

export default function Catalogue() {
  const [specialites, setSpecialites] = useState<any[]>([]);
  const [groupes, setGroupes] = useState<any[]>([]);
  const [matieres, setMatieres] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('specialites');
  const [search, setSearch] = useState('');
  
  // Filters
  const [filterSpecialite, setFilterSpecialite] = useState('');
  const [filterGroupe, setFilterGroupe] = useState('');
  const [filterNiveau, setFilterNiveau] = useState('');
  const [filterStatut, setFilterStatut] = useState('');
  const [filterAnnee, setFilterAnnee] = useState('');

  // New Student state
  const [isNewStudentOpen, setIsNewStudentOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({
    nom: '', prenom: '', cin: '', email: '', dateNaissance: '', lieuNaissance: '', genre: '', tel: '', 
    adresse: '', niveau: '', specialiteId: '', groupeId: '', password: ''
  });


  const [isNewSpecialiteOpen, setIsNewSpecialiteOpen] = useState(false);
  const [newSpecialite, setNewSpecialite] = useState({ code: '', nom: '', description: '' });

  const [isNewGroupeOpen, setIsNewGroupeOpen] = useState(false);
  const [newGroupe, setNewGroupe] = useState({ code: '', nom: '', capacite: '', specialiteId: '' });

  const [isNewMatiereOpen, setIsNewMatiereOpen] = useState(false);
  const [newMatiere, setNewMatiere] = useState({ code: '', nom: '', coefficient: '', semestre: '1', specialiteId: '' });

  const fetchStudents = async () => {
    try {
      setStudents(await apiFetch('/api/students'));
    } catch (e) { console.error(e); }
  };

  const fetchSpecialites = async () => {
    try {
      setSpecialites(await apiFetch('/api/specialites'));
    } catch (e) { console.error(e); }
  };

  const fetchGroupes = async () => {
    try {
      setGroupes(await apiFetch('/api/groupes'));
    } catch (e) { console.error(e); }
  };

  const fetchMatieres = async () => {
    try {
      setMatieres(await apiFetch('/api/matieres'));
    } catch (e) { console.error(e); }
  };

  const handleDelete = async (type: string, id: string) => {
    if (!window.confirm('Voulez-vous vraiment supprimer cet élément ?')) return;
    try {
      await apiFetch(`/api/${type}/${id}`, { method: 'DELETE' });
      if (type === 'students') setStudents(students.filter(s => s.id !== id));
      if (type === 'specialites') setSpecialites(specialites.filter(s => s.id !== id));
      if (type === 'groupes') setGroupes(groupes.filter(s => s.id !== id));
      if (type === 'matieres') setMatieres(matieres.filter(s => s.id !== id));
    } catch (e) { console.error(e); }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync(newStudent.password || '123456', salt);

      const data = await apiFetch('/api/students', { method: 'POST', body: JSON.stringify({"nom": newStudent.nom, "prenom": newStudent.prenom, "cin": newStudent.cin, "email": newStudent.email, "dateNaissance": newStudent.dateNaissance, "tel": newStudent.tel, "niveau": newStudent.niveau, "specialiteId": newStudent.specialiteId, "groupeId": newStudent.groupeId, "password": hashedPassword}) });
      setIsNewStudentOpen(false);
      setNewStudent({ nom: '', prenom: '', cin: '', email: '', dateNaissance: '', lieuNaissance: '', genre: '', tel: '', adresse: '', niveau: '', specialiteId: '', groupeId: '', password: '' });
      setStudents([...students, data]);
    } catch (e) { console.error(e); }
  };

  const handleAddSpecialite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/specialites', { method: 'POST', body: JSON.stringify(newSpecialite) });
      setIsNewSpecialiteOpen(false);
      setNewSpecialite({ code: '', nom: '', description: '' });
      setSpecialites([...specialites, data]);
    } catch (e) { console.error(e); }
  };

  const handleAddGroupe = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/groupes', { method: 'POST', body: JSON.stringify({ ...newGroupe, capacite: parseInt(newGroupe.capacite) || null }) });
      setIsNewGroupeOpen(false);
      setNewGroupe({ code: '', nom: '', capacite: '', specialiteId: '' });
      setGroupes([...groupes, data]);
    } catch (e) { console.error(e); }
  };

  const handleAddMatiere = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await apiFetch('/api/matieres', { method: 'POST', body: JSON.stringify({ ...newMatiere, coefficient: parseFloat(newMatiere.coefficient) || null, semestre: parseInt(newMatiere.semestre) }) });
      setIsNewMatiereOpen(false);
      setNewMatiere({ code: '', nom: '', coefficient: '', semestre: '1', specialiteId: '' });
      setMatieres([...matieres, data]);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [stRes, spRes, grRes, maRes] = await Promise.all([
          apiFetch('/api/students'),
          apiFetch('/api/specialites'),
          apiFetch('/api/groupes'),
          apiFetch('/api/matieres')
        ]);
        setStudents(stRes);
        setSpecialites(spRes);
        setGroupes(grRes);
        setMatieres(maRes);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const uniqueSpecialites = Array.from(new Set(specialites.map(s => s.nom)));
  const uniqueGroupes = Array.from(new Set(groupes.map(g => g.nom)));
  const uniqueNiveaux = Array.from(new Set(students.map(s => s.niveau).filter(Boolean)));
  const uniqueStatuts = Array.from(new Set(students.map(s => s.inscription_status).filter(Boolean)));
  const uniqueAnnees = Array.from(new Set(students.map(s => s.annee).filter(Boolean)));

  const filteredSpecialites = specialites.filter(s => 
    (s.nom?.toLowerCase().includes(search.toLowerCase()) || s.code?.toLowerCase().includes(search.toLowerCase())) &&
    (filterSpecialite === '' || s.nom === filterSpecialite)
  );

  const filteredGroupes = groupes.filter(g => 
    (g.nom?.toLowerCase().includes(search.toLowerCase()) || g.code?.toLowerCase().includes(search.toLowerCase())) &&
    (filterSpecialite === '' || g.specialite === filterSpecialite) &&
    (filterGroupe === '' || g.nom === filterGroupe)
  );

  const filteredMatieres = matieres.filter(m => 
    (m.nom?.toLowerCase().includes(search.toLowerCase()) || m.code?.toLowerCase().includes(search.toLowerCase())) &&
    (filterSpecialite === '' || m.specialite === filterSpecialite)
  );

  const filteredStudents = students.filter(st => 
    (st.nom?.toLowerCase().includes(search.toLowerCase()) || st.prenom?.toLowerCase().includes(search.toLowerCase()) || st.cin?.includes(search)) &&
    (filterSpecialite === '' || st.specialite === filterSpecialite) &&
    (filterGroupe === '' || st.groupe === filterGroupe) &&
    (filterNiveau === '' || st.niveau === filterNiveau) &&
    (filterStatut === '' || st.inscription_status === filterStatut) &&
    (filterAnnee === '' || st.annee === filterAnnee)
  );

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-140px)] overflow-hidden">
      <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
        <Tabs.List className="flex border-b border-slate-200 px-4 bg-slate-50/50 overflow-x-auto">
          <Tabs.Trigger 
            value="specialites" 
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-500 data-[state=active]:text-[#1A237E] data-[state=active]:border-b-2 data-[state=active]:border-[#1A237E] outline-none transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4" /> Spécialités
          </Tabs.Trigger>
          <Tabs.Trigger 
            value="groupes" 
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-500 data-[state=active]:text-[#1A237E] data-[state=active]:border-b-2 data-[state=active]:border-[#1A237E] outline-none transition-colors whitespace-nowrap"
          >
            <Users className="w-4 h-4" /> Groupes
          </Tabs.Trigger>
          <Tabs.Trigger 
            value="matieres" 
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-500 data-[state=active]:text-[#1A237E] data-[state=active]:border-b-2 data-[state=active]:border-[#1A237E] outline-none transition-colors whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" /> Matières
          </Tabs.Trigger>
          <Tabs.Trigger 
            value="etudiants" 
            className="flex items-center gap-2 px-4 py-3 text-xs font-bold text-slate-500 data-[state=active]:text-[#1A237E] data-[state=active]:border-b-2 data-[state=active]:border-[#1A237E] outline-none transition-colors whitespace-nowrap"
          >
            <User className="w-4 h-4" /> Étudiants
          </Tabs.Trigger>
        </Tabs.List>

        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center gap-4 justify-between bg-white">
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="absolute left-3 top-2.5 h-3 w-3 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select 
              value={filterSpecialite} 
              onChange={e => setFilterSpecialite(e.target.value)}
              className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
            >
              <option value="">Toutes les spécialités</option>
              {uniqueSpecialites.map((s, i) => <option key={i} value={s as string}>{s as string}</option>)}
            </select>

            {(activeTab === 'groupes' || activeTab === 'etudiants') && (
              <select 
                value={filterGroupe} 
                onChange={e => setFilterGroupe(e.target.value)}
                className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
              >
                <option value="">Tous les groupes</option>
                {uniqueGroupes.map((g, i) => <option key={i} value={g as string}>{g as string}</option>)}
              </select>
            )}

            {activeTab === 'etudiants' && (
              <>
                <select 
                  value={filterNiveau} 
                  onChange={e => setFilterNiveau(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
                >
                  <option value="">Tous les niveaux</option>
                  {uniqueNiveaux.map((n, i) => <option key={i} value={n as string}>{n as string}</option>)}
                </select>
                <select 
                  value={filterStatut} 
                  onChange={e => setFilterStatut(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
                >
                  <option value="">Tous les statuts</option>
                  {uniqueStatuts.map((s, i) => <option key={i} value={s as string}>{s as string}</option>)}
                </select>
                <select 
                  value={filterAnnee} 
                  onChange={e => setFilterAnnee(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#1A237E]"
                >
                  <option value="">Toutes les années</option>
                  {uniqueAnnees.map((a, i) => <option key={i} value={a as string}>{a as string}</option>)}
                </select>
                <button 
                  onClick={() => setIsNewStudentOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded-md transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Ajouter
                </button>
              </>
            )}
            {activeTab !== 'etudiants' && (
              <button 
                onClick={() => {
                  if (activeTab === 'specialites') setIsNewSpecialiteOpen(true);
                  if (activeTab === 'groupes') setIsNewGroupeOpen(true);
                  if (activeTab === 'matieres') setIsNewMatiereOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded-md transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Ajouter
              </button>
            )}
          </div>
        </div>

        <Tabs.Content value="specialites" className="flex-1 overflow-auto outline-none bg-white">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Nom de la Spécialité</th>
                <th className="px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={2} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filteredSpecialites.length === 0 ? (
                <tr><td colSpan={2} className="p-8 text-center text-slate-500 text-xs">Aucune spécialité trouvée.</td></tr>
              ) : (
                filteredSpecialites.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 text-xs">{s.nom}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete('specialites', s.id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Tabs.Content>

        <Tabs.Content value="groupes" className="flex-1 overflow-auto outline-none bg-white">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Nom du Groupe</th>
                <th className="px-4 py-3">Spécialité</th>
                <th className="px-4 py-3">Capacité</th>
                <th className="px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filteredGroupes.length === 0 ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500 text-xs">Aucun groupe trouvé.</td></tr>
              ) : (
                filteredGroupes.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{g.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 text-xs">{g.nom}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{g.specialite}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{g.capacite} places</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete('groupes', g.id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Tabs.Content>

        <Tabs.Content value="matieres" className="flex-1 overflow-auto outline-none bg-white">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Nom de la Matière</th>
                <th className="px-4 py-3">Spécialité</th>
                <th className="px-4 py-3">Semestre</th>
                <th className="px-4 py-3 text-right">Coefficient</th>
                <th className="px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filteredMatieres.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Aucune matière trouvée.</td></tr>
              ) : (
                filteredMatieres.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{m.code}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 text-xs">{m.nom}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{m.specialite}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">S{m.semestre}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-500">{m.coefficient}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete('matieres', m.id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Tabs.Content>

        <Tabs.Content value="etudiants" className="flex-1 overflow-auto outline-none bg-white">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead className="bg-slate-50 text-[10px] uppercase text-slate-400 font-bold sticky top-0 z-10 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">CIN</th>
                <th className="px-4 py-3">Nom & Prénom</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Niveau</th>
                <th className="px-4 py-3">Spécialité</th>
                <th className="px-4 py-3">Groupe</th>
                <th className="px-4 py-3">Statut Inscription</th>
                <th className="px-4 py-3">Année</th>
                <th className="px-4 py-3 w-16"></th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Chargement...</td></tr>
              ) : filteredStudents.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-xs">Aucun étudiant trouvé.</td></tr>
              ) : (
                filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{st.cin}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800 text-xs">{st.nom} {st.prenom}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{st.email}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{st.niveau || '-'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{st.specialite || '-'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{st.groupe || '-'}</td>
                    <td className="px-4 py-3 text-xs">
                      {st.inscription_status ? (
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${
                          st.inscription_status.toLowerCase() === 'approuvé' || st.inscription_status.toLowerCase() === 'validé' ? 'bg-green-100 text-green-700' :
                          st.inscription_status.toLowerCase() === 'en attente' || st.inscription_status.toLowerCase() === 'en_attente' ? 'bg-orange-100 text-orange-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {st.inscription_status}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{st.annee || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => handleDelete('students', st.id)} className="p-1 text-slate-400 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Tabs.Content>
      </Tabs.Root>

      {/* Specialite Dialog */}
      <Dialog.Root open={isNewSpecialiteOpen} onOpenChange={setIsNewSpecialiteOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-xl shadow-xl w-full max-w-md z-50 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
              <Dialog.Title className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#1A237E]" />
                Ajouter une Spécialité
              </Dialog.Title>
              <Dialog.Close className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></Dialog.Close>
            </div>
            <form onSubmit={handleAddSpecialite} className="p-4 flex flex-col gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Code</label>
                <input type="text" required value={newSpecialite.code} onChange={e => setNewSpecialite({...newSpecialite, code: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nom</label>
                <input type="text" required value={newSpecialite.nom} onChange={e => setNewSpecialite({...newSpecialite, nom: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Description</label>
                <textarea value={newSpecialite.description} onChange={e => setNewSpecialite({...newSpecialite, description: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" rows={3}></textarea>
              </div>
              <div className="pt-2 flex justify-end gap-2 mt-2">
                <button type="button" onClick={() => setIsNewSpecialiteOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors">Annuler</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded transition-colors">Ajouter</button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Groupe Dialog */}
      <Dialog.Root open={isNewGroupeOpen} onOpenChange={setIsNewGroupeOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-xl shadow-xl w-full max-w-md z-50 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
              <Dialog.Title className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1A237E]" />
                Ajouter un Groupe
              </Dialog.Title>
              <Dialog.Close className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></Dialog.Close>
            </div>
            <form onSubmit={handleAddGroupe} className="p-4 flex flex-col gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Code</label>
                <input type="text" required value={newGroupe.code} onChange={e => setNewGroupe({...newGroupe, code: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nom</label>
                <input type="text" required value={newGroupe.nom} onChange={e => setNewGroupe({...newGroupe, nom: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Capacité</label>
                <input type="number" required value={newGroupe.capacite} onChange={e => setNewGroupe({...newGroupe, capacite: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Spécialité</label>
                <select required value={newGroupe.specialiteId} onChange={e => setNewGroupe({...newGroupe, specialiteId: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                  <option value="">Sélectionner...</option>
                  {specialites.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2 mt-2">
                <button type="button" onClick={() => setIsNewGroupeOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors">Annuler</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded transition-colors">Ajouter</button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Matiere Dialog */}
      <Dialog.Root open={isNewMatiereOpen} onOpenChange={setIsNewMatiereOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-xl shadow-xl w-full max-w-md z-50 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
              <Dialog.Title className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1A237E]" />
                Ajouter une Matière
              </Dialog.Title>
              <Dialog.Close className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></Dialog.Close>
            </div>
            <form onSubmit={handleAddMatiere} className="p-4 flex flex-col gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Code</label>
                <input type="text" required value={newMatiere.code} onChange={e => setNewMatiere({...newMatiere, code: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nom</label>
                <input type="text" required value={newMatiere.nom} onChange={e => setNewMatiere({...newMatiere, nom: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Coefficient</label>
                  <input type="number" step="0.5" required value={newMatiere.coefficient} onChange={e => setNewMatiere({...newMatiere, coefficient: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Semestre</label>
                  <select required value={newMatiere.semestre} onChange={e => setNewMatiere({...newMatiere, semestre: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                    {[1,2,3,4,5,6].map(s => <option key={s} value={s}>S{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Spécialité</label>
                <select required value={newMatiere.specialiteId} onChange={e => setNewMatiere({...newMatiere, specialiteId: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                  <option value="">Sélectionner...</option>
                  {specialites.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2 mt-2">
                <button type="button" onClick={() => setIsNewMatiereOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors">Annuler</button>
                <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded transition-colors">Ajouter</button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Student Dialog */}
      <Dialog.Root open={isNewStudentOpen} onOpenChange={setIsNewStudentOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm" />
          <Dialog.Content className="fixed top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-white rounded-xl shadow-xl w-full max-w-2xl z-50 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
              <Dialog.Title className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <User className="w-4 h-4 text-[#1A237E]" />
                Ajouter un étudiant
              </Dialog.Title>
              <Dialog.Close className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </Dialog.Close>
            </div>
            
            <form onSubmit={handleAddStudent} className="p-4 overflow-y-auto flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nom</label>
                  <input type="text" required value={newStudent.nom} onChange={e => setNewStudent({...newStudent, nom: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Prénom</label>
                  <input type="text" required value={newStudent.prenom} onChange={e => setNewStudent({...newStudent, prenom: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">CIN</label>
                  <input type="text" required value={newStudent.cin} onChange={e => setNewStudent({...newStudent, cin: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email</label>
                  <input type="email" required value={newStudent.email} onChange={e => setNewStudent({...newStudent, email: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Mot de passe</label>
                  <input type="password" required value={newStudent.password} onChange={e => setNewStudent({...newStudent, password: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date de Naissance</label>
                  <input type="date" value={newStudent.dateNaissance} onChange={e => setNewStudent({...newStudent, dateNaissance: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Téléphone</label>
                  <input type="tel" value={newStudent.tel} onChange={e => setNewStudent({...newStudent, tel: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Niveau</label>
                  <select value={newStudent.niveau} onChange={e => setNewStudent({...newStudent, niveau: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                    <option value="L1">L1</option>
                    <option value="L2">L2</option>
                    <option value="L3">L3</option>
                    <option value="M1">M1</option>
                    <option value="M2">M2</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Spécialité</label>
                  <select value={newStudent.specialiteId} onChange={e => setNewStudent({...newStudent, specialiteId: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                    <option value="">Sélectionner...</option>
                    {specialites.map(s => <option key={s.id} value={s.id}>{s.nom}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Groupe</label>
                  <select value={newStudent.groupeId} onChange={e => setNewStudent({...newStudent, groupeId: e.target.value})} className="w-full border border-slate-200 rounded p-2 text-xs focus:ring-[#1A237E]">
                    <option value="">Sélectionner...</option>
                    {groupes.filter(g => !newStudent.specialiteId || g.specialite_id === newStudent.specialiteId).map(g => <option key={g.id} value={g.id}>{g.nom}</option>)}
                  </select>
                </div>
              </div>
              
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setIsNewStudentOpen(false)} className="px-4 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded transition-colors">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-[#1A237E] hover:bg-indigo-700 rounded transition-colors">
                  Ajouter l'étudiant
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
