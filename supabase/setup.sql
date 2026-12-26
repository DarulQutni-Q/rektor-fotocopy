-- Setup database Rektor Fotocopy di Supabase.
-- Jalanin sekali di SQL Editor dashboard Supabase. Aman dijalanin ulang.
--
-- Seluruh data aplikasi disimpan sebagai satu baris JSON (id = 1)
-- biar webnya tetap sederhana tapi datanya nyambung antar perangkat.

create table if not exists public.rektor_state (
  id int primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.rektor_state enable row level security;

-- Ini buat demo tugas, jadi anon boleh baca dan tulis baris datanya.
-- Kalau nanti dipakai beneran, policy ini yang pertama harus diketatin.
drop policy if exists "demo baca" on public.rektor_state;
create policy "demo baca"
  on public.rektor_state
  for select
  to anon
  using (true);

drop policy if exists "demo tambah" on public.rektor_state;
create policy "demo tambah"
  on public.rektor_state
  for insert
  to anon
  with check (true);

drop policy if exists "demo ubah" on public.rektor_state;
create policy "demo ubah"
  on public.rektor_state
  for update
  to anon
  using (true)
  with check (true);

-- Biar perubahan dari perangkat lain langsung kelihatan tanpa refresh.
do $$
begin
  alter publication supabase_realtime add table public.rektor_state;
exception
  when duplicate_object then null;
end $$;
