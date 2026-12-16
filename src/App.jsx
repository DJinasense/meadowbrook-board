import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { HandHeart, X, Sparkles } from 'lucide-react';
import { supabase } from './lib/supabaseClient';
import { useTheme } from './lib/useTheme';
import { useRoute, navigate, replaceRoute, seedRoute, goBack } from './lib/router';
import SignupFlow from './components/SignupFlow';
import LoginFlow from './components/LoginFlow';
import ResetPasswordFlow from './components/ResetPasswordFlow';
import MainBoard from './components/MainBoard';
import AdminDashboard from './components/AdminDashboard';
import VisualEditor from './components/VisualEditor';
import Messages from './components/Messages';
import Archives from './components/Archives';
import CustomPageView from './components/CustomPageView';
import Contacts from './components/Contacts';
import PrivateChat, { PrivateChatList } from './components/PrivateChats';
import EmergencyContacts from './components/EmergencyContacts';
import { useCurrentUser } from './lib/useCurrentUser';
import { useSiteSettings } from './lib/siteSettings';
import { siteText, editorIdForRoute } from './lib/siteText';

// Read the URL before supabase-js clears it. A confirmation email link lands
// here with "#...type=signup" (supabase-js signs them in from the same hash);
// an expired or already-used link lands with "#error_code=...".
const landingHash = new URLSearchParams(window.location.hash.slice(1));
const LINK_ERROR_NOTICE = landingHash.get('error_code')
  ? "That email link has expired or was already used. Log in below. If your email still needs confirming, we'll offer to send a fresh link."
  : null;

// An email link overrides whatever screen the URL path pointed at. seedRoute
// leaves the URL alone on purpose — the hash is where supabase-js finds the
// session, and it reads it asynchronously after this module runs.
if (landingHash.get('type') === 'signup') seedRoute('welcome');
else if (LINK_ERROR_NOTICE) seedRoute('login');

// PayPal returns here after a donation. /thanks (Complete) and /donate-cancelled
// (Cancel) show a dismissible banner over whatever screen is open, then the URL
// is cleared back to /. Public routes, so signed-out visitors see them too.
// Copy lives in Site Text (Visual Page Editor); these are the defaults.
const DONATION_NOTICE_KEYS = {
  thanks: { title: 'donate.thanksTitle', body: 'donate.thanksBody' },
  'donate-cancelled': { title: 'donate.cancelledTitle', body: 'donate.cancelledBody' },
};

function DonationReturnNotice() {
  const route = useRoute();
  const { settings } = useSiteSettings();
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    if (DONATION_NOTICE_KEYS[route.view]) {
      setNotice(route.view);
      replaceRoute('landing'); // URL back to /
    }
  }, [route.view]);

  if (!notice) return null;
  const keys = DONATION_NOTICE_KEYS[notice];
  const copy = { title: siteText(settings, keys.title), body: siteText(settings, keys.body) };
  const isThanks = notice === 'thanks';
  return (
    <div
      role="status"
      className={`border-b px-4 py-3 text-sm ${
        isThanks
          ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-900/30 dark:border-rose-800/70 dark:text-rose-100'
          : 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800/60 dark:border-slate-700 dark:text-slate-200'
      }`}
    >
      <div className="max-w-5xl mx-auto flex items-start gap-3">
        <HandHeart className={`w-5 h-5 shrink-0 mt-0.5 ${isThanks ? 'text-rose-700 dark:text-rose-300' : 'text-slate-500 dark:text-slate-400'}`} strokeWidth={1.5} />
        <p className="flex-1">
          <span className="font-semibold">{copy.title}</span> {copy.body}
        </p>
        <button
          onClick={() => setNotice(null)}
          aria-label="Dismiss"
          className="shrink-0 p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function AppScreens() {
  const route = useRoute(); // { view, id } — see src/lib/router.js
  const { theme, toggleTheme } = useTheme();

  // A password-reset email link lands back on this app with a recovery
  // session already established by supabase-js; it fires this specific
  // event so we can show a "set new password" screen instead of the
  // normal board/landing view.
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        navigate('reset-password');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  // Which of the three to use, throughout:
  //   goBack       — the resident is done here; drop this screen off the stack
  //                  so Back doesn't walk back into it.
  //   replaceRoute — a sideways move (login <-> signup) or a one-time screen
  //                  arrived at from an email link, which there's no sense in
  //                  returning to.
  //   navigate     — a genuinely new screen they chose to open.
  if (route.view === 'welcome') {
    return <SignupFlow initialStep="success" onVerified={() => replaceRoute('board')} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'signup') {
    return (
      <SignupFlow
        onContinueAsGuest={() => goBack('board')}
        onVerified={() => goBack('board')}
        onSwitchToLogin={() => replaceRoute('login')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  if (route.view === 'login') {
    return (
      <LoginFlow
        onLoggedIn={() => goBack('board')}
        onBack={() => goBack('board')}
        onSwitchToSignup={() => replaceRoute('signup')}
        notice={LINK_ERROR_NOTICE}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  if (route.view === 'reset-password') {
    return <ResetPasswordFlow onDone={() => replaceRoute('board')} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'admin') {
    return <AdminDashboard onBack={() => goBack('board')} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'editor') {
    return <VisualEditor initialPageId={route.id || 'landing'} onBack={() => goBack('admin')} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'rules') {
    return <CustomPageView pageId="rules" theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'resources') {
    return <CustomPageView pageId="resources" theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'page') {
    return <CustomPageView pageId={route.id || 'rules'} theme={theme} onToggleTheme={toggleTheme} />;
  }

  if (route.view === 'messages') {
    return (
      <Messages
        startWithUserId={route.id}
        onBack={() => goBack('board')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  if (route.view === 'chats') {
    return <PrivateChatList onBack={() => goBack('board')} />;
  }

  if (route.view === 'chat') {
    return <PrivateChat chatId={route.id} onBack={() => goBack('chats')} />;
  }

  if (route.view === 'contacts') {
    return <Contacts onBack={() => goBack('board')} />;
  }

  if (route.view === 'emergency') {
    return <EmergencyContacts onBack={() => goBack('board')} />;
  }

  if (route.view === 'archives') {
    return <Archives onBack={() => goBack('members')} theme={theme} onToggleTheme={toggleTheme} />;
  }

  // landing / board / thread / create are MainBoard's own business; it reads
  // the route itself. Unknown paths fall through to here too.
  return (
    <MainBoard
      onRequestSignup={() => navigate('signup')}
      onRequestLogin={() => navigate('login')}
      onOpenAdmin={() => navigate('admin')}
      onOpenMessages={(userId) => navigate('messages', userId || null)}
      onOpenArchives={() => navigate('archives')}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}

// Shown at the bottom of every screen. Keeps the forum's independence visible
// to every visitor, whichever screen they are on. The donate button now lives
// in the header (MainBoard).
function SiteFooter() {
  return (
    <footer className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
      <p className="italic">Independent owners' forum. Not affiliated with or operated by the Meadowbrook 7 Board or ManageXchange.</p>
    </footer>
  );
}

// One admin entry point for the Visual Page Editor, on every screen. It opens
// the editor on whichever page or section the admin is looking at.
const NO_EDITOR_BUTTON = ['editor', 'login', 'signup', 'welcome', 'reset-password'];

function AdminEditorLink() {
  const route = useRoute();
  const { currentUser } = useCurrentUser();
  if (!currentUser?.is_admin || NO_EDITOR_BUTTON.includes(route.view)) return null;
  return (
    <button
      onClick={() => navigate('editor', editorIdForRoute(route))}
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-4 py-2.5 rounded-full font-bold text-xs shadow-xl hover:shadow-2xl hover:scale-105 transition-all cursor-pointer border border-blue-400/40"
      title="Edit this page: text, links, donation and layout"
    >
      <Sparkles className="w-4 h-4 text-amber-300" />
      Visual Page Editor
    </button>
  );
}

// Records one private visit-log row per screen opened (see api/log-visit.js).
// The server drops bots and keeps the IP; nothing here is shown to residents.
// The path is read from the address bar after the route changes, so it is the
// URL the visitor actually sees. Login/reset screens are skipped.
const UNLOGGED_PREFIXES = ['/login', '/reset-password', '/welcome'];

function VisitTracker() {
  const route = useRoute();
  const last = useRef(null);

  useEffect(() => {
    const path = window.location.pathname;
    if (path === last.current) return;
    if (UNLOGGED_PREFIXES.some((p) => path.startsWith(p))) return;
    last.current = path;
    // Only count a referrer from another site; in-app moves would be noise.
    let referrer = '';
    try {
      const ref = new URL(document.referrer);
      if (ref.origin !== window.location.origin) referrer = `${ref.origin}${ref.pathname}`;
    } catch { /* no referrer */ }
    fetch('/api/log-visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path, referrer }),
      keepalive: true,
    }).catch(() => { /* logging must never affect the page */ });
  }, [route.view, route.id]);

  return null;
}

function App() {
  return (
    <>
      <Analytics />
      <VisitTracker />
      <DonationReturnNotice />
      <AppScreens />
      <SiteFooter />
      <AdminEditorLink />
    </>
  );
}

export default App;
