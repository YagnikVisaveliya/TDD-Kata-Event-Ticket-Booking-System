import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Ticket, CalendarDays, BookmarkCheck, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = (path: string) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20">
              <Ticket className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900">EventPulse</span>
          </Link>

          <nav className="hidden sm:flex items-center gap-2">
            <Link to="/dashboard" className={navLinkClass('/dashboard')}>
              <CalendarDays className="h-4 w-4" />
              Upcoming Events
            </Link>
            <Link to="/bookings" className={navLinkClass('/bookings')}>
              <BookmarkCheck className="h-4 w-4" />
              My Bookings
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-sm">
              <span className="font-medium text-slate-800">{user.name}</span>
              {user.role === 'ADMIN' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                  <ShieldCheck className="h-3 w-3" />
                  ADMIN
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      <div className="sm:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-2">
        <Link to="/dashboard" className={navLinkClass('/dashboard')}>
          Upcoming Events
        </Link>
        <Link to="/bookings" className={navLinkClass('/bookings')}>
          My Bookings
        </Link>
      </div>
    </header>
  );
}
