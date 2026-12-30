/**
 * 사이트 주소와 주소 이전(#67). 정한 시각부터 새 주소가 아닌 곳으로 온 방문을 새 주소의 같은 화면으로 넘긴다.
 * - 값은 Worker 비밀값 SITE_MOVE_TO(https 주소), SITE_MOVE_AT(ISO 시각, 시간대 포함)에 둔다. 요청마다 읽으므로 그날 배포하지 않아도 바뀐다.
 * - 둘 중 하나라도 없거나 형식이 틀리면 아무것도 하지 않는다(잘못 넣은 값 때문에 사이트가 멈추지 않게).
 * - middleware.ts 가 넘기고, 표준 주소·sitemap·robots 는 siteUrl() 을 쓴다.
 */
export type SiteMove = { to: URL; at: number };

const LOCAL = "http://localhost:3104";
// 시간대가 없는 시각은 서버(UTC)와 내 컴퓨터(KST)에서 다르게 읽혀 받지 않는다
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;

export function readMove(to: string | undefined, at: string | undefined): SiteMove | null {
  if (!to || !at || !ISO_WITH_ZONE.test(at) || !URL.canParse(to)) return null;
  const url = new URL(to);
  const time = Date.parse(at);
  return url.protocol === "https:" && !Number.isNaN(time) ? { to: url, at: time } : null;
}

/** 넘길 새 주소. 넘기지 않으면 null. 보내는 요청(POST 등)은 다른 주소로 넘기면 깨져서 화면을 여는 요청만 넘긴다. */
export function moveTarget(req: { method: string; host: string; path: string }, move: SiteMove | null, now: number): string | null {
  if (!move || now < move.at || req.host === move.to.host) return null;
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  return move.to.origin + req.path;
}

export const currentMove = () => readMove(process.env.SITE_MOVE_TO, process.env.SITE_MOVE_AT);

/** 지금 대표 주소(끝 / 없음). 옮길 시각이 지나면 새 주소, 그 전에는 빌드 때 넣은 주소. */
export function siteUrl(now = Date.now(), move = currentMove()): string {
  return move && now >= move.at ? move.to.origin : process.env.NEXT_PUBLIC_SITE_URL || LOCAL;
}
