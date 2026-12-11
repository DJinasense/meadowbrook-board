// Editable site text, navigation toggles and donation settings.
//
// Stored in the existing site_settings table (no new SQL):
//   'siteText' -> { "<key>": "<text>" }   only keys the admin changed are saved
//   'nav'      -> { showRules, showContacts, showPrivateChat }
//   'donation' -> { enabled, url, label }  (already existed)
// Defaults live here, so every page renders correctly when the table is empty.

export const SITE_TEXT_DEFAULTS = {
  'nav.rules': 'Rules',
  'nav.contacts': 'Contacts',
  'nav.privateChat': 'Private Chat',
  'donate.chipLabel': 'Chip in',
  'general.title': 'General Board',
  'general.intro': 'Open to everyone. Browse and post, no account needed.',
  'members.title': 'Members Board',
  'members.intro': "Building 7 residents only. Post under your name or anonymously. You don't have to share your name or unit.",
  'archives.title': 'Archives',
  'archives.subtitle': 'Board minutes, budgets, and other standing documents',
  'archives.gateTitle': 'Archives are for members',
  'donate.thanksTitle': 'Thank you for chipping in!',
  'donate.thanksBody': 'Your contribution directly covers hosting and upkeep for our community site.',
  'donate.cancelledTitle': 'No worries — donation cancelled.',
  'donate.cancelledBody': "Jump back into the conversation whenever you're ready!",
};

// Labels and whether a field needs a textarea.
export const SITE_TEXT_FIELD_META = {
  'nav.rules': { label: 'Header link: Rules' },
  'nav.contacts': { label: 'Header link: Contacts' },
  'nav.privateChat': { label: 'Header link: Private Chat' },
  'donate.chipLabel': { label: 'Donate button label' },
  'general.title': { label: 'Heading' },
  'general.intro': { label: 'Intro line', multiline: true },
  'members.title': { label: 'Heading' },
  'members.intro': { label: 'Intro line', multiline: true },
  'archives.title': { label: 'Page heading' },
  'archives.subtitle': { label: 'Subtitle', multiline: true },
  'archives.gateTitle': { label: 'Heading shown to guests' },
  'donate.thanksTitle': { label: 'Title' },
  'donate.thanksBody': { label: 'Message', multiline: true },
  'donate.cancelledTitle': { label: 'Title' },
  'donate.cancelledBody': { label: 'Message', multiline: true },
};

// Editor sections that are not Puck pages. The ids start with "settings:".
export const TEXT_SECTIONS = {
  'settings:members': {
    label: 'Members Board text', path: '/members',
    fields: ['members.title', 'members.intro'],
  },
  'settings:general': {
    label: 'General Board text', path: '/board',
    fields: ['general.title', 'general.intro'],
  },
  'settings:archives': {
    label: 'Archives text', path: '/archives',
    fields: ['archives.title', 'archives.subtitle', 'archives.gateTitle'],
  },
  'settings:thanks': {
    label: 'Donation thank-you banner', path: '/thanks',
    fields: ['donate.thanksTitle', 'donate.thanksBody'],
  },
  'settings:donate-cancelled': {
    label: 'Donation cancelled banner', path: '/donate-cancelled',
    fields: ['donate.cancelledTitle', 'donate.cancelledBody'],
  },
  'settings:chrome': {
    label: 'Header, links & donate button', path: 'every page',
    fields: ['nav.rules', 'nav.contacts', 'nav.privateChat', 'donate.chipLabel'],
  },
};

export function siteText(settings, key) {
  const v = settings?.siteText?.[key];
  return typeof v === 'string' && v.trim() !== '' ? v : SITE_TEXT_DEFAULTS[key];
}

// Header links default to shown. Only an explicit false hides one.
export function navOn(settings, key) {
  return settings?.nav?.[key] !== false;
}

// Which editor page to open for the screen the admin is looking at.
export function editorIdForRoute(route) {
  switch (route?.view) {
    case 'landing': return 'landing';
    case 'rules': return 'rules';
    case 'resources': return 'resources';
    case 'page': return route.id || 'rules';
    case 'members': return 'settings:members';
    case 'board': return 'settings:general';
    case 'archives': return 'settings:archives';
    case 'thanks': return 'settings:thanks';
    case 'donate-cancelled': return 'settings:donate-cancelled';
    default: return 'settings:chrome';
  }
}
