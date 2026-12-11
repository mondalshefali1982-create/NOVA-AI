-- ============================================================================
-- NOVA AI — 14-Feature Expansion Supabase PostgreSQL Migration
-- Run this idempotent script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/zoatfgioaygwpoebuubt/sql
-- ============================================================================

-- 1. Custom AI Personas (Gems)
create table if not exists public.personas (
  id text primary key,
  user_id text not null,
  name text not null,
  icon text default '✨',
  system_prompt text not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);
create index if not exists idx_personas_user_id on public.personas(user_id);
alter table public.personas enable row level security;
drop policy if exists "Users manage own personas" on public.personas;
create policy "Users manage own personas"
  on public.personas for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- 2. Smart Notes Workspace
create table if not exists public.notes (
  id text primary key,
  user_id text not null,
  title text default 'Untitled Note',
  content text default '',
  tags jsonb default '[]'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);
create index if not exists idx_notes_user_id on public.notes(user_id);
alter table public.notes enable row level security;
drop policy if exists "Users manage own notes" on public.notes;
create policy "Users manage own notes"
  on public.notes for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- 3. Workspace Knowledge Vault (RAG Lite Documents)
create table if not exists public.knowledge_docs (
  id text primary key,
  user_id text not null,
  title text not null,
  content text not null,
  chunks jsonb default '[]'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);
create index if not exists idx_knowledge_docs_user_id on public.knowledge_docs(user_id);
alter table public.knowledge_docs enable row level security;
drop policy if exists "Users manage own knowledge docs" on public.knowledge_docs;
create policy "Users manage own knowledge docs"
  on public.knowledge_docs for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- 4. Shareable Read-Only Chats & Published Website Previews
create table if not exists public.shared_links (
  id text primary key,
  user_id text not null,
  resource_type text not null, -- 'chat' or 'website'
  title text default 'Shared NOVA Asset',
  payload jsonb not null,
  created_at timestamp with time zone default now()
);
create index if not exists idx_shared_links_user_id on public.shared_links(user_id);
alter table public.shared_links enable row level security;
drop policy if exists "Public can view shared links" on public.shared_links;
create policy "Public can view shared links"
  on public.shared_links for select
  using (true);
drop policy if exists "Users manage own shared links" on public.shared_links;
create policy "Users manage own shared links"
  on public.shared_links for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);

-- 5. User Settings & Encrypted BYOK API Keys
create table if not exists public.user_settings (
  user_id text primary key,
  encrypted_gemini_key text default '',
  gemini_mask text default '',
  encrypted_openrouter_key text default '',
  openrouter_mask text default '',
  theme text default 'aurora',
  updated_at timestamp with time zone default now()
);
alter table public.user_settings enable row level security;
drop policy if exists "Users manage own settings" on public.user_settings;
create policy "Users manage own settings"
  on public.user_settings for all
  using (auth.uid()::text = user_id)
  with check (auth.uid()::text = user_id);
