import React, { useEffect, useState } from 'react';
import { LucideIcon, Menu, X } from 'lucide-react';
import { FloatingNav, FloatingNavItem } from './FloatingNav';
import { PWAInstallButton } from './PWAInstallButton';
import { getInitials } from '../utils/saas';

export interface ShellNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface AppShellProps {
  brandSublabel?: string;
  title: string;
  subtitle?: string;
  navItems: ShellNavItem[];
  floatingItems: FloatingNavItem[];
  activeId: string;
  onSelectNav: (id: string) => void;
  businessName: string;
  onAvatarClick?: () => void;
  banner?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  topAction?: React.ReactNode;
  variant?: 'user' | 'admin';
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  brandSublabel,
  title,
  subtitle,
  navItems,
  floatingItems,
  activeId,
  onSelectNav,
  businessName,
  onAvatarClick,
  banner,
  sidebarFooter,
  topAction,
  variant = 'user',
  children,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleToggleMenu = () => {
    if (window.innerWidth >= 1024) {
      setCollapsed((prev) => !prev);
    } else {
      setDrawerOpen((prev) => !prev);
    }
  };

  const handleNavClick = (id: string) => {
    onSelectNav(id);
    setDrawerOpen(false);
  };

  const initials = getInitials(businessName);

  return (
    <div className="min-h-screen flex">
      {/* Mobile Slide-In Backdrop */}
      {drawerOpen && (
        <div
          className="no-print fixed inset-0 z-40 bg-black/45 backdrop-blur-xs lg:hidden"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Collapsible Left Sidebar (desktop rail) + Slide-in Drawer (mobile) — mirroring MY VENDOR .side */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex flex-col bg-[#173B2E] text-white transition-all duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0 ${
          drawerOpen ? 'translate-x-0 w-[256px]' : '-translate-x-full w-[256px]'
        } ${collapsed ? 'lg:w-[78px]' : 'lg:w-[248px]'}`}
      >
        <div
          className={`flex h-16 items-center justify-between border-b border-white/10 px-4 ${
            collapsed ? 'lg:justify-center lg:px-2' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavClick(navItems[0]?.id || 'dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C9A44C] font-display text-xs font-extrabold text-[#142A1D]">
              TF
            </span>
            {!collapsed && (
              <span className="min-w-0 truncate">
                <span className="block font-display text-base font-extrabold tracking-tight text-white">
                  TemuFlow
                </span>
                {brandSublabel && (
                  <span className="block text-[10px] font-semibold tracking-wider text-[#E3CB8A]">
                    {brandSublabel}
                  </span>
                )}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Tutup menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-emerald-100 hover:bg-white/10 lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav
          aria-label="Menu navigasi sisi"
          className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                title={collapsed ? item.label : undefined}
                onClick={() => handleNavClick(item.id)}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  collapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  isActive
                    ? 'bg-[#E3CB8A] text-[#142A1D] shadow-xs'
                    : 'text-emerald-50/85 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={isActive ? 2.3 : 1.9} />
                {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
                {!collapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span
                    className={`font-mono text-[11px] font-bold tabular-nums ${
                      isActive ? 'text-[#142A1D]' : 'text-[#E3CB8A]'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Footer / Business Switcher */}
        <div className="border-t border-white/10 p-3">
          {sidebarFooter ? (
            <div className={collapsed ? 'lg:hidden' : ''}>{sidebarFooter}</div>
          ) : (
            <button
              type="button"
              onClick={onAvatarClick}
              title={businessName}
              className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-white/10 cursor-pointer ${
                collapsed ? 'lg:justify-center' : ''
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C9A44C] font-display text-xs font-extrabold text-[#142A1D]">
                {initials}
              </span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-white">
                    {businessName}
                  </span>
                  <span className="block text-[11px] text-emerald-100/70">Tetapan akaun</span>
                </span>
              )}
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Deep Forest Compact Sticky Topbar (mirroring MY VENDOR .topbar) */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-[#173B2E]/95 px-4 text-white shadow-xs backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={handleToggleMenu}
              aria-label="Buka atau lipat menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-white transition-colors hover:bg-white/15 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-bold leading-tight text-white sm:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-[11px] text-emerald-100/75 leading-tight">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            {topAction}
            {onAvatarClick && (
              <button
                type="button"
                onClick={onAvatarClick}
                aria-label="Profil & Tetapan"
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9A44C] font-display text-xs font-extrabold text-[#142A1D] lg:hidden cursor-pointer shrink-0"
              >
                {initials}
              </button>
            )}
          </div>
        </header>

        {/* Subscription / Trial Banner */}
        {banner && <div className="no-print">{banner}</div>}

        {/* Scrollable Content Viewport (padded bottom for smooth floating nav dock) */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pt-7">
          {children}
        </main>
      </div>

      {/* Smooth Floating Bottom Navigation Dock (always smooth floating for fast thumb & desktop switching) */}
      <FloatingNav
        items={floatingItems}
        activeId={activeId}
        onSelect={onSelectNav}
        accentVariant={variant}
      />
    </div>
  );
};
