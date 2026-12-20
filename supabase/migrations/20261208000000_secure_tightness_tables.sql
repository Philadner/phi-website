begin;

alter table public.dylan_tightness_samples enable row level security;
alter table public.dylan_tightness_meta enable row level security;
alter table public.phil_tightness_samples enable row level security;
alter table public.phil_tightness_meta enable row level security;

-- The browser uses the site's API. Only its server-side role needs table access.
revoke all on table
  public.dylan_tightness_samples, public.dylan_tightness_meta,
  public.phil_tightness_samples, public.phil_tightness_meta
  from public, anon, authenticated, service_role;

grant select, insert on table
  public.dylan_tightness_samples, public.phil_tightness_samples to service_role;
grant select, insert, update on table
  public.dylan_tightness_meta, public.phil_tightness_meta to service_role;

commit;
