import { useNavigate } from 'react-router-dom';
import { BarChart3, CheckCircle2, Download, Maximize2, Server, Share2, TrendingUp, User, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { GuardianAnchor, NeonBox } from '../components/vanta/NeonBox';
import { Waveform } from '../fx/Waveform';

const IMG = '/assets/sample/sample_campaign.webp';
const STATS = [
  { icon: BarChart3, label: 'Total Revenue', value: '$12,480', delta: '+24%' },
  { icon: Users, label: 'New Clients', value: '342', delta: '+18%' },
  { icon: Server, label: 'Tasks Completed', value: '87', delta: '+32%' },
];
const STATUS = [['Marketing campaign', 'On Track'], ['Sales targets', 'Exceeding goals'], ['Automations', 'Running smoothly']];

const Bubble = ({ children, tone = 'violet', shape = 'tailL' }) => (
  <NeonBox cut={12} shape={shape} tone={tone} current className="vx-bubble" innerClassName="vx-bubble-fill">{children}</NeonBox>
);

const ImageCard = () => {
  const share = async () => {
    try { if (navigator.share) await navigator.share({ title: 'VANTA AI sample', url: window.location.origin + IMG }); else toast('Sharing is not available on this device'); } catch { /* cancelled */ }
  };
  return (
    <NeonBox cut={14} weight={1.2} current className="vx-media-card" innerClassName="vx-media-fill" data-testid="sample-image-card">
      <img src={IMG} alt="Sample campaign artwork" />
      <div className="vx-media-copy"><b>DREAM BIG</b><b>GROW BIGGER</b><span className="vx-media-v">V</span></div>
      <a href={IMG} target="_blank" rel="noreferrer" className="vx-media-expand" aria-label="Open full size" data-testid="sample-image-expand"><Maximize2 size={14} /></a>
      <div className="vx-media-actions">
        <a href={IMG} download="vanta-sample.webp" data-testid="sample-image-download"><Download size={13} /> Download</a>
        <button type="button" onClick={share} data-testid="sample-image-share"><Share2 size={13} /> Share</button>
      </div>
    </NeonBox>
  );
};

const DashboardCard = () => (
  <NeonBox cut={14} weight={1.2} current className="vx-dash" innerClassName="vx-dash-fill" data-testid="sample-dashboard-card">
    <div className="vx-dash-head"><b>Business Performance</b><span><TrendingUp size={15} /> +24%</span></div>
    <div className="vx-dash-stats">
      {STATS.map(({ icon: Icon, label, value, delta }) => (
        <div key={label}><Icon size={20} /><small>{label}</small><b>{value}</b><em>↗ {delta}</em></div>
      ))}
    </div>
    <ul className="vx-dash-status">
      {STATUS.map(([k, v]) => <li key={k}><CheckCircle2 size={14} /> {k}: <span>{v}</span></li>)}
    </ul>
  </NeonBox>
);

export default function Preview() {
  const nav = useNavigate();
  return (
    <Screen testId="preview-screen" className="vx-chat">
      <header className="vx-chat-header">
        <span />
        <div className="vx-chat-brand">
          <span className="vx-chat-title">VANTA AI</span>
          <span className="vx-online on"><i /> Online</span>
        </div>
        <div className="vx-chat-tools">
          <button type="button" className="vx-icon-btn sm" aria-label="Close preview" onClick={() => nav('/settings')} data-testid="preview-close-button"><X size={19} /></button>
        </div>
      </header>
      <div className="vx-sample-banner" data-testid="preview-sample-banner">SAMPLE PREVIEW · FICTIONAL DATA FOR DESIGN REVIEW ONLY</div>
      <GuardianAnchor layout="chat" className="vx-anchor-chat" />
      <div className="vx-messages">
        <Bubble><p className="vx-rich-text">Of course! I've got you covered. Here's your business dashboard and a stunning image for your next campaign.</p></Bubble>
        <Waveform bars={44} className="vx-bubble-wave" />
        <ImageCard />
        <div className="vx-row user">
          <Bubble tone="blue" shape="tailR"><p className="vx-rich-text">Also, can you manage my business and show me today's progress?</p></Bubble>
          <span className="vx-avatar" aria-hidden><User size={18} /></span>
        </div>
        <Bubble><p className="vx-rich-text">Absolutely! Here's your real-time business overview:</p></Bubble>
        <DashboardCard />
        <Bubble><p className="vx-rich-text">Anything else you'd like me to handle?</p></Bubble>
      </div>
      <div className="vx-chat-foot"><Waveform bars={26} className="vx-foot-wave" /><span>VANTA IS TYPING…</span></div>
    </Screen>
  );
}
