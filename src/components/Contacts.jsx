import { useEffect, useState } from 'react';
import { ArrowLeft, Users, Lock, Phone } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useCurrentUser } from '../lib/useCurrentUser';
import { useSiteSettings } from '../lib/siteSettings';
import { navigate } from '../lib/router';

// Emergency contacts (shown to everyone) above the registered members list.
// Tick members to start a private chat with them.
// Name, and unit only where a member has chosen to show it (member_directory applies that).
export default function Contacts({ onBack }) {
  const { currentUser, loading } = useCurrentUser();
  const { settings } = useSiteSettings();
  const emergency = Array.isArray(settings.emergencyContacts) ? settings.emergencyContacts : [];
  const [members, setMembers] = useState(null);
  const [picked, setPicked] = useState({});
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!currentUser) return;
    let active = true;
    supabase
      .from('member_directory')
      .select('id, username, apartment')
      .order('username')
      .then(({ data }) => { if (active) setMembers(data || []); });
    return () => { active = false; };
  }, [currentUser]);

  const chosen = Object.keys(picked).filter((id) => picked[id]);

  async function startChat() {
    if (chosen.length === 0 || starting || !currentUser) return;
    setStarting(true); setError(null);
    const { data: chat, error: chatErr } = await supabase.from('private_chats').insert({}).select('id').single();
    if (chatErr || !chat) { setStarting(false); setError(currentUser.is_muted ? 'Your account cannot start chats right now.' : 'The chat could not be started. Please try again.'); return; }
    const rows = [currentUser.id, ...chosen].map((user_id) => ({ chat_id: chat.id, user_id }));
    const { error: memErr } = await supabase.from('private_chat_members').insert(rows);
    setStarting(false);
    if (memErr) { setError('The chat was created, but people could not all be added. Please try again.'); return; }
    navigate('chat', chat.id);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-2xl mx-auto p-4 pb-28">
        <button onClick={() => { if (onBack) onBack(); }} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1 flex items-center gap-2">
          <Users className="w-5 h-5" /> Contacts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">Emergency numbers, then registered Building 7 members.</p>

        {emergency.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">Emergency contacts</h2>
            <ul className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-700">
              {emergency.map((c, i) => (
                <li key={`${c.name}-${i}`} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{c.name}</p>
                    {c.note && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.note}</p>}
                  </div>
                  {c.phone && (
                    <a
                      href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                      className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-semibold text-xs hover:bg-blue-100 dark:hover:bg-blue-900/50"
                    >
                      <Phone className="w-3.5 h-3.5" /> {c.phone}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">Members</h2>

        {loading ? null : !currentUser ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-5">
            Log in to see the member list.
          </p>
        ) : members === null ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : members.length === 0 ? (
          <p className="text-sm text-slate-400">No members yet.</p>
        ) : (
          <ul className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-700">
            {members.filter((m) => m.id !== currentUser.id).map((m) => (
              <li key={m.id}>
                <label className="flex items-center gap-3 px-4 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!picked[m.id]}
                    onChange={(e) => setPicked({ ...picked, [m.id]: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <span className="flex-1 text-sm font-medium text-slate-800 dark:text-slate-100">{m.username}</span>
                  {m.apartment && <span className="text-sm text-slate-500 dark:text-slate-400">{m.apartment}</span>}
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      {currentUser && chosen.length > 0 && (
        <div className="fixed bottom-0 inset-x-0 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 px-4 py-3">
          <div className="max-w-2xl mx-auto">
            {error && <p className="text-sm text-red-500 mb-2">{error}</p>}
            <button onClick={startChat} disabled={starting} className="w-full flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white py-2.5 rounded-lg font-semibold text-sm disabled:opacity-50">
              <Lock className="w-4 h-4" /> {starting ? 'Starting…' : `Start private chat with ${chosen.length}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
