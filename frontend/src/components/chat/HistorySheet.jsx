import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquarePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet';
import { api, errorMessage } from '../../lib/api';

export const HistorySheet = ({ open, onOpenChange, currentId, onSelect, onNew }) => {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['conversations'], queryFn: () => api.get('/conversations').then((r) => r.data.conversations), enabled: open });
  const remove = async (id) => {
    try {
      await api.delete(`/conversations/${id}`);
      qc.invalidateQueries({ queryKey: ['conversations'] });
      if (id === currentId) onNew();
    } catch (e) { toast.error(errorMessage(e)); }
  };
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="vx-sheet" data-testid="chat-history-sheet">
        <SheetTitle className="vx-sheet-title">CONVERSATIONS</SheetTitle>
        <button type="button" className="vx-sheet-link primary" onClick={() => { onNew(); onOpenChange(false); }} data-testid="history-new-button">
          <MessageSquarePlus size={16} /> New conversation
        </button>
        <div className="vx-sheet-list">
          {q.isLoading && <p className="vx-muted">Loading…</p>}
          {q.data?.length === 0 && <p className="vx-muted" data-testid="history-empty">No saved conversations yet.</p>}
          {q.data?.map((c) => (
            <div key={c.id} className={`vx-history-item ${c.id === currentId ? 'active' : ''}`}>
              <button type="button" className="vx-history-open" onClick={() => { onSelect(c.id); onOpenChange(false); }} data-testid={`history-item-${c.id}`}>
                <span>{c.title}</span>
                <small>{new Date(c.updated_at).toLocaleString()}</small>
              </button>
              <button type="button" className="vx-history-del" onClick={() => remove(c.id)} aria-label="Delete conversation" data-testid={`history-delete-${c.id}`}><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
};
