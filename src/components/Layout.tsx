import React, { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  FileText,
  UserX,
  Settings,
  LogOut,
  Trash2,
  BarChart3,
  Calendar as CalendarIcon,
  Sliders
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { logout, admin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/subscriptions', icon: Users, label: 'Subscriptions' },
    { to: '/billing', icon: FileText, label: 'Billing' },
    { to: '/collection-schedule', icon: CalendarIcon, label: 'Collections' },
    { to: '/reports', icon: BarChart3, label: 'Reports' },
    { to: '/inactive-clients', icon: UserX, label: 'Inactive Clients' },
    { to: '/billing-config', icon: Sliders, label: 'Billing Config' },
    { to: '/smtp-settings', icon: Settings, label: 'SMTP Settings' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className="w-64 bg-white shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="bg-green-100 p-2 rounded-lg">
              <Trash2 className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-800">Nellaidhoo</h1>
              <p className="text-xs text-gray-600">Waste Management</p>
            </div>
          </div>
        </div>

        <nav className="p-4 space-y-2">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? 'bg-green-50 text-green-600 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`
              }
            >
              <link.icon className="w-5 h-5" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 w-64 p-4 border-t border-gray-200">
          <div className="mb-3 px-4">
            <p className="text-sm font-medium text-gray-800">{admin?.full_name}</p>
            <p className="text-xs text-gray-600">{admin?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-lg transition"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 overflow-auto">
        {children}
      </main>
    </div>
  );
};

export default Layout;
