import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, Copy, Download, Share2, User } from 'lucide-react';
import { toast } from 'sonner';
import { NeonBox } from '../vanta/NeonBox';
import { downloadFile } from '../../lib/api';

const copy = async (text) => {
  try { await navigator.clipboard.writeText(text); toast.success('Copied'); } catch { toast.error('Copy is not available here'); }
};

const CodeBlock = ({ lang, code, idx }) => (
  <div className="vx-code" data-testid={`code-block-${idx}`}>
    <div className="vx-code-head">
      <span>{lang || 'code'}</span>
      <span className="vx-code-actions">
        <button type="button" onClick={() => copy(code)} aria-label="Copy code"><Copy size={13} /></button>
        <button type="button" onClick={() => downloadFile(`vanta-snippet.${lang || 'txt'}`, code, 'text/plain')} aria-label="Download code"><Download size={13} /></button>
      </span>
    </div>
    <pre><code>{code}</code></pre>
  </div>
);

export const RichText = ({ text }) => {
  const parts = text.split(/```(\w*)\n?([\s\S]*?)```/g);
  const out = [];
  for (let i = 0; i < parts.length; i += 3) {
    if (parts[i]) out.push(<p key={`t${i}`} className="vx-rich-text">{parts[i].trim()}</p>);
    if (parts[i + 2] !== undefined) out.push(<CodeBlock key={`c${i}`} idx={i} lang={parts[i + 1]} code={parts[i + 2]} />);
  }
  return <>{out.map((o, i) => <Fragment key={i}>{o}</Fragment>)}</>;
};

function useReveal(text, active) {
  const [n, setN] = useState(active ? 0 : text.length);
  useEffect(() => {
    if (!active) return undefined;
    const step = Math.max(2, Math.ceil(text.length / 120));
    const id = setInterval(() => setN((v) => { if (v + step >= text.length) { clearInterval(id); return text.length; } return v + step; }), 16);
    return () => clearInterval(id);
  }, [text, active]);
  return text.slice(0, n);
}

const Actions = ({ msg }) => {
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'VANTA AI', text: msg.content }); } catch { /* cancelled */ } } else copy(msg.content);
  };
  return (
    <div className="vx-msg-actions">
      <button type="button" onClick={() => copy(msg.content)} data-testid={`message-copy-${msg.id}`}><Copy size={13} /> Copy</button>
      <button type="button" onClick={() => downloadFile(`vanta-response-${msg.id.slice(0, 8)}.md`, msg.content)} data-testid={`message-download-${msg.id}`}><Download size={13} /> Download</button>
      <button type="button" onClick={share} data-testid={`message-share-${msg.id}`}><Share2 size={13} /> Share</button>
    </div>
  );
};

export const MessageBubble = ({ msg }) => {
  const shown = useReveal(msg.content, !!msg.fresh && msg.role === 'assistant');
  if (msg.role === 'user') {
    return (
      <div className="vx-row user" data-testid="chat-message-user">
        <NeonBox cut={12} shape="tailR" tone="blue" current className="vx-bubble" innerClassName="vx-bubble-fill">
          <p className="vx-rich-text">{msg.content}</p>
          {msg.pending && <span className="vx-pending"><Check size={11} /> sending</span>}
        </NeonBox>
        <span className="vx-avatar" aria-hidden><User size={18} /></span>
      </div>
    );
  }
  if (msg.kind === 'notice') {
    return (
      <div className="vx-row assistant" data-testid="chat-message-notice">
        <NeonBox cut={12} shape="tailL" tone="amber" current className="vx-bubble" innerClassName="vx-bubble-fill">
          <p className="vx-notice-title"><AlertTriangle size={14} /> AI engine required</p>
          <p className="vx-rich-text">{msg.content}</p>
          <Link to="/section/system" className="vx-link" data-testid="notice-system-link">View system status</Link>
        </NeonBox>
      </div>
    );
  }
  return (
    <div className="vx-row assistant" data-testid="chat-message-assistant">
      <NeonBox cut={12} shape="tailL" tone="violet" current className="vx-bubble" innerClassName="vx-bubble-fill">
        <RichText text={shown} />
        {msg.meta?.model && <span className="vx-model">{msg.meta.model}</span>}
        <Actions msg={msg} />
      </NeonBox>
    </div>
  );
};
