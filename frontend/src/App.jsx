import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './features/auth/hooks/useAuth.js';
import { AuthLayout } from './features/auth/ui/AuthLayout.jsx';
import { ChatWorkspace } from './features/conversation/ui/ChatWorkspace.jsx';
import { LoginPage } from './features/auth/ui/LoginPage.jsx';
import { RegisterPage } from './features/auth/ui/RegisterPage.jsx';

export default function App() {
  const { user, status, initialize } = useAuth();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) {
      return;
    }

    initialized.current = true;
    initialize();
  }, [initialize]);

  if (status === 'loading' && !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7fb] dark:bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" role="status" aria-label="Loading your account" />
      </main>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <AuthLayout><LoginPage /></AuthLayout>}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <AuthLayout><RegisterPage /></AuthLayout>}
      />
      <Route path="/" element={user ? <ChatWorkspace /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
    </Routes>
  );
}
