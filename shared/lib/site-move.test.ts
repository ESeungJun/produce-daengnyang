import { describe, expect, it } from "vitest";
import { moveTarget, readMove, siteUrl } from "./site-move";

const AT = "2030-01-01T00:00:00+09:00";
const at = Date.parse(AT);
const move = readMove("https://new.example.dev", AT);
const get = (host: string, path = "/", method = "GET") => ({ method, host, path });

describe("readMove", () => {
  it("값이 없거나 형식이 틀리면 null", () => {
    for (const [to, when] of [
      [undefined, AT],
      ["https://new.example.dev", undefined],
      ["", ""],
      ["new.example.dev", AT],
      ["http://new.example.dev", AT],
      ["https://new.example.dev", "내년"],
      ["https://new.example.dev", "2030-01-01T00:00:00"],
      ["https://new.example.dev", "2030-13-01T00:00:00Z"],
    ] as const)
      expect(readMove(to, when), `${to} ${when}`).toBeNull();
  });
});

describe("moveTarget", () => {
  it("설정이 없거나 시각 전이면 넘기지 않는다", () => {
    expect(moveTarget(get("old.example.com"), null, at)).toBeNull();
    expect(moveTarget(get("old.example.com"), move, at - 1)).toBeNull();
  });
  it("시각이 되면 경로·쿼리를 지켜 넘긴다", () => {
    expect(moveTarget(get("old.example.com", "/dog/a?x=1&y=%ED%95%9C"), move, at)).toBe("https://new.example.dev/dog/a?x=1&y=%ED%95%9C");
    expect(moveTarget(get("old.example.com", "/", "HEAD"), move, at)).toBe("https://new.example.dev/");
  });
  it("새 주소로 온 것과 보내는 요청은 그대로 둔다", () => {
    expect(moveTarget(get("new.example.dev", "/dog"), move, at)).toBeNull();
    expect(moveTarget(get("old.example.com", "/dog", "POST"), move, at)).toBeNull();
  });
  it("//로 시작하는 경로도 새 주소 안에 머문다", () => {
    expect(new URL(moveTarget(get("old.example.com", "//evil.com"), move, at)!).host).toBe("new.example.dev");
  });
});

describe("siteUrl", () => {
  it("시각 전에는 지금 주소, 뒤에는 새 주소", () => {
    expect(siteUrl(at - 1, move)).not.toBe("https://new.example.dev");
    expect(siteUrl(at, move)).toBe("https://new.example.dev");
  });
});
