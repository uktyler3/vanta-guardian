import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { GuardianAnchor, VantaTitle } from './NeonBox';

export const PageHeader = ({ title, back = '/' }) => {
  const nav = useNavigate();
  return (
    <header className="vx-page-header">
      <button type="button" className="vx-icon-btn" onClick={() => nav(back)} aria-label="Back" data-testid="page-back-button"><ArrowLeft size={20} /></button>
      <div className="vx-page-head-mid">
        <VantaTitle small />
        <h2 className="vx-page-title" data-testid="page-title">{title}</h2>
      </div>
      <GuardianAnchor layout="compact" className="vx-anchor-mini" />
    </header>
  );
};
