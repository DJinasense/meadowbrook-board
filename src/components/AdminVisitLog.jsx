import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Info } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

const RANGES = [
  { id: 1, label: 'Last 24 hours' },
  { id: 7, label: 'Last 7 days' },
  { id: 30, label: 'Last 30 days' },
  { id: 90, label: 'Last 90 days' },
];
const LIMIT = 1000;

// Short, readable summary of a user-agent string.
function describeAgent(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Other';
  const os = /iPhone|iPad/.test(ua) ? 'iOS' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
  return os ? `${browser} · ${os}` : browser;
}

export default function AdminVisitLog() {
  const [days, setDays] = useState(7);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [country, setCountry] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const since = new Date(Date.now() - days * 86400000).toISOString();
      const { data, error: err } = await supabase
        .from('visit_log')
        .select('id, visited_at, path, ip, country, region, city, user_agent, referrer')
        .gte('visited_at', since)
        .order('visited_at', { ascending: false })
        .limit(LIMIT);
      if (cancelled) return;
      if (err) setError(err.message);
      else setRows(data || []);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [days]);

  const countries = useMemo(() => [...new Set(rows.map((r) => r.country).filter(Boolean))].sort(), [rows]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (country && r.country !== country) return false;
      if (!q) return true;
      return [r.path, r.ip, r.city, r.region, r.referrer, r.user_agent].some((v) => (v || '').toLowerCase().includes(q));
    });
  }, [rows, country, query]);

  const uniqueIps = new Set(shown.map((r) => r.ip).filter(Boolean)).size;
  const inputCls = 'px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200';

  return (
    <div>
      <div className="flex items-start gap-2.5 mb-4 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-100">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <span className="font-semibold">Privacy note:</span> this log stores each visitor's IP address, approximate location,
          browser and the page they opened. Only admins can see it, and entries are deleted automatically after 90 days.
          Use it only to understand traffic or investigate abuse, and be open about it if a resident asks.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <select value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputCls} aria-label="Time range">
          {RANGES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
        </select>
        <select value={country} onChange={(e) => setCountry(e.target.value)} className={inputCls} aria-label="Country">
          <option value="">All countries</option>
          {countries.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by IP, city, page, browser…"
          className={`${inputCls} flex-1 min-w-[12rem]`}
        />
      </div>

      <p className="text-xs text-slate-400 dark:text-slate-500 mb-3">
        {loading ? 'Loading…' : `${shown.length} visits · ${uniqueIps} unique IPs`}
        {rows.length >= LIMIT && ' · showing the newest 1,000 only; narrow the time range to see older ones'}
      </p>

      {error && (
        <p className="text-sm text-rose-700 dark:text-rose-300 mb-3">
          Couldn't load the log ({error}). If this is the first time, run supabase_visit_log.sql in the Supabase SQL Editor.
        </p>
      )}

      {!loading && !error && shown.length === 0 ? (
        <p className="text-sm text-slate-400 dark:text-slate-500 py-6 text-center bg-white/70 dark:bg-slate-800/70 rounded-xl border border-slate-200 dark:border-slate-700">No visits match.</p>
      ) : (
        <div className="overflow-x-auto bg-white/95 dark:bg-slate-800/95 rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-xs text-left">
            <thead className="text-slate-400 dark:text-slate-500 border-b border-slate-200 dark:border-slate-700">
              <tr>
                {['When', 'Page', 'IP', 'Location', 'Browser', 'Came from'].map((h) => (
                  <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="text-slate-700 dark:text-slate-200">
              {shown.map((r) => (
                <tr key={r.id} className="border-b border-slate-100 dark:border-slate-700/60 last:border-0 align-top">
                  <td className="px-3 py-2 whitespace-nowrap">{new Date(r.visited_at).toLocaleString()}</td>
                  <td className="px-3 py-2 break-all">{r.path}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    {r.ip ? (
                      <a
                        href={`https://ipinfo.io/${encodeURIComponent(r.ip)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline"
                        title="Look up this IP on ipinfo.io"
                      >
                        {r.ip}<ExternalLink className="w-3 h-3" />
                      </a>
                    ) : '—'}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{[r.city, r.region, r.country].filter(Boolean).join(', ') || '—'}</td>
                  <td className="px-3 py-2 whitespace-nowrap" title={r.user_agent || ''}>{describeAgent(r.user_agent || '')}</td>
                  <td className="px-3 py-2 break-all">{r.referrer || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
