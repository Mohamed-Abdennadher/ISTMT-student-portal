import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileCheck, 
  GraduationCap, 
  Megaphone, 
  Ticket, 
  UserX, 
  BookOpen,
  Library,
  LogOut
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { name: 'Inscriptions', to: '/inscriptions', icon: FileCheck, badge: 12 },
  { name: 'Gestion des Notes', to: '/notes', icon: GraduationCap },
  { name: 'Annonces', to: '/annonces', icon: Megaphone },
  { name: 'Réclamations', to: '/reclamations', icon: Ticket, badge: 4, badgeColor: 'bg-amber-500' },
  { name: 'Absences', to: '/absences', icon: UserX },
  { name: 'Catalogue', to: '/catalogue', icon: BookOpen },
  { name: 'Bibliothèque', to: '/bibliotheque', icon: Library },
];

export default function Sidebar() {
  const navigate = useNavigate();

  const handleSignOut = () => {
    localStorage.removeItem('isAuthenticated');
    navigate('/signin');
  };

  return (
    <aside className="w-64 bg-[#1A237E] text-white flex flex-col hidden md:flex shrink-0">
      <div className="p-6 border-b border-indigo-900/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#D32F2F] rounded flex items-center justify-center font-bold text-sm">IST</div>
          <h1 className="font-bold text-lg tracking-tight">Portail ISTMT</h1>
        </div>
        <p className="text-xs text-indigo-200 mt-1 opacity-70">Administration Centrale</p>
      </div>
      
      <nav className="flex-1 py-4 overflow-y-auto">
        <div className="px-6 py-2 text-[10px] uppercase tracking-wider text-indigo-300 font-semibold opacity-50">Menu Principal</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => cn(
              "flex items-center px-6 py-3 text-sm font-medium transition-colors",
              isActive 
                ? "bg-white/10 border-r-4 border-[#D32F2F]" 
                : "hover:bg-white/5"
            )}
          >
            {({ isActive }) => (
              <>
                <item.icon className={cn("w-4 h-4 mr-3", isActive ? "opacity-80" : "opacity-60")} />
                {item.name}
                
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-6 border-t border-indigo-900/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-indigo-500 overflow-hidden border border-indigo-400 flex items-center justify-center text-xs font-bold">
              A
            </div>
            <div>
              <p className="text-xs font-bold">Admin ISTMT</p>
              <p className="text-[10px] opacity-60">Super Admin</p>
            </div>
          </div>
          <button onClick={handleSignOut} className="p-2 hover:bg-white/10 rounded-full transition-colors group" title="Se déconnecter">
            <LogOut className="w-4 h-4 text-indigo-300 group-hover:text-white" />
          </button>
        </div>
      </div>
    </aside>
  );
}
