import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { History, Maximize2, Mic, Minimize2, Plus, SendHorizontal, X } from 'lucide-react';
import { toast } from 'sonner';
import { Screen } from '../components/vanta/Screen';
import { GuardianAnchor, NeonBox } from '../components/vanta/NeonBox';
import { useSystemStatus } from '../components/vanta/status';
import { MessageBubble } from '../components/chat/MessageBubble';
import { HistorySheet } from '../components/chat/HistorySheet';
import { Waveform } from '../fx/Waveform';
import { vanta, useVanta } from '../fx/vantaStore';
import { useMicrophone } from '../hooks/useMicrophone';
import { api, errorMessage } from '../lib/api';

const KEY = 'vanta.conversation';
const SUGGEST = ['What can you do today?', 'Help me plan my week', 'Explain how you work'];

const Header = ({ status, onHistory, onClose }) => {
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const toggleFull = () => {
    if (!document.documentElement.requestFullscreen) { toast('Full screen: add VANTA to your home screen to open it as a full-screen app.'); return; }
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {});
  };
  const ai = status.data?.ai_engine?.state;
  const online = !status.isError && !!status.data;
  return (
    <header className="vx-chat-header">
      <button type="button" className="vx-icon-btn" onClick={onHistory} aria-label="Conversation history" data-testid="chat-history-button"><History size={19} /></button>
      <div className="vx-chat-brand">
        <span className="vx-chat-title">VANTA AI</span>
        <span className={`vx-online ${online ? 'on' : 'off'}`} data-testid="chat-online-status"><i /> {online ? 'Online' : 'Offline'}</span>
        {online && ai !== 'online' && <span className="vx-ai-flag" data-testid="chat-ai-engine-status">AI engine {ai === 'unreachable' ? 'offline' : 'not connected'}</span>}
      </div>
      <div className="vx-chat-tools">
        <button type="button" className="vx-icon-btn sm" onClick={toggleFull} aria-label="Expand" data-testid="chat-expand-button">{full ? <Minimize2 size={17} /> : <Maximize2 size={17} />}</button>
        <button type="button" className="vx-icon-btn sm" onClick={onClose} aria-label="Close conversation" data-testid="chat-close-button"><X size={19} /></button>
      </div>
    </header>
  );
};

export default function Chat() {
  const nav = useNavigate();
  const location = useLocation();
  const qc = useQueryClient();
  const status = useSystemStatus();
  const mic = useMicrophone();
  const { state } = useVanta();
  const [convId, setConvId] = useState(() => localStorage.getItem(KEY));
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState(false);
  const listRef = useRef(null);
  const idRef = useRef(convId);
  const started = useRef(false);

  const select = useCallback(async (id) => {
    idRef.current = id;
    setConvId(id);
    if (!id) { localStorage.removeItem(KEY); setMessages([]); return; }
    localStorage.setItem(KEY, id);
    try {
      const r = await api.get(`/conversations/${id}`);
      setMessages(r.data.messages);
    } catch {
      idRef.current = null; setConvId(null); localStorage.removeItem(KEY); setMessages([]);
    }
  }, []);

  const send = useCallback(async (content) => {
    const body = content.trim();
    if (!body) return;
    setSending(true);
    vanta.setState('thinking');
    const temp = { id: `tmp-${Date.now()}`, role: 'user', content: body, pending: true };
    setMessages((m) => [...m, temp]);
    try {
      let id = idRef.current;
      if (!id) {
        const c = await api.post('/conversations', {});
        id = c.data.conversation.id;
        idRef.current = id; setConvId(id); localStorage.setItem(KEY, id);
      }
      const r = await api.post(`/conversations/${id}/messages`, { content: body });
      setMessages((m) => [...m.filter((x) => x.id !== temp.id), r.data.user_message, { ...r.data.reply, fresh: true }]);
      qc.invalidateQueries({ queryKey: ['conversations'] });
      if (r.data.reply.role === 'assistant') {
        vanta.setState('speaking');
        setTimeout(() => vanta.get().state === 'speaking' && vanta.setState('idle'), Math.min(7000, 900 + r.data.reply.content.length * 18));
      } else vanta.setState('idle');
    } catch (e) {
      setMessages((m) => m.filter((x) => x.id !== temp.id));
      setText(body);
      toast.error(errorMessage(e));
      vanta.setState('idle');
    } finally {
      setSending(false);
    }
  }, [qc]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const initial = location.state?.initialMessage;
    if (initial) nav(location.pathname, { replace: true, state: null });
    (async () => {
      if (idRef.current) await select(idRef.current);
      if (initial) send(initial);
    })();
  }, [location, nav, select, send]);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages]);
  useEffect(() => { if (mic.error) toast.error(mic.error); }, [mic.error]);

  const submit = (e) => {
    e.preventDefault();
    if (sending) return;
    const t = text;
    setText('');
    send(t);
  };

  const footerText = { thinking: 'VANTA IS THINKING…', speaking: 'VANTA IS RESPONDING…', listening: 'LISTENING…', executing: 'EXECUTING…' }[state] || 'READY';

  return (
    <Screen testId="chat-screen" className="vx-chat">
      <Header status={status} onHistory={() => setHistory(true)} onClose={() => nav('/')} />
      <GuardianAnchor layout="chat" className="vx-anchor-chat" />
      <div ref={listRef} className="vx-messages" data-testid="chat-message-list" aria-live="polite">
        {messages.length === 0 && (
          <div className="vx-welcome" data-testid="chat-empty-state">
            <NeonBox cut={12} tone="violet" className="vx-bubble" innerClassName="vx-bubble-fill">
              <p className="vx-rich-text">VANTA is standing by. Your conversations are saved securely to your account.</p>
              {status.data?.ai_engine?.state !== 'online' && (
                <p className="vx-rich-text vx-dim">Replies need your own AI engine (Ollama, llama.cpp or OmniRoute). Until it is connected, messages are saved but not answered.</p>
              )}
            </NeonBox>
            <div className="vx-suggest">
              {SUGGEST.map((s, i) => <button key={s} type="button" onClick={() => setText(s)} data-testid={`chat-suggestion-${i}`}>{s}</button>)}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={m.id} className="vx-msg-wrap">
            <MessageBubble msg={m} />
            {i === messages.length - 1 && m.role !== 'user' && <Waveform bars={44} className="vx-bubble-wave" testId="chat-reply-waveform" />}
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="vx-composer-form" data-testid="chat-composer">
        <NeonBox shape="hex" cut={14} weight={1.5} current className="vx-composer" innerClassName="vx-composer-fill">
          <button type="button" className="vx-round-btn" aria-label="Attach file" data-testid="chat-attach-button"
            onClick={() => toast('File attachments arrive in Phase Three with secure file handling.')}><Plus size={18} /></button>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask me anything..." maxLength={8000}
            className="vx-input-bare" data-testid="chat-input" aria-label="Message VANTA" />
          <button type="button" className={`vx-round-btn ${mic.active ? 'live' : ''}`} onClick={mic.toggle} aria-pressed={mic.active}
            aria-label="Voice input" data-testid="chat-voice-button"><Mic size={17} /></button>
          <button type="submit" className="vx-send" disabled={sending} aria-label="Send" data-testid="chat-send-button"><SendHorizontal size={19} /></button>
        </NeonBox>
      </form>
      <div className="vx-chat-foot" data-testid="chat-activity-status">
        <Waveform bars={26} className="vx-foot-wave" testId="chat-waveform" />
        <span>{footerText}</span>
      </div>
      <HistorySheet open={history} onOpenChange={setHistory} currentId={convId} onSelect={select} onNew={() => select(null)} />
    </Screen>
  );
}
