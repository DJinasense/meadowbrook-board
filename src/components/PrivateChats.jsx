import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Lock, Send, UserPlus } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useCurrentUser } from '../lib/useCurrentUser';
import { navigate } from '../lib/router';
import AutoGrowTextarea from './AutoGrowTextarea';

const MUTED_NOTICE = 'An admin has paused posting on your account, including sending messages.';

function formatTime(value) {
  const d = new Date(value);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString();
}

// Your private chats. Start a new one from the Contacts page.
export function PrivateChatList({ onBack }) {
  const { currentUser, loading: authLoading } = useCurrentUser();
  const [chats, setChats] = useState(null);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    (async () => {
      const { data: mine } = await supabase.from('private_chat_members').select('chat_id').eq('user_id', currentUser.id);
      const ids = (mine || []).map((r) => r.chat_id);
      if (ids.length === 0) { if (active) setChats([]); return; }
      const [{ data: rows }, { data: people }] = await Promise.all([
        supabase.from('private_chats').select('id, name, created_at').in('id', ids).order('created_at', { ascending: false }),
        supabase.from('private_chat_members').select('chat_id, user_id').in('chat_id', ids),
      ]);
      const memberIds = [...new Set((people || []).map((p) => p.user_id))];
      const { data: names } = memberIds.length
        ? await supabase.from('member_directory').select('id, username').in('id', memberIds)
        : { data: [] };
      const nameOf = Object.fromEntries((names || []).map((n) => [n.id, n.username]));
      if (!active) return;
      setChats((rows || []).map((c) => ({
        ...c,
        people: (people || []).filter((p) => p.chat_id === c.id).map((p) => nameOf[p.user_id] || 'Member'),
      })));
    })();
    return () => { active = false; };
  }, [currentUser]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-2xl mx-auto p-4">
        <button onClick={() => { if (onBack) onBack(); }} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="flex items-center justify-between mb-5">
          <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Lock className="w-5 h-5" /> Private Chat
          </h1>
          {currentUser && (
            <button onClick={() => navigate('contacts')} className="flex items-center gap-1.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-3 py-2 rounded-lg">
              <UserPlus className="w-4 h-4" /> New chat
            </button>
          )}
        </div>

        {authLoading ? null : !currentUser ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
            Log in to start or join a private chat.
          </p>
        ) : chats === null ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : chats.length === 0 ? (
          <p className="text-sm text-slate-400">No private chats yet. Tap New chat and pick who to include.</p>
        ) : (
          <ul className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-700">
            {chats.map((c) => (
              <li key={c.id}>
                <button onClick={() => navigate('chat', c.id)} className="w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                  <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{c.name || c.people.join(', ') || 'Private chat'}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">{c.people.join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// One private chat: its messages, and a box to send.
export default function PrivateChat({ chatId, onBack }) {
  const { currentUser } = useCurrentUser();
  const [chat, setChat] = useState(null);
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const me = currentUser?.id;

  async function load() {
    if (!chatId) return;
    const [{ data: c }, { data: m }, { data: msgs }] = await Promise.all([
      supabase.from('private_chats').select('id, name').eq('id', chatId).maybeSingle(),
      supabase.from('private_chat_members').select('user_id').eq('chat_id', chatId),
      supabase.from('private_chat_messages').select('id, sender_id, content, created_at').eq('chat_id', chatId).order('created_at'),
    ]);
    const ids = (m || []).map((r) => r.user_id);
    const { data: names } = ids.length ? await supabase.from('member_directory').select('id, username').in('id', ids) : { data: [] };
    setChat(c || null);
    setMembers(names || []);
    setMessages(msgs || []);
  }

  useEffect(() => {
    if (!me) return;
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [me, chatId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ block: 'end' }); }, [messages.length]);

  const nameOf = (id) => members.find((m) => m.id === id)?.username || 'Former member';

  async function send() {
    const text = draft.trim();
    if (!text || sending || !me) return;
    setSending(true); setError(null);
    const { error: err } = await supabase.from('private_chat_messages').insert({ chat_id: chatId, sender_id: me, content: text });
    setSending(false);
    if (err) { setError(currentUser?.is_muted ? MUTED_NOTICE : 'That message could not be sent. Please try again.'); return; }
    setDraft('');
    load();
  }

  if (!currentUser) {
    return <div className="p-6 text-sm text-slate-500">Log in to see this chat.</div>;
  }
  if (chat === null) {
    return <div className="p-6 text-sm text-slate-400">Loading…</div>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-2xl w-full mx-auto p-4 flex-1 flex flex-col">
        <button onClick={() => { if (onBack) onBack(); }} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-3">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-lg font-bold text-slate-800 dark:text-slate-100">{chat.name || 'Private chat'}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Only the people in this chat can see it. {members.map((m) => m.username).join(', ')}</p>

        <div className="flex-1 space-y-2 mb-4">
          {messages.length === 0 && <p className="text-sm text-slate-400">No messages yet.</p>}
          {messages.map((m) => (
            <div key={m.id} className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${m.sender_id === me ? 'ml-auto bg-blue-700 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'}`}>
              <p className="text-[11px] opacity-75 mb-0.5">{m.sender_id === me ? 'You' : nameOf(m.sender_id)} · {formatTime(m.created_at)}</p>
              <p className="whitespace-pre-wrap break-words">{m.content}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {error && <p className="text-sm text-red-500 mb-2">{error}</p>}
        <div className="flex gap-2 items-end sticky bottom-0 bg-white dark:bg-slate-900 pt-2 pb-2">
          <AutoGrowTextarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a message…"
            disabled={currentUser.is_muted}
            className="flex-1 px-3 py-2.5 border border-slate-200 dark:border-slate-600 rounded-lg text-base bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          />
          <button onClick={send} disabled={sending || !draft.trim() || currentUser.is_muted} className="bg-blue-700 hover:bg-blue-800 text-white px-4 py-2.5 rounded-lg disabled:opacity-50">
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
