/**
 * 공개 화면의 표준 주소(canonical) 시험(#60).
 * 구글 서치 콘솔이 "표준이 없는 중복 페이지"로 색인에서 뺀 일이 있어, 정렬·쿼리가 붙은 주소도 기본 주소를 표준으로 내는지 본다.
 * 글 상세는 DB 를 읽으므로 화면 모듈을 가짜로 바꾼다.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("@/features/entries/DetailPage", () => ({
  DetailPage: () => null,
  getEntry: async (id: string) =>
    id === "gone" ? "deleted" : { board: "dog", pet_name: "콩이", bio: "", debut: false, hidden: false },
}));
vi.mock("@/features/entries/BoardPage", () => ({ BoardPage: () => null }));
vi.mock("@/features/hall/HallPage", () => ({ HallPage: () => null }));
vi.mock("@/features/featured/MainPage", () => ({ MainPage: () => null }));

const board = (b: string, sp: Record<string, string> = {}) =>
  import("./[board]/page").then((m) => m.generateMetadata({ params: Promise.resolve({ board: b }), searchParams: Promise.resolve(sp) }));
const detail = (id: string) =>
  import("./[board]/[id]/page").then((m) =>
    m.generateMetadata({ params: Promise.resolve({ board: "dog", id }), searchParams: Promise.resolve({ new: "1" }) }),
  );

describe("표준 주소", () => {
  it("홈과 명예의 전당은 자기 주소", async () => {
    expect((await import("./page")).metadata.alternates?.canonical).toBe("/");
    expect((await import("./hall/page")).metadata.alternates?.canonical).toBe("/hall");
  });

  it("게시판은 정렬·검색이 붙어도 기본 주소", async () => {
    expect((await board("dog")).alternates?.canonical).toBe("/dog");
    expect((await board("cat", { sort: "latest" })).alternates?.canonical).toBe("/cat");
    const searched = await board("dog", { q: "콩이" });
    expect(searched.alternates?.canonical).toBe("/dog");
    expect(searched.robots).toEqual({ index: false, follow: true });
  });

  it("없는 게시판은 표준 주소를 내지 않는다", async () => {
    expect((await board("bird")).alternates).toBeUndefined();
  });

  it("글 상세는 ?new=1 로 와도 글 주소", async () => {
    const m = await detail("42");
    expect(m.alternates?.canonical).toBe("/dog/42");
    expect(m.openGraph?.url).toBe("/dog/42");
  });

  it("지워진 글은 표준 주소를 내지 않는다", async () => {
    expect((await detail("gone")).alternates).toBeUndefined();
  });
});
