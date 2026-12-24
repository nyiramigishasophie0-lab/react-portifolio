
-- =====================================================
-- SOPHIE PORTFOLIO
-- SUPABASE DATABASE MIGRATION
-- =====================================================

create extension if not exists pgcrypto;

-- =====================================================
-- 1. PROJECTS TABLE
-- =====================================================

create table if not exists public.projects (
  id text primary key,
  title text not null
    check (char_length(trim(title)) between 1 and 140),
  category text not null default 'Web application',
  description text not null default '',
  technologies text[] not null default '{}',
  image text not null default '',
  github text not null default '',
  live text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================
-- 2. BLOGS TABLE
-- =====================================================

create table if not exists public.blogs (
  id text primary key,
  title text not null
    check (char_length(trim(title)) between 1 and 140),
  category text not null default '',
  date text not null default '',
  excerpt text not null default '',
  image text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =====================================================
-- 3. CONTACT MESSAGES TABLE
-- =====================================================

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),

  name text not null
    check (char_length(trim(name)) between 1 and 100),

  email text not null
    check (
      char_length(trim(email)) between 3 and 254
      and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    ),

  phone text not null default ''
    check (char_length(trim(phone)) <= 40),

  subject text not null
    check (char_length(trim(subject)) between 1 and 160),

  message text not null
    check (char_length(trim(message)) between 1 and 5000),

  created_at timestamptz not null default now()
);

-- =====================================================
-- 4. AUTOMATIC UPDATED_AT FUNCTION
-- =====================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_updated_at
on public.projects;

create trigger projects_updated_at
before update on public.projects
for each row
execute function public.set_updated_at();

drop trigger if exists blogs_updated_at
on public.blogs;

create trigger blogs_updated_at
before update on public.blogs
for each row
execute function public.set_updated_at();

-- =====================================================
-- 5. INITIAL PROJECT DATA
-- =====================================================

insert into public.projects
(id, title, category, description, technologies, image, github, live)
values

(
  'marquee-tv-shows',
  'Marquee TV Shows Catalog',
  'Web application',
  'A browsable home for discovering TV shows, with a focus on an inviting, easy-to-use catalog experience.',
  array['React','JavaScript','CSS'],
  'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85',
  'https://github.com/nyiramigishasophie0-lab',
  'https://reactprojects2.netlify.app/'
),

(
  'bookhub',
  'BookHub',
  'Web application',
  'A reading-inspired project for exploring books and bringing a little more discovery to the web.',
  array['React','JavaScript','CSS'],
  'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1000&q=85',
  'https://github.com/nyiramigishasophie0-lab',
  'https://sophieproject.netlify.app/'
),

(
  'react-practice',
  'React Projects',
  'Learning in public',
  'A growing collection of hands-on React experiments, component ideas, and small interactive builds.',
  array['React','JavaScript','HTML','CSS'],
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1000&q=85',
  'https://github.com/nyiramigishasophie0-lab',
  'https://reactprojects12.netlify.app/'
)

on conflict (id) do nothing;

-- =====================================================
-- 6. INITIAL BLOG DATA
-- =====================================================

insert into public.blogs
(id, title, category, date, excerpt, image)
values

(
  'journey-into-software',
  'My Journey into Software Development',
  'My journey',
  'Learning out loud',
  'Every new concept, challenge, and small win has helped me see just how much is possible with code.',
  'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=85'
),

(
  'passion-for-web',
  'My Passion for Web Development',
  'Inspiration',
  'Why I build',
  'I love the mix of creativity and problem-solving that goes into making a thoughtful experience for the web.',
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85'
),

(
  'learning-react-projects',
  'Learning React Through Projects',
  'React',
  'Learning by doing',
  'Building small projects helps turn new ideas into practical skills and gives each lesson a purpose.',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=85'
),

(
  'exploring-ai',
  'Exploring Artificial Intelligence',
  'Technology',
  'Curious about what’s next',
  'I’m curious about how AI can support people and create new possibilities for digital experiences.',
  'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=85'
),

(
  'supabase-modern-web',
  'Supabase and Modern Web Development',
  'Tools',
  'Exploring the stack',
  'Learning about managed services is helping me understand how modern applications connect to their data.',
  'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=85'
)

on conflict (id) do nothing;

-- =====================================================
-- 7. ENABLE ROW LEVEL SECURITY
-- =====================================================

alter table public.projects enable row level security;
alter table public.blogs enable row level security;
alter table public.contact_messages enable row level security;

-- =====================================================
-- 8. REMOVE OLD POLICIES
-- =====================================================

drop policy if exists "Published projects are public"
on public.projects;

drop policy if exists "Admins manage projects"
on public.projects;

drop policy if exists "Published blogs are public"
on public.blogs;

drop policy if exists "Admins manage blogs"
on public.blogs;

drop policy if exists "Visitors can submit contact messages"
on public.contact_messages;

drop policy if exists "Admins read contact messages"
on public.contact_messages;

-- =====================================================
-- 9. PROJECT POLICIES
-- =====================================================

create policy "Public can view projects"
on public.projects
for select
to anon, authenticated
using (true);

create policy "Admins manage projects"
on public.projects
for all
to authenticated
using (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- =====================================================
-- 10. BLOG POLICIES
-- =====================================================

create policy "Public can view blogs"
on public.blogs
for select
to anon, authenticated
using (true);

create policy "Admins manage blogs"
on public.blogs
for all
to authenticated
using (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- =====================================================
-- 11. CONTACT MESSAGE POLICIES
-- =====================================================

create policy "Visitors can submit messages"
on public.contact_messages
for insert
to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 100
  and char_length(trim(email)) between 3 and 254
  and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  and char_length(trim(subject)) between 1 and 160
  and char_length(trim(message)) between 1 and 5000
);

create policy "Admins can read messages"
on public.contact_messages
for select
to authenticated
using (
  (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

-- =====================================================
-- 12. DATABASE PERMISSIONS
-- =====================================================

revoke all on public.projects
from anon, authenticated;

revoke all on public.blogs
from anon, authenticated;

revoke all on public.contact_messages
from anon, authenticated;

grant usage on schema public
to anon, authenticated;

-- Public read access
grant select on public.projects, public.blogs
to anon, authenticated;

-- Authenticated users can attempt CRUD.
-- RLS restricts management to admins.
grant insert, update, delete
on public.projects, public.blogs
to authenticated;

-- Visitors can only submit contact messages.
grant insert (name, email, phone, subject, message)
on public.contact_messages
to anon, authenticated;

-- Admin read access is additionally protected by RLS.
grant select on public.contact_messages
to authenticated;

-- =====================================================
-- END OF MIGRATION
-- =====================================================
