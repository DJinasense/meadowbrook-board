import { useEffect, useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useCurrentUser } from '../lib/useCurrentUser';

// A simple list of registered members. Name, and unit only where a member has
// chosen to show it (the member_directory view already applies that).
export default function Contacts({ onBack }) {
  const { currentUser, loading } = useCurrentUser();
  const [members, setMembers] = useState(null);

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="max-w-2xl mx-auto p-4">
        <button onClick={() => { if (onBack) onBack(); }} className="flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-1 flex items-center gap-2">
          <Users className="w-5 h-5" /> Contacts
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">Registered Building 7 members.</p>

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
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{m.username}</span>
                {m.apartment && <span className="text-sm text-slate-500 dark:text-slate-400">{m.apartment}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
