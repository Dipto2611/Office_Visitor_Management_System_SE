import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContextValue';
import { 
  LayoutDashboard, 
  UserPlus, 
  QrCode, 
  Users,
  LogOut, 
  Shield
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { 
      label: 'Dashboard', 
      to: '/dashboard', 
      icon: LayoutDashboard,
      roles: ['admin', 'receptionist']
    },
    { 
      label: 'Register', 
      to: '/register', 
      icon: UserPlus,
      roles: ['receptionist', 'admin']
    },
    { 
      label: 'Scanner', 
      to: '/scanner', 
      icon: QrCode,
      roles: ['receptionist', 'admin']
    },
    { 
      label: 'Bulk Register', 
      to: '/bulk-register', 
      icon: Users,
      roles: ['receptionist', 'admin']
    }
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-white border-r border-slate-100 flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 pb-8 border-b border-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
            <Shield size={18} className="text-white" />
          </div>
          <div>
            <p className="text-lg font-black text-slate-900 tracking-tight leading-none"> OVMS</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Portal</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-1">
        {filteredNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all
              ${isActive 
                ? 'bg-indigo-50 text-indigo-600' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`
            }
          >
            <item.icon size={18} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User Block */}
      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3 px-3 py-2 mb-3">
          <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-black">
            {user?.role?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 capitalize">{user?.role}</p>
            <p className="text-[11px] text-slate-400">{user?.role === 'admin' ? 'Full Access' : 'Operations'}</p>
          </div>
        </div>
        
        <button 
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 transition-all"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
