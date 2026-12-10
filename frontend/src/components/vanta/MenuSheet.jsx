import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Settings, ShieldAlert } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet';
import { ALL_SECTIONS } from './navItems';
import { useAuth } from '../../context/AuthContext';

export const MenuSheet = ({ open, onOpenChange }) => {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const close = () => onOpenChange(false);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="vx-sheet" data-testid="main-menu">
        <SheetTitle className="vx-sheet-title">VANTA COMMAND</SheetTitle>
        <p className="vx-sheet-user" data-testid="menu-user-email">{user?.email}</p>
        <nav className="vx-sheet-list">
          {ALL_SECTIONS.map(({ id, label, icon: Icon, to }) => (
            <Link key={id} to={to} onClick={close} className="vx-sheet-link" data-testid={`menu-link-${id}`}>
              <Icon size={16} /> {label}
            </Link>
          ))}
          <Link to="/settings" onClick={close} className="vx-sheet-link" data-testid="menu-link-settings"><Settings size={16} /> Settings</Link>
          {user?.role === 'admin' && (
            <Link to="/admin" onClick={close} className="vx-sheet-link admin" data-testid="menu-link-admin"><ShieldAlert size={16} /> Administration</Link>
          )}
          <button type="button" className="vx-sheet-link" data-testid="menu-logout-button"
            onClick={async () => { await logout(); close(); nav('/login'); }}>
            <LogOut size={16} /> Sign out
          </button>
        </nav>
      </SheetContent>
    </Sheet>
  );
};
