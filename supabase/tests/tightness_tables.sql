-- Run against a local database with the meter migrations applied.
begin;

do $$
declare
  meter_table text;
  browser_role text;
begin
  foreach meter_table in array array[
    'public.dylan_tightness_samples', 'public.dylan_tightness_meta',
    'public.phil_tightness_samples', 'public.phil_tightness_meta'
  ] loop
    assert (select relrowsecurity from pg_class where oid = meter_table::regclass),
      meter_table || ' must have row level security enabled';

    foreach browser_role in array array['anon', 'authenticated'] loop
      assert not has_table_privilege(browser_role, meter_table, 'SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER'),
        browser_role || ' must have no table access to ' || meter_table;
    end loop;

    assert has_table_privilege('service_role', meter_table, 'UPDATE') = (meter_table like '%_meta'),
      'only meter metadata can be updated by the server';
    assert not has_table_privilege('service_role', meter_table, 'DELETE, TRUNCATE, REFERENCES, TRIGGER'),
      'the server must have no other table privileges';
  end loop;
end;
$$;

set local role service_role;

insert into public.dylan_tightness_samples (recorded_at, steam_id, persona_state, tightness)
  values (transaction_timestamp(), 'test-dylan', 0, 8);
insert into public.phil_tightness_samples (recorded_at, steam_id, persona_state, tightness)
  values (transaction_timestamp(), 'test-phil', 0, 8);

insert into public.dylan_tightness_meta (key, value)
  values ('last_page_seen_at', 'test-dylan')
  on conflict (key) do update set value = excluded.value returning *;
insert into public.phil_tightness_meta (key, value)
  values ('last_page_seen_at', 'test-phil')
  on conflict (key) do update set value = excluded.value returning *;

do $$
begin
  assert exists(select 1 from public.dylan_tightness_samples where recorded_at = transaction_timestamp() and steam_id = 'test-dylan');
  assert exists(select 1 from public.phil_tightness_samples where recorded_at = transaction_timestamp() and steam_id = 'test-phil');
  assert (select value from public.dylan_tightness_meta where key = 'last_page_seen_at') = 'test-dylan';
  assert (select value from public.phil_tightness_meta where key = 'last_page_seen_at') = 'test-phil';
end;
$$;

rollback;
