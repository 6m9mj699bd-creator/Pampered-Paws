-- The Pampered Paw: Supabase schema
-- Run in the Supabase SQL editor of a new project. Mirrors src/lib/types.ts.
-- Row Level Security: customers only ever see their own data; staff see
-- operational data; only the owner manages staff, prices and payments setup.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------
create type user_role as enum ('owner', 'staff', 'customer');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role user_role not null default 'customer',
  name text not null,
  email text not null,
  phone text not null default '',
  title text,
  address text,
  emergency_contact text,
  vet text,
  created_at timestamptz not null default now()
);

-- New sign-ups become customers. Staff and the owner are promoted by the owner.
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, email, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', ''), new.email, coalesce(new.raw_user_meta_data->>'phone', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create function my_role() returns user_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;
create function is_team() returns boolean
language sql stable as $$ select my_role() in ('owner', 'staff') $$;

-- ---------------------------------------------------------------------------
-- Pets
-- ---------------------------------------------------------------------------
create table pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles on delete cascade,
  name text not null,
  species text not null check (species in ('dog', 'cat')),
  breed text not null default '',
  age text not null default '',
  weight numeric,
  sex text not null default '' check (sex in ('male', 'female', '')),
  fixed boolean not null default true,
  coat text not null default 'short' check (coat in ('short', 'long')),
  feeding text not null default '',
  medications text not null default '',
  notes text not null default '',
  rabies_expires date,
  distemper_expires date,
  bordetella_expires date,
  photo_path text,           -- Supabase Storage: pet-photos/<owner>/<pet>.jpg
  vaccine_record_path text,  -- Supabase Storage: vaccine-records/<owner>/<pet>.pdf
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Bookings & payments
-- ---------------------------------------------------------------------------
create type booking_status as enum ('requested', 'approved', 'declined', 'checked-in', 'checked-out', 'cancelled');

create table bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  customer_id uuid not null references profiles on delete cascade,
  service text not null check (service in ('boarding', 'cat', 'daycare')),
  suite text,
  share boolean not null default true,
  daycare_type text not null default 'full' check (daycare_type in ('full', 'half')),
  start_date date not null,
  end_date date not null,
  spa jsonb not null default '{}',        -- { "<pet id>": { "bath": true, ... } }
  in_heat uuid[] not null default '{}',
  shuttle jsonb not null default '{"type":"none","distance":"10"}',
  house_food boolean not null default false,
  notes text not null default '',
  staff_notes text not null default '',
  status booking_status not null default 'requested',
  total numeric(10,2) not null default 0,
  decided_by uuid references profiles,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create table booking_pets (
  booking_id uuid references bookings on delete cascade,
  pet_id uuid references pets on delete cascade,
  primary key (booking_id, pet_id)
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  method text not null check (method in ('online', 'in-person')),
  note text not null default '',
  square_payment_id text,   -- set by the Square webhook / kiosk sync
  recorded_by uuid references profiles,
  at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Daily operations
-- ---------------------------------------------------------------------------
create table care_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings on delete cascade,
  pet_id uuid not null references pets on delete cascade,
  date date not null default current_date,
  kind text not null check (kind in ('breakfast', 'dinner', 'meds', 'potty', 'play')),
  at timestamptz not null default now(),
  by uuid references profiles,
  unique (booking_id, pet_id, date, kind)
);

create table pet_updates (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings on delete cascade,
  pet_id uuid not null references pets on delete cascade,
  mood text not null check (mood in ('great', 'good', 'settling')),
  text text not null,
  photo_path text,
  by uuid references profiles,
  at timestamptz not null default now()
);

create table staff_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date not null default current_date,
  assignee_id uuid references profiles on delete set null,
  done boolean not null default false,
  done_by uuid references profiles,
  done_at timestamptz,
  created_by uuid references profiles
);

create table daily_task_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  position int not null default 0
);

-- Prices, suites, high season: one JSON document (see BusinessSettings in src/lib/business.ts).
create table business_settings (
  id int primary key default 1 check (id = 1),
  settings jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
alter table pets enable row level security;
alter table bookings enable row level security;
alter table booking_pets enable row level security;
alter table payments enable row level security;
alter table care_logs enable row level security;
alter table pet_updates enable row level security;
alter table staff_tasks enable row level security;
alter table daily_task_templates enable row level security;
alter table business_settings enable row level security;

-- Profiles: everyone sees themselves; the team sees everyone; only the owner changes roles.
create policy "read own or team" on profiles for select using (id = auth.uid() or is_team());
create policy "update self" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy "owner manages" on profiles for all using (my_role() = 'owner');

-- Pets: owners of the pet, plus the team.
create policy "pet owner" on pets for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "team reads pets" on pets for select using (is_team());
create policy "team updates pets" on pets for update using (is_team());

-- Bookings: customers create requests and read their own; the team runs them.
create policy "customer reads own" on bookings for select using (customer_id = auth.uid());
create policy "customer requests" on bookings for insert
  with check (customer_id = auth.uid() and status = 'requested');
create policy "customer cancels" on bookings for update using (customer_id = auth.uid() and status in ('requested', 'approved'))
  with check (status = 'cancelled');
create policy "team manages bookings" on bookings for all using (is_team());

create policy "booking pets read" on booking_pets for select
  using (is_team() or exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid()));
create policy "booking pets insert" on booking_pets for insert
  with check (is_team() or exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid() and b.status = 'requested'));

-- Payments: customers read their own; online payments are inserted by the Square
-- webhook (service role, bypasses RLS); the team records in-person payments.
create policy "customer reads payments" on payments for select
  using (exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid()));
create policy "team payments" on payments for all using (is_team());

-- Care and updates: team writes; customers read updates about their own pets.
create policy "team care" on care_logs for all using (is_team());
create policy "team updates" on pet_updates for all using (is_team());
create policy "customer reads updates" on pet_updates for select
  using (exists (select 1 from bookings b where b.id = booking_id and b.customer_id = auth.uid()));

-- Tasks: team reads and ticks off; the owner creates and assigns.
create policy "team reads tasks" on staff_tasks for select using (is_team());
create policy "team ticks tasks" on staff_tasks for update using (is_team());
create policy "owner manages tasks" on staff_tasks for all using (my_role() = 'owner');
create policy "team reads templates" on daily_task_templates for select using (is_team());
create policy "owner templates" on daily_task_templates for all using (my_role() = 'owner');

-- Settings: public prices, owner-only edits.
create policy "anyone reads settings" on business_settings for select using (true);
create policy "owner edits settings" on business_settings for all using (my_role() = 'owner');

-- Live updates for the staff and customer apps.
alter publication supabase_realtime add table bookings, care_logs, pet_updates, staff_tasks;
