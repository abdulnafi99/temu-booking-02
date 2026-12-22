import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';

export interface FloatingNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badgeCount?: number;
}

interface FloatingNavProps {
  items: FloatingNavItem[];
  activeId: string;
  onSelect: (id: string) => void;
  accentVariant?: 'user' | 'admin';
  className?: string;
}

export const FloatingNav: React.FC<FloatingNavProps> = ({
  items,
  activeId,
  onSelect,
  accentVariant = 'user',
  className = '',
}) => {
  const activeBg = accentVariant === 'admin' ? 'bg-[#0F2920]' : 'bg-[#173B2E]';
  const badgeActive = 'text-[#E3CB8A]';

  return (
    <div
      className={`no-print pointer-events-none fixed inset-x-0 bottom-3.5 z-40 flex justify-center px-3 sm:bottom-5 ${className}`}
    >
      <motion.nav
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        aria-label="Navigasi Terapung"
        className="glass-dock pointer-events-auto flex items-center gap-0.5 rounded-2xl p-1.5 sm:gap-1"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeId;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[46px] min-w-[54px] sm:min-w-[88px] items-center justify-center rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A44C] cursor-pointer whitespace-nowrap shrink-0 ${
                isActive ? 'text-white' : 'text-slate-600 hover:text-[#173B2E]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={`floating-nav-glider-${accentVariant}`}
                  transition={{
                    type: 'spring',
                    stiffness: 430,
                    damping: 33,
                    mass: 0.72,
                  }}
                  className={`absolute inset-0 rounded-xl shadow-sm ${activeBg}`}
                />
              )}

              <span className="relative z-10 flex flex-col items-center gap-0.5 sm:flex-row sm:gap-1.5">
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 ${isActive ? 'text-[#E3CB8A]' : ''}`}
                  strokeWidth={isActive ? 2.2 : 1.9}
                />
                <span className="text-[10px] sm:text-xs font-semibold leading-none">
                  {item.label}
                </span>
                {item.badgeCount !== undefined && item.badgeCount > 0 && (
                  <span
                    className={`font-mono text-[10px] font-bold tabular-nums ${
                      isActive ? badgeActive : 'text-[#ED2E67]'
                    }`}
                  >
                    ({item.badgeCount})
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </motion.nav>
    </div>
  );
};
