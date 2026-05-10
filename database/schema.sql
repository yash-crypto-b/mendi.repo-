create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  github_id text unique not null,
  github_login text not null,
  avatar_url text,
  openai_key_ciphertext text,
  token_usage bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.mendi_runs (
  id uuid primary key default gen_random_uuid(),
  github_id text not null references public.users(github_id) on delete cascade,
  repo_full_name text not null,
  branch_name text,
  instruction text not null,
  summary text,
  token_usage bigint not null default 0,
  created_at timestamptz not null default now()
);
