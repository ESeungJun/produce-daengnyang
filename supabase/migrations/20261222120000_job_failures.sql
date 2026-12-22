-- 자정 작업 실패를 남기고 알린다(#64)
-- 예전에는 단계가 실패해도 경고 로그만 남고 예약 작업은 성공으로 끝나 아무도 몰랐다.
-- 1. job_failures: 실패한 단계와 이유. 회원은 읽지 못한다(이유에 표 내용이 섞일 수 있다)
-- 2. midnight_jobs·finalize_due_rounds: 경고만 남기던 자리에서 기록한다. 나머지 단계가 계속 도는 것은 그대로다
-- 3. kick_dispatch: 알리지 않은 실패가 있어도 발송 함수를 깨운다. 메일은 발송 함수가 운영자(보내는 주소)에게 보낸다

create table public.job_failures (
  id bigint generated always as identity primary key,
  step text not null,
  error text not null,
  created_at timestamptz not null default now(),
  notified_at timestamptz
);
alter table public.job_failures enable row level security; -- 정책 없음: service_role 만
revoke all on public.job_failures from anon, authenticated;

create function public.note_job_failure(p_step text, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  raise warning 'midnight_jobs %: %', p_step, p_error;
  insert into public.job_failures (step, error) values (p_step, left(p_error, 500));
end $$;
revoke execute on function public.note_job_failure(text, text) from public, anon, authenticated;

create or replace function public.finalize_due_rounds() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  rid bigint;
  n integer := 0;
begin
  -- 라운드 하나가 실패해도 나머지는 확정한다(실패한 것은 기록하고 다음 날 다시)
  for rid in select id from public.rounds where ends_at <= now() and finalized_at is null order by ends_at loop
    begin
      perform public.finalize_round(rid);
      n := n + 1;
    exception when others then
      perform public.note_job_failure('finalize_round ' || rid, sqlerrm);
    end;
  end loop;
  return n;
end $$;

create or replace function public.midnight_jobs() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := public.kst_today();
  out jsonb := '{}'::jsonb;
begin
  begin
    perform public.ensure_month_rounds(today);
    perform public.ensure_month_rounds((today + interval '1 month')::date); -- 다음 달 1일 0시에 빈틈이 없게 미리
    out := out || '{"rounds": true}';
  exception when others then
    perform public.note_job_failure('rounds', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('finalized', public.finalize_due_rounds());
  exception when others then
    perform public.note_job_failure('finalize', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('final_copies', public.prepare_final(today));
  exception when others then
    perform public.note_job_failure('prepare_final', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('final_open', public.notify_final_open());
  exception when others then
    perform public.note_job_failure('final_open', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('center_reports', public.report_centers());
  exception when others then
    perform public.note_job_failure('center_reports', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('snapshots', public.snapshot_ranks());
  exception when others then
    perform public.note_job_failure('snapshot', sqlerrm);
  end;
  begin
    delete from public.entry_views where kst_date < today - 30;
    delete from public.sns_events where kst_date < today - 90;
    delete from public.sns_daily where kst_date < today - 90;
    delete from public.rank_snapshots where kst_date < today - 60;
    delete from public.cheers where created_at < now() - interval '90 days';
    delete from public.job_failures where created_at < now() - interval '90 days';
  exception when others then
    perform public.note_job_failure('cleanup', sqlerrm);
  end;
  begin
    out := out || jsonb_build_object('dispatch', public.kick_dispatch());
  exception when others then
    perform public.note_job_failure('dispatch', sqlerrm);
  end;
  return out;
end $$;

create or replace function public.kick_dispatch() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  base text := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1);
  token text := (select decrypted_secret from vault.decrypted_secrets where name = 'dispatch_token' limit 1);
begin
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
