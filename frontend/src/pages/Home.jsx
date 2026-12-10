import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, MessageSquareMore, Mic, SendHorizontal, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { GuardianAnchor, NeonBox, VantaTitle } from '../components/vanta/NeonBox';
import { LEFT_NAV, QUICK, RIGHT_NAV } from '../components/vanta/navItems';
import { MenuSheet } from '../components/vanta/MenuSheet';
import { statusLabel, useSystemStatus } from '../components/vanta/status';
import { Waveform } from '../fx/Waveform';
import { useMicrophone } from '../hooks/useMicrophone';

const NavColumn = ({ items, side }) => {
  const nav = useNavigate();
  return (
    <NeonBox as="nav" cut={14} weight={1.3} current className={`vx-side-nav ${side}`} innerClassName="vx-side-fill" data-testid={`home-nav-${side}`}>
      {items.map(({ id, label, icon: Icon, to }, i) => (
        <NeonBox key={id} as="button" type="button" cut={6} weight={0.7} className="vx-nav-btn"
          style={{ animationDelay: `${0.15 + i * 0.06}s` }}
          onClick={() => nav(to)} data-testid={`home-nav-${id}`} aria-label={label}>
          <Icon size={15} strokeWidth={1.8} /> <span>{label}</span>
        </NeonBox>
      ))}
    </NeonBox>
  );
};

export default function Home() {
  const nav = useNavigate();
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState('');
  const mic = useMicrophone();
  const status = useSystemStatus();
  const label = statusLabel(status, mic.active);
  const told = useRef(false);

  useEffect(() => { if (mic.error) toast.error(mic.error); }, [mic.error]);

  const talk = () => {
    if (!mic.active && !told.current) {
      told.current = true;
      toast('Microphone live: VANTA reacts to your voice. Speech recognition (faster-whisper) is connected in Phase Two.');
    }
    mic.toggle();
  };

  const submit = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (t) nav('/chat', { state: { initialMessage: t } });
  };

  return (
    <Screen testId="home-screen" className="vx-home">
      <header className="vx-home-header">
        <button type="button" className="vx-icon-btn" onClick={() => setMenu(true)} aria-label="Open menu" data-testid="home-menu-button"><Menu size={22} /></button>
        <VantaTitle sub="YOUR PERSONAL AI ASSISTANT" />
        <button type="button" className="vx-icon-btn" onClick={() => nav('/settings')} aria-label="Settings" data-testid="home-settings-button"><Settings size={21} /></button>
      </header>

      <section className="vx-stage">
        <GuardianAnchor layout="home" className="vx-anchor-home" />
        <NavColumn items={LEFT_NAV} side="left" />
        <NavColumn items={RIGHT_NAV} side="right" />
        <NeonBox shape="hex" className={`vx-status tone-status-${label.tone}`} data-testid="home-system-status">
          <span className="vx-dot" /> {label.text}
        </NeonBox>
      </section>

      <form onSubmit={submit} className="vx-msgbar-form" data-testid="home-message-form">
        <NeonBox shape="hex" cut={16} weight={1.5} current className="vx-msgbar" innerClassName="vx-msgbar-fill">
          <span className="vx-msgbar-icon"><MessageSquareMore size={20} /></span>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your message..."
            className="vx-input-bare" maxLength={8000} data-testid="home-message-input" aria-label="Message VANTA" />
          <button type="submit" className="vx-send" aria-label="Send" data-testid="home-message-send-button"><SendHorizontal size={20} /></button>
        </NeonBox>
      </form>

      <div className="vx-or"><span /> OR <span /></div>

      <div className="vx-voice">
        <Waveform mirror="center" bars={76} className="vx-voice-wave-full" testId="home-waveform" />
        <button type="button" onClick={talk} className={`vx-mic ${mic.active ? 'on' : ''}`} aria-pressed={mic.active}
          aria-label={mic.active ? 'Stop listening' : 'Talk to VANTA'} data-testid="home-voice-button">
          <span className="vx-mic-chrome" /><span className="vx-mic-ring" /><span className="vx-mic-ring b" />
          <span className="vx-mic-core"><Mic size={34} strokeWidth={1.8} /></span>
        </button>
        <NeonBox shape="hex" className="vx-talk-label" data-testid="home-talk-label">{mic.active ? 'LISTENING…' : 'TALK TO VANTA'}</NeonBox>
      </div>

      <NeonBox cut={14} weight={1.3} current className="vx-quick" innerClassName="vx-quick-fill" data-testid="home-quick-tools">
        {QUICK.map(({ id, label: l, icon: Icon, to }) => (
          <NeonBox key={id} as="button" type="button" cut={8} weight={0.75} className="vx-quick-btn" onClick={() => nav(to)} data-testid={`home-quick-${id}`}>
            <Icon size={21} strokeWidth={1.6} /><span>{l}</span>
          </NeonBox>
        ))}
      </NeonBox>

      <NeonBox shape="hex" cut={10} weight={0.9} className="vx-footer-bar" data-testid="home-footer">VANTA AI · ALWAYS HERE · ALWAYS EVOLVING</NeonBox>
      <MenuSheet open={menu} onOpenChange={setMenu} />
    </Screen>
  );
}
