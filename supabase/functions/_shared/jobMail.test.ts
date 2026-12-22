import { describe, expect, it } from "vitest";
import { jobMail } from "./jobMail";

describe("자정 작업 실패 메일(#64)", () => {
  it("실패가 없으면 보내지 않는다", () => expect(jobMail([])).toBeNull());

  it("여러 단계의 이름, 한국 시각, 이유를 한 통에 모은다", () => {
    const m = jobMail([
      { id: 1, step: "finalize_round 7", error: "deadlock detected", created_at: "2026-12-22T15:00:00Z" },
      { id: 2, step: "snapshot", error: "timeout", created_at: "2026-12-22T15:00:01Z" },
    ])!;
    expect(m.subject).toContain("2건");
    expect(m.text).toContain("finalize_round 7");
    expect(m.text).toContain("12. 23.");
    expect(m.text).toContain("deadlock detected");
    expect(m.text).toContain("snapshot");
    expect(m.text).toContain("나머지 단계는 돌았고");
  });

  it("작업이 통째로 끊겼으면 나머지가 돌았다고 말하지 않는다", () => {
    const m = jobMail([{ id: 3, step: "midnight_jobs #41", error: "canceling statement due to statement timeout", created_at: "2026-12-23T00:00:00Z" }])!;
    expect(m.text).toContain("모두 되돌려졌어요");
    expect(m.text).not.toContain("나머지 단계는 돌았고");
  });
});
