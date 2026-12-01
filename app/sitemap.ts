/**
 * 검색 엔진용 sitemap(#53, /sitemap.xml). 로그인 없이 볼 수 있는 고정 화면만 넣는다.
 * 글 상세는 라운드마다 바뀌고 가림 기간이 있어 넣지 않는다(게시판 화면에서 따라 들어간다).
 */
import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3104";

export default function sitemap(): MetadataRoute.Sitemap {
  const daily = ["/", "/dog", "/cat"].map((path) => ({
    url: `${SITE}${path}`,
    changeFrequency: "daily" as const,
    priority: path === "/" ? 1 : 0.8,
  }));
  return [
    ...daily,
    { url: `${SITE}/hall`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];
}
