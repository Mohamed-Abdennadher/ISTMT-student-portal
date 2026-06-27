import { useLocation } from 'react-router-dom';

export default function Header() {
  const location = useLocation();
  const getPageName = () => {
    switch (location.pathname) {
      case '/dashboard': return 'Tableau de bord';
      case '/inscriptions': return 'Validation des Inscriptions';
      case '/notes': return 'Gestion des Notes';
      case '/annonces': return 'Annonces';
      case '/reclamations': return 'Réclamations';
      case '/absences': return 'Suivi des Absences';
      case '/catalogue': return 'Catalogue Académique';
      case '/bibliotheque': return 'Bibliothèque';
      default: return 'Tableau de bord';
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0">
      <div className="flex items-center text-sm text-slate-500">
        <span className="hover:text-[#1A237E] cursor-pointer">Administration</span>
        <span className="mx-2">/</span>
        <span className="font-semibold text-slate-800">{getPageName()}</span>
      </div>

      <div className="flex items-center gap-6">
      </div>
    </header>
  );
}
