import { useEffect, useState } from 'react';
import { Users, FileText, AlertCircle, CalendarOff, Plus } from 'lucide-react';
import { apiFetch } from '../services/api';

export default function Dashboard() {
  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    pendingInscriptions: 0,
    pendingReclamations: 0,
    pendingAbsences: 0
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/dashboard/metrics')
      .then(data => {
        if (!data.error) {
          setMetrics(data);
        }
      })
      .catch(err => console.error("Could not fetch metrics", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm animate-pulse">
              <div className="h-4 w-24 bg-slate-100 rounded mb-2" />
              <div className="h-8 w-16 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard 
            title="Étudiants Inscrits" 
            value={metrics.totalStudents} 
            color="text-[#1A237E]" 
          />
          <MetricCard 
            title="Inscriptions En Attente" 
            value={metrics.pendingInscriptions} 
            color="text-[#D32F2F]" 
          />
          <MetricCard 
            title="Taux d'Absence" 
            value={metrics.pendingAbsences} 
            color="text-amber-500" 
          />
          <MetricCard 
            title="Réclamations Ouvertes" 
            value={metrics.pendingReclamations} 
            color="text-slate-800" 
          />
        </div>
      )}

      {/* Placeholder for recent activity or charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6 min-h-[400px]">
          <h2 className="text-lg font-medium text-slate-900 mb-4">Activité récente</h2>
          <div className="flex items-center justify-center h-64 text-slate-400 text-sm border-2 border-dashed border-slate-100 rounded-lg">
            Graphe des inscriptions par spécialité
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 min-h-[400px]">
          <h2 className="text-lg font-medium text-slate-900 mb-4">Annonces urgentes</h2>
          <div className="space-y-4">
            <div className="p-4 bg-red-50 text-[#D32F2F] rounded-lg border border-red-100">
              <h3 className="font-medium text-sm">Rappel: Dépôt des dossiers</h3>
              <p className="text-xs mt-1 opacity-80">Dernier délai le 15 Octobre.</p>
            </div>
            <div className="p-4 bg-slate-50 text-slate-700 rounded-lg border border-slate-100">
              <h3 className="font-medium text-sm">Emplois du temps mis à jour</h3>
              <p className="text-xs mt-1 opacity-80">Génie Biomédical L2</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, color }: any) {
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">{title}</p>
      <div className="flex items-end justify-between mt-2">
        <h3 className={`text-2xl font-bold ${color}`}>{value}</h3>
      </div>
    </div>
  );
}
