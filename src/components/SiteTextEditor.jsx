import React, { useEffect, useState } from 'react';
import { Check, ExternalLink, RotateCcw } from 'lucide-react';
import { useSiteSettings, DEFAULT_SITE_SETTINGS } from '../lib/siteSettings';
import {
  TEXT_SECTIONS,
  SITE_TEXT_DEFAULTS,
  SITE_TEXT_FIELD_META,
  navOn,
} from '../lib/siteText';

// Form editor for the pages and banners that are not Puck layouts (the boards,
// Archives, donation return banners, and header/donate settings). Saves go to
// site_settings through the admin-only save RPC.
const NAV_FLAGS = [
  { key: 'showRules', label: 'Show the "Rules" link in the header' },
  { key: 'showContacts', label: 'Show the "Contacts" link in the header' },
  { key: 'showPrivateChat', label: 'Show the "Private Chat" link in the header (members only)' },
];

const inputClass =
  'w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500';

export default function SiteTextEditor({ sectionId }) {
  const { settings, loading, saveSetting } = useSiteSettings();
  const section = TEXT_SECTIONS[sectionId];
  const isChrome = sectionId === 'settings:chrome';

  const [draft, setDraft] = useState({});
  const [nav, setNav] = useState({});
  const [donation, setDonation] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  // Load the saved values into the form when the section changes or settings load.
  useEffect(() => {
    if (!section) return;
    const d = {};
    section.fields.forEach((k) => { d[k] = settings?.siteText?.[k] ?? ''; });
    setDraft(d);
    setNav({
      showRules: navOn(settings, 'showRules'),
      showContacts: navOn(settings, 'showContacts'),
      showPrivateChat: navOn(settings, 'showPrivateChat'),
    });
    setDonation({
      enabled: settings?.donation?.enabled !== false,
      url: settings?.donation?.url || DEFAULT_SITE_SETTINGS.donation.url,
    });
    setMessage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId, loading]);

  if (!section) {
    return <div className="p-6 text-sm text-slate-500">Unknown section.</div>;
  }

  async function handleSave() {
    setMessage(null);
    const url = (donation.url || '').trim();
    if (isChrome && url && !/^https:\/\//i.test(url)) {
      setMessage({ type: 'err', text: 'The donation link must start with https://' });
      return;
    }
    setSaving(true);
    try {
      const textMap = { ...(settings?.siteText || {}) };
      Object.entries(draft).forEach(([k, v]) => {
        const t = (v || '').trim();
        if (!t || t === SITE_TEXT_DEFAULTS[k]) delete textMap[k];
        else textMap[k] = t;
      });
      await saveSetting('siteText', textMap);
      if (isChrome) {
        await saveSetting('nav', { ...(settings?.nav || {}), ...nav });
        await saveSetting('donation', {
          ...(settings?.donation || {}),
          enabled: donation.enabled,
          url: url || DEFAULT_SITE_SETTINGS.donation.url,
        });
      }
      setMessage({ type: 'ok', text: 'Saved. The change is live on the site.' });
    } catch (err) {
      console.error('Site text save failed:', err);
      setMessage({ type: 'err', text: err.message || 'Could not save. Try again.' });
    } finally {
      setSaving(false);
    }
  }

  function resetField(key) {
    setDraft((prev) => ({ ...prev, [key]: '' }));
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-100 dark:bg-slate-950">
      <div className="max-w-2xl mx-auto p-5 sm:p-8">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">{section.label}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Shows on: {section.path}
              {section.path.startsWith('/') && (
                <a href={section.path} target="_blank" rel="noreferrer" className="ml-2 inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline">
                  Open page <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </p>
          </div>
        </div>

        <div className="space-y-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          {isChrome && (
            <>
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Header links</legend>
                {NAV_FLAGS.map((f) => (
                  <label key={f.key} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={!!nav[f.key]}
                      onChange={(e) => setNav((p) => ({ ...p, [f.key]: e.target.checked }))}
                      className="w-4 h-4 accent-blue-600"
                    />
                    {f.label}
                  </label>
                ))}
              </fieldset>

              <fieldset className="space-y-3">
                <legend className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Donate button</legend>
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={!!donation.enabled}
                    onChange={(e) => setDonation((p) => ({ ...p, enabled: e.target.checked }))}
                    className="w-4 h-4 accent-blue-600"
                  />
                  Show the donate button in the header
                </label>
                <div>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Donation link (PayPal)</label>
                  <input
                    type="url"
                    value={donation.url || ''}
                    onChange={(e) => setDonation((p) => ({ ...p, url: e.target.value }))}
                    className={`${inputClass} mt-1 font-mono text-xs`}
                  />
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    The "Return to mbb7.us" pages are set in the PayPal button settings, not in this app. They should be
                    https://mbb7.us/thanks and https://mbb7.us/donate-cancelled.
                  </p>
                </div>
              </fieldset>
            </>
          )}

          {section.fields.map((key) => {
            const meta = SITE_TEXT_FIELD_META[key] || { label: key };
            const Input = meta.multiline ? 'textarea' : 'input';
            return (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">{meta.label}</label>
                  {draft[key] && draft[key] !== SITE_TEXT_DEFAULTS[key] && (
                    <button
                      type="button"
                      onClick={() => resetField(key)}
                      className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Use default
                    </button>
                  )}
                </div>
                <Input
                  value={draft[key] ?? ''}
                  placeholder={SITE_TEXT_DEFAULTS[key]}
                  onChange={(e) => setDraft((p) => ({ ...p, [key]: e.target.value }))}
                  rows={meta.multiline ? 3 : undefined}
                  className={`${inputClass} ${meta.multiline ? 'resize-y' : ''}`}
                />
              </div>
            );
          })}

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Leave a box empty to use the built-in wording.
            </p>
            <div className="flex items-center gap-3">
              {message && (
                <span className={`text-xs font-medium flex items-center gap-1 ${message.type === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                  {message.type === 'ok' && <Check className="w-3.5 h-3.5" />}
                  {message.text}
                </span>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || loading}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save & publish'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
