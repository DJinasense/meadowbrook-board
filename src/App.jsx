import { useEffect } from 'react';
import { Heart } from 'lucide-react';
import { useSiteSettings } from './lib/siteSettings';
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
// to every visitor, whichever screen they are on.
// PayPal donate page (set up in the owner's PayPal account). The label and on/off
// switch come from Admin -> Site Settings when they are saved there.
const DONATE_URL = 'https://www.paypal.com/donate/?hosted_button_id=62QBNJL452VKE';

function SiteFooter() {
  const { settings } = useSiteSettings();
  const donation = settings?.donation;
  const showDonate = donation?.enabled !== false;
  return (
    <footer className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-3">
      {showDonate && (
        <a
          href={donation?.url || DONATE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-900/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 rounded-full px-2.5 py-1"
        >
          <Heart className="w-3 h-3" /> {donation?.label || 'Self hosted, chip in :)'}
        </a>
      )}
      <p className="italic">Independent owners' forum. Not affiliated with or operated by the Meadowbrook 7 Board or ManageXchange.</p>
    </footer>
  );
}

function App() {
  return (
    <>
      <AppScreens />
      <SiteFooter />
    </>
  );
}

export default App;
