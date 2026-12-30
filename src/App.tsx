import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WorkplaceProvider, useWorkplace } from './context/WorkplaceContext';
import { AppShell } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { OnboardingSecurityGate } from './pages/OnboardingSecurityGate';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { RamsPage, ZohoSignPage } from './pages/WorkflowsPage';
import { AnnouncementsPage, DirectoryPage } from './pages/DirectoryAndCommsPages';
import {
  AdminAuditPage,
  EventsPage,
  LearningPage,
  RecognitionPage,
  SelfServicePage,
  SupportPage,
} from './pages/WorkplaceModulesPages';
import { IdeationPage } from './pages/IdeationPage';
import { ProjectTrackerPage } from './pages/ProjectTrackerPage';

const WorkplaceRoutes: React.FC = () => {
  const { isAuthenticated, authMode, currentUser, mfaRequiredPending } = useWorkplace();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  if (authMode === 'supabase' && (currentUser.mustChangePassword || mfaRequiredPending)) {
    return <OnboardingSecurityGate />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/directory" element={<DirectoryPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/signing" element={<ZohoSignPage />} />
        <Route path="/rams" element={<RamsPage />} />
        <Route path="/self-service" element={<SelfServicePage />} />
        <Route path="/support" element={<SupportPage mode="it_support" />} />
        <Route path="/security-incident" element={<SupportPage mode="security_incident" />} />
        <Route path="/learning" element={<LearningPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/ideation" element={<IdeationPage />} />
        <Route path="/tracker" element={<ProjectTrackerPage />} />
        <Route path="/recognition" element={<RecognitionPage />} />
        <Route path="/admin" element={<AdminAuditPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <WorkplaceProvider>
        <WorkplaceRoutes />
      </WorkplaceProvider>
    </BrowserRouter>
  );
}

export default App;
