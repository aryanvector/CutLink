import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { BarChart3, Link2, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/links', label: 'Links', icon: Link2 },
];

export function Layout() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#12141D] px-4 py-6">
      <div>
        <Link
          to="/"
          className="flex items-center gap-2.5 px-2 text-lg font-bold tracking-tight text-[#F5F6FA]"
          onClick={() => setMobileOpen(false)}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F6BFF]/15 text-[#2F6BFF]">
            <Link2 className="h-4 w-4" />
          </span>
          <span>
            Cut<span className="text-[#2F6BFF]">Link</span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1.5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'border-[#2F6BFF]/30 bg-[#2F6BFF]/12 text-[#F5F6FA]'
                    : 'border-transparent text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-[#292D3B] pt-4">
        <div className="mb-3 rounded-lg border border-[#292D3B] bg-[#191C27] px-3 py-2.5">
          <p className="truncate text-sm font-medium text-[#F5F6FA]">{user?.name}</p>
          <p className="truncate text-xs text-[#9298A8]">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#9298A8] transition-colors hover:bg-[#191C27] hover:text-[#F5F6FA]"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090A10] text-[#F5F6FA]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[#292D3B] bg-[#12141D] lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#292D3B] bg-[#12141D]/95 px-4 backdrop-blur-sm lg:hidden">
        <Link to="/" className="flex items-center gap-2 font-bold text-[#F5F6FA]">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2F6BFF]/15 text-[#2F6BFF]">
            <Link2 className="h-3.5 w-3.5" />
          </span>
          <span>
            Cut<span className="text-[#2F6BFF]">Link</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 max-w-[80vw] border-r border-[#292D3B] bg-[#12141D]">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-5 rounded-lg p-1.5 text-[#9298A8] hover:bg-[#191C27] hover:text-[#F5F6FA]"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="lg:pl-60">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
