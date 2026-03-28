import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Plane, Globe, Camera, Wallet, ChevronDown, LogOut, Banknote, UtensilsCrossed } from 'lucide-react';

const NavLink = ({ to, icon: Icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
      active
        ? 'bg-primary-800/40 text-primary-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`}
  >
    <Icon size={18} strokeWidth={2} />
    <span className="hidden sm:inline">{label}</span>
  </Link>
);

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: Globe, label: 'Discover' },
    { to: '/image-analysis', icon: Camera, label: 'Scan' },
    { to: '/restaurant-scout', icon: UtensilsCrossed, label: 'Food Scout' },
    { to: '/budget', icon: Wallet, label: 'Budget' },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-slate-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 font-bold text-xl">
          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
            <Plane size={16} strokeWidth={2.5} className="text-white" />
          </div>
          <span className="gradient-text">SmartGuide AI</span>
        </Link>

        <div className="flex items-center gap-1">
          {navItems.map((item) => (
            <NavLink key={item.to} {...item} active={location.pathname === item.to} />
          ))}
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </div>
            <span className="hidden sm:block text-sm font-medium text-slate-700 max-w-[100px] truncate">
              {user?.name}
            </span>
            <ChevronDown size={14} strokeWidth={2.5} className="text-slate-400" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-lg border border-slate-100 py-2 animate-fade-in">
              <div className="px-4 py-2 border-b border-slate-100">
                <p className="font-semibold text-slate-900 truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              {user?.daily_budget && (
                <div className="px-4 py-2 border-b border-slate-100 flex items-center gap-2">
                  <Banknote size={14} className="text-primary-500 flex-none" />
                  <div>
                    <p className="text-xs text-slate-500">Daily Budget</p>
                    <p className="font-medium text-primary-600">
                      {user.currency === 'GBP' ? '£' : user.currency === 'EUR' ? '€' : '$'}{user.daily_budget}/day
                    </p>
                  </div>
                </div>
              )}
              <button
                onClick={handleLogout}
                className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50 transition-colors flex items-center gap-2"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
