/**
 * 자정 작업이 실패했을 때 운영자에게 보내는 메일 본문(#64). 실패가 여러 개여도 한 통으로 모은다.
 * Deno(Edge Function)와 Vitest 가 함께 읽으므로 아무것도 가져오지 않는다.
 */
export type JobFailure = { id: number; step: string; error: string; created_at: string };

const kst = (iso: string) => new Date(iso).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "short", timeStyle: "short" });

export function jobMail(rows: JobFailure[]): { subject: string; text: string } | null {
  if (rows.length === 0) return null;
  // 통째로 끊긴 실행은 나머지 단계도 돌지 않았다(마이그레이션 20261222130000)
  const crashed = rows.some((r) => r.step.startsWith("midnight_jobs #"));
  return {
    subject: `[프로듀스 댕냥] 자정 작업 실패 ${rows.length}건`,
    text: [
      crashed
        ? "midnight_jobs로 적힌 날은 자정 작업이 중간에 끊겨서 그날 한 일이 모두 되돌려졌어요. 실패한 일은 다음 날 0시에 다시 돌아요."
        : "아래 단계가 실패했어요. 나머지 단계는 돌았고, 실패한 단계는 다음 날 0시에 다시 돌아요.",
      "",
      ...rows.map((r) => `- ${r.step} (${kst(r.created_at)})\n  ${r.error}`),
      "",
      "전체 기록: Supabase 표 job_failures",
    ].join("\n"),
  };
}
