-- 자정 작업이 통째로 끊긴 것도 알린다(#64)
-- 1. exception when others 는 시간 초과(query_canceled)를 잡지 않는다. 그때는 그날 남긴 실패 기록까지 모두 되돌려져 아무도 몰랐다.
--    아침에 도는 kick_dispatch 가 pg_cron 의 실행 기록을 보고 대신 남긴다
-- 2. 새 표에 기본 권한을 주지 않는 설정이어도 발송 함수가 실패 기록을 읽고 표시할 수 있게 권한을 적는다

grant select, update on public.job_failures to service_role;

create function public.note_midnight_crash() returns integer
language sql security definer set search_path = '' as $$
  with added as (
    insert into public.job_failures (step, error)
    select 'midnight_jobs #' || d.runid, to_char(d.start_time at time zone 'Asia/Seoul', 'MM-DD HH24:MI') || ' 시작: ' || left(coalesce(nullif(d.return_message, ''), '이유가 남지 않음'), 450)
      from cron.job_run_details d
      join cron.job j on j.jobid = d.jobid
     where j.jobname = 'pd-midnight' and d.status = 'failed' and d.start_time > now() - interval '1 day'
       and not exists (select 1 from public.job_failures f where f.step = 'midnight_jobs #' || d.runid)
    returning 1
  )
  select count(*)::integer from added;
$$;
revoke execute on function public.note_midnight_crash() from public, anon, authenticated;

create or replace function public.kick_dispatch() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  base text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1);
  token text := (select decrypted_secret from vault.decrypted_secrets where name = 'dispatch_token' limit 1);
begin
  begin
    perform public.note_midnight_crash();
  exception when others then
    raise warning 'note_midnight_crash: %', sqlerrm; -- 확인을 못 해도 회원 알림은 보낸다
  end;
  if base is null or token is null then
    return false;
  end if;
  if not exists (select 1 from public.job_failures f where f.notified_at is null)
     and not exists (select 1 from public.notifications n
                  where n.kind in ('center', 'finalist', 'debut', 'final_open', 'center_report') and n.created_at > now() - interval '3 days'
                    and (n.emailed_at is null or (n.pushed_at is null and public.push_due(n.kind, n.created_at)))) then
    return false;
  end if;
  perform net.http_post(
    url := base || '/functions/v1/dispatch-notifications',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-dispatch-token', token),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  return true;
end $$;
