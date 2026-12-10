import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from './components/ui/sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { VantaCanvas } from './fx/VantaCanvas';
import { LightningLayer } from './fx/LightningLayer';
import { ElectricTransition } from './fx/ElectricTransition';
import Home from './pages/Home';
import Chat from './pages/Chat';
import Section from './pages/Section';
import Settings from './pages/Settings';
import Admin from './pages/Admin';
import Preview from './pages/Preview';
import { ChromeDefs } from './components/vanta/Chrome';
import { ForgotPage, LoginPage, RegisterPage, ResetPage } from './pages/AuthPages';

const Private = ({ children, admin }) => {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
};

const Public = ({ children }) => {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return user ? <Navigate to="/" replace /> : children;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ChromeDefs />
        <VantaCanvas />
        <LightningLayer />
        <ElectricTransition />
        <Routes>
          <Route path="/login" element={<Public><LoginPage /></Public>} />
          <Route path="/register" element={<Public><RegisterPage /></Public>} />
          <Route path="/forgot-password" element={<Public><ForgotPage /></Public>} />
          <Route path="/reset-password" element={<ResetPage />} />
          <Route path="/" element={<Private><Home /></Private>} />
          <Route path="/chat" element={<Private><Chat /></Private>} />
          <Route path="/section/:id" element={<Private><Section /></Private>} />
          <Route path="/settings" element={<Private><Settings /></Private>} />
          <Route path="/preview" element={<Private><Preview /></Private>} />
          <Route path="/admin" element={<Private admin><Admin /></Private>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-center" theme="dark" toastOptions={{ className: 'vx-toast' }} />
      </AuthProvider>
    </BrowserRouter>
  );
}
