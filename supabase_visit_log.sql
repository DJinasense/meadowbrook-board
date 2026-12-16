-- Private visit log: one row per page view, readable only by admins.
-- Written by the Vercel function api/log-visit.js with the service-role key
-- (service role bypasses RLS, so there is deliberately NO insert policy).
-- Run once in the Supabase SQL Editor.

BEGIN;

CREATE TABLE IF NOT EXISTS public.visit_log (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  visited_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  path        TEXT NOT NULL,
  ip          TEXT,
  country     TEXT,
  region      TEXT,
  city        TEXT,
  user_agent  TEXT,
  referrer    TEXT
);

CREATE INDEX IF NOT EXISTS visit_log_visited_at_idx ON public.visit_log (visited_at DESC);
CREATE INDEX IF NOT EXISTS visit_log_ip_idx ON public.visit_log (ip);

ALTER TABLE public.visit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.visit_log FROM anon, authenticated;
GRANT SELECT ON public.visit_log TO authenticated;

DROP POLICY IF EXISTS "Admins read visit log" ON public.visit_log;
CREATE POLICY "Admins read visit log" ON public.visit_log
  FOR SELECT TO authenticated USING (public.is_admin(auth.uid()));

-- Retention: delete anything older than 90 days.
CREATE OR REPLACE FUNCTION public.purge_old_visits()
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.visit_log WHERE visited_at < now() - interval '90 days';
$$;
REVOKE EXECUTE ON FUNCTION public.purge_old_visits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_old_visits() TO service_role;

-- Daily purge with pg_cron when the extension is available; the logging
-- function also purges now and then, so this is a belt-and-braces extra.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'purge-visit-log';
  PERFORM cron.schedule('purge-visit-log', '17 3 * * *', 'SELECT public.purge_old_visits()');
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron not available (%); relying on api/log-visit.js purge', SQLERRM;
END $$;

COMMIT;

-- VERIFY (run after): as a non-admin this returns 0 rows; as admin it lists visits.
-- SELECT count(*) FROM public.visit_log;
