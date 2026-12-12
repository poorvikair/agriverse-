import React, { useState } from 'react';
import {
  Bell,
  Bot,
  Calculator,
  CheckCircle2,
  Compass,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  Info,
  LayoutDashboard,
  MapPin,
  Menu,
  Navigation,
  Receipt,
  Settings,
  ShieldCheck,
  Tractor,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAgri } from '../../context/AgriContext';
import { PageRoute } from '../../types';

interface AppShellProps {
  children: React.ReactNode;
}

const SIDEBAR_GROUPS: Array<{
  title: string;
  items: Array<{ route: PageRoute; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: 'Marketplace & Booking',
    items: [
      { route: 'home', label: 'Home Overview', icon: Home },
      { route: 'marketplace', label: 'Equipment Marketplace', icon: Tractor },
      { route: 'equipment-details', label: 'Equipment Details', icon: Info },
      { route: 'booking-checkout', label: 'Booking & Checkout', icon: CreditCard },
      { route: 'about', label: 'About AgriVerse', icon: Compass },
    ],
  },
  {
    title: 'GPS Boundary & Field Ops',
    items: [
      { route: 'farm-registration', label: 'Farm Registration', icon: MapPin },
      { route: 'boundary-mapping', label: 'Land Boundary Mapping', icon: Navigation },
      { route: 'live-tracking', label: 'Live GPS Tracking', icon: Compass },
      { route: 'work-verification', label: 'Work Verification', icon: CheckCircle2 },
    ],
  },
  {
    title: 'Smart Area Billing',
    items: [
      { route: 'smart-billing', label: 'Smart Billing', icon: Calculator },
      { route: 'payment-history', label: 'Payment History', icon: Receipt },
      { route: 'digital-invoices', label: 'Digital Invoices', icon: FileText },
    ],
  },
  {
    title: 'Role Dashboards',
    items: [
      { route: 'farmer-dashboard', label: 'Farmer Dashboard', icon: LayoutDashboard },
      { route: 'owner-dashboard', label: 'Owner Dashboard', icon: Wrench },
      { route: 'operator-dashboard', label: 'Operator Dashboard', icon: Navigation },
      { route: 'admin-dashboard', label: 'Admin Console', icon: ShieldCheck },
    ],
  },
  {
    title: 'AI & Village Network',
    items: [
      { route: 'ai-assistant', label: 'AI Farming Assistant', icon: Bot },
      { route: 'community-sharing', label: 'Village Sharing', icon: Users },
      { route: 'notifications', label: 'Notifications', icon: Bell },
      { route: 'profile-settings', label: 'Profile & Settings', icon: Settings },
      { route: 'help-support', label: 'Help & Support', icon: HelpCircle },
    ],
  },
  {
    title: 'Accounts & Onboarding',
    items: [
      { route: 'login', label: 'Sign In / Switch Role', icon: ShieldCheck },
      { route: 'register-farmer', label: 'Farmer Registration', icon: UserPlus },
      { route: 'register-owner', label: 'Owner Registration', icon: UserPlus },
      { route: 'register-operator', label: 'Operator Registration', icon: UserPlus },
    ],
  },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { activeRoute, navigate, toastMessage, firebaseUser, profile, isOnline, offlineQueue, syncOfflineQueue } =
    useAgri();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLanding = activeRoute === 'home';

  return (
    <div className="min-h-screen bg-[#0B100E] text-[#F3F7F4] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#0B100E]/95 border-b border-white/10 px-4 lg:px-8 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          {!isLanding && (
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle workspace navigation"
              className="lg:hidden p-2 rounded-lg border border-white/10 text-[#97A89E] hover:text-white cursor-pointer"
            >
              {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[#F3F7F4] whitespace-nowrap shrink-0 cursor-pointer"
          >
            AgriVerse
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#97A89E]">
          <button
            type="button"
            onClick={() => navigate('marketplace')}
            className={`hover:text-[#F3F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'marketplace' ? 'text-[#A3E635]' : ''
            }`}
          >
            Marketplace
          </button>
          <button
            type="button"
            onClick={() => navigate('live-tracking')}
            className={`hover:text-[#F3F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'live-tracking' ? 'text-[#A3E635]' : ''
            }`}
          >
            Live GPS
          </button>
          <button
            type="button"
            onClick={() => navigate('smart-billing')}
            className={`hover:text-[#F3F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'smart-billing' ? 'text-[#A3E635]' : ''
            }`}
          >
            Smart Billing
          </button>
          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className={`hover:text-[#F3F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'ai-assistant' ? 'text-[#A3E635]' : ''
            }`}
          >
            AI Assistant
          </button>
          <button
            type="button"
            onClick={() => navigate('farmer-dashboard')}
            className={`hover:text-[#F3F7F4] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute.includes('dashboard') ? 'text-[#A3E635]' : ''
            }`}
          >
            Dashboards
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate(firebaseUser ? 'booking-checkout' : 'login')}
            className="px-4 py-2 text-xs font-semibold bg-[#A3E635] text-[#0B100E] rounded-lg hover:bg-[#bef264] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {firebaseUser ? 'Book Equipment' : 'Sign In / Book'}
          </button>
        </div>
      </header>

      {/* Offline Sync Banner if queued items exist */}
      {(offlineQueue.length > 0 || !isOnline) && (
        <div className="bg-[#16221D] border-b border-amber-500/30 px-4 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
          <span>
            {!isOnline
              ? 'Offline Mode Active — New booking requests are queued locally.'
              : `${offlineQueue.length} offline booking request(s) ready to synchronize.`}
          </span>
          {isOnline && offlineQueue.length > 0 && (
            <button
              type="button"
              onClick={() => void syncOfflineQueue()}
              className="px-3 py-1 rounded bg-[#A3E635] text-[#0B100E] font-semibold cursor-pointer"
            >
              Sync Now
            </button>
          )}
        </div>
      )}

      {/* Body: Fullscreen for Landing, or 240px Sidebar + Workspace for app routes */}
      {isLanding ? (
        <main className="flex-1">{children}</main>
      ) : (
        <div className="flex-1 flex relative">
          <aside
            className={`${
              sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } fixed lg:sticky top-16 left-0 z-30 w-64 h-[calc(100vh-4rem)] overflow-y-auto bg-[#0E1512] border-r border-white/10 p-4 transition-transform duration-200 shrink-0`}
          >
            <div className="pb-3 mb-3 border-b border-white/10">
              <div className="text-xs text-[#97A89E]">Signed in workspace</div>
              <div className="text-sm font-semibold text-[#F3F7F4] truncate mt-0.5">{profile.displayName}</div>
              <div className="text-xs text-[#A3E635] capitalize mt-0.5">
                {profile.role} · {profile.village}
              </div>
            </div>

            <div className="space-y-5">
              {SIDEBAR_GROUPS.map((group) => (
                <div key={group.title}>
                  <div className="text-xs font-medium text-[#708278] mb-1.5 px-2">{group.title}</div>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeRoute === item.route;
                      return (
                        <button
                          key={item.route}
                          type="button"
                          onClick={() => {
                            navigate(item.route);
                            setSidebarOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                            active
                              ? 'bg-[#172720] text-[#A3E635]'
                              : 'text-[#B5C4BC] hover:bg-[#141E1A] hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-[1280px] mx-auto w-full">
            {children}
          </main>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#090D0B] px-6 py-8 text-xs text-[#7F9187]">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <span className="font-display text-sm font-semibold text-[#F3F7F4]">AgriVerse</span>
            <span className="mx-2">·</span>
            <span>GPS-Verified Agricultural Machinery & Field Service Platform</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigate('about')} className="hover:text-white cursor-pointer">
              About
            </button>
            <button type="button" onClick={() => navigate('marketplace')} className="hover:text-white cursor-pointer">
              Marketplace
            </button>
            <button type="button" onClick={() => navigate('boundary-mapping')} className="hover:text-white cursor-pointer">
              GPS Mapping
            </button>
            <button type="button" onClick={() => navigate('community-sharing')} className="hover:text-white cursor-pointer">
              Village Sharing
            </button>
            <button type="button" onClick={() => navigate('help-support')} className="hover:text-white cursor-pointer">
              Help & Support
            </button>
          </div>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl bg-[#16221D] border border-[#A3E635]/40 text-xs font-medium text-[#F3F7F4] shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};
