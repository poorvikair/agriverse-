import React from 'react';
import { AppShell } from './components/layout/AppShell';
import { AgriProvider, useAgri } from './context/AgriContext';
import {
  AiFarmingAssistantPage,
  CommunitySharingPage,
  HelpSupportPage,
  NotificationsPage,
  ProfileSettingsPage,
} from './pages/AiCommunityAccountPages';
import { LoginPage, RoleRegistrationPage } from './pages/AuthPages';
import { AboutPage, HomePage } from './pages/LandingAndAbout';
import {
  BookingCheckoutPage,
  BoundaryMappingPage,
  FarmRegistrationPage,
} from './pages/MappingAndBookingPages';
import { EquipmentDetailsPage, MarketplacePage } from './pages/MarketplacePages';
import {
  AdminDashboardPage,
  FarmerDashboardPage,
  OperatorDashboardPage,
  OwnerDashboardPage,
} from './pages/RoleDashboards';
import {
  DigitalInvoicesPage,
  LiveGpsTrackingPage,
  PaymentHistoryPage,
  SmartBillingPage,
  WorkVerificationPage,
} from './pages/TrackingAndBillingPages';

const RouteViewport: React.FC = () => {
  const { activeRoute } = useAgri();

  switch (activeRoute) {
    case 'home':
      return <HomePage />;
    case 'about':
      return <AboutPage />;
    case 'register-farmer':
      return <RoleRegistrationPage role="farmer" />;
    case 'register-owner':
      return <RoleRegistrationPage role="owner" />;
    case 'register-operator':
      return <RoleRegistrationPage role="operator" />;
    case 'login':
      return <LoginPage />;
    case 'farmer-dashboard':
      return <FarmerDashboardPage />;
    case 'marketplace':
      return <MarketplacePage />;
    case 'equipment-details':
      return <EquipmentDetailsPage />;
    case 'farm-registration':
      return <FarmRegistrationPage />;
    case 'boundary-mapping':
      return <BoundaryMappingPage />;
    case 'booking-checkout':
      return <BookingCheckoutPage />;
    case 'live-tracking':
      return <LiveGpsTrackingPage />;
    case 'work-verification':
      return <WorkVerificationPage />;
    case 'smart-billing':
      return <SmartBillingPage />;
    case 'payment-history':
      return <PaymentHistoryPage />;
    case 'digital-invoices':
      return <DigitalInvoicesPage />;
    case 'owner-dashboard':
      return <OwnerDashboardPage />;
    case 'operator-dashboard':
      return <OperatorDashboardPage />;
    case 'admin-dashboard':
      return <AdminDashboardPage />;
    case 'ai-assistant':
      return <AiFarmingAssistantPage />;
    case 'community-sharing':
      return <CommunitySharingPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'profile-settings':
      return <ProfileSettingsPage />;
    case 'help-support':
      return <HelpSupportPage />;
    default:
      return <HomePage />;
  }
};

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B100E] text-[#F3F7F4] flex items-center justify-center p-6">
          <div className="max-w-md rounded-2xl border border-red-500/40 bg-[#111916] p-6 space-y-3">
            <h1 className="font-display text-xl font-bold text-red-300">AgriVerse Application Error</h1>
            <p className="text-xs text-[#C2D0C7] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-[#A3E635] text-[#0B100E] text-xs font-semibold cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AgriProvider>
        <AppShell>
          <RouteViewport />
        </AppShell>
      </AgriProvider>
    </ErrorBoundary>
  );
}
