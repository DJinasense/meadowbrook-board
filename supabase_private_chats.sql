-- Private chats: invite-only group chats between members.
-- Run once in the Supabase SQL Editor. Only new tables are created; nothing
-- existing changes. Verify with the queries at the bottom afterwards.
--
-- Rules:
--   - Only signed-in, unmuted members can create a chat or send a message.
--   - Only the people in a chat can read its name, its members and its messages.
--   - A chat's creator can add people; a member can add people too.
--   - Admins cannot read private chats (same as direct messages).

BEGIN;

CREATE TABLE IF NOT EXISTS private_chats (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT CHECK (name IS NULL OR char_length(name) <= 80),
  created_by  UUID REFERENCES users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private_chat_members (
  chat_id   UUID NOT NULL REFERENCES private_chats(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  added_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (chat_id, user_id)
);

CREATE TABLE IF NOT EXISTS private_chat_messages (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id     UUID NOT NULL REFERENCES private_chats(id) ON DELETE CASCADE,
  sender_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  content     TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS private_chat_members_user_idx ON private_chat_members(user_id);
CREATE INDEX IF NOT EXISTS private_chat_messages_chat_idx ON private_chat_messages(chat_id, created_at);

-- Membership check that does not recurse into the policies below.
CREATE OR REPLACE FUNCTION public.is_chat_member(p_chat UUID, p_uid UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM private_chat_members WHERE chat_id = p_chat AND user_id = p_uid);
$$;

ALTER TABLE private_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_chat_messages ENABLE ROW LEVEL SECURITY;

-- Chats -----------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat members read chat" ON private_chats;
CREATE POLICY "Chat members read chat" ON private_chats FOR SELECT TO authenticated
  USING (created_by = (SELECT auth.uid()) OR public.is_chat_member(id, (SELECT auth.uid())));

DROP POLICY IF EXISTS "Members start a chat" ON private_chats;
CREATE POLICY "Members start a chat" ON private_chats FOR INSERT TO authenticated
  WITH CHECK (created_by = (SELECT auth.uid()) AND NOT public.is_muted((SELECT auth.uid())));

-- Members ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat members read members" ON private_chat_members;
CREATE POLICY "Chat members read members" ON private_chat_members FOR SELECT TO authenticated
  USING (public.is_chat_member(chat_id, (SELECT auth.uid()))
         OR EXISTS (SELECT 1 FROM private_chats c WHERE c.id = chat_id AND c.created_by = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Creator or member adds people" ON private_chat_members;
CREATE POLICY "Creator or member adds people" ON private_chat_members FOR INSERT TO authenticated
  WITH CHECK (
    NOT public.is_muted((SELECT auth.uid()))
    AND (
      EXISTS (SELECT 1 FROM private_chats c WHERE c.id = chat_id AND c.created_by = (SELECT auth.uid()))
      OR public.is_chat_member(chat_id, (SELECT auth.uid()))
    )
  );

-- Messages --------------------------------------------------------------------
DROP POLICY IF EXISTS "Chat members read messages" ON private_chat_messages;
CREATE POLICY "Chat members read messages" ON private_chat_messages FOR SELECT TO authenticated
  USING (public.is_chat_member(chat_id, (SELECT auth.uid())));

DROP POLICY IF EXISTS "Chat members send messages" ON private_chat_messages;
CREATE POLICY "Chat members send messages" ON private_chat_messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_id = (SELECT auth.uid())
    AND NOT public.is_muted((SELECT auth.uid()))
    AND public.is_chat_member(chat_id, (SELECT auth.uid()))
  );

-- Column-level grants: only the fields the app sends can be written.
REVOKE ALL ON private_chats, private_chat_members, private_chat_messages FROM anon, authenticated;
GRANT SELECT ON private_chats, private_chat_members, private_chat_messages TO authenticated;
GRANT INSERT (name) ON private_chats TO authenticated;
GRANT INSERT (chat_id, user_id) ON private_chat_members TO authenticated;
GRANT INSERT (chat_id, sender_id, content) ON private_chat_messages TO authenticated;

COMMIT;

-- VERIFY (run after the migration):
--   SELECT count(*) FROM private_chats;                         -- 0 on a fresh run
--   SELECT policyname, cmd FROM pg_policies
--    WHERE tablename LIKE 'private_chat%' ORDER BY tablename;   -- 6 policies
