/**
 * robots.txt(#53). 관리·내 정보·로그인 경로는 검색에서 빼고 sitemap 주소를 알린다.
 * 운영에서는 Cloudflare 가 이 내용 앞에 자기 content-signal 안내를 붙여 준다.
 */
import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3104";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/me", "/auth", "/register"] },
    sitemap: `${SITE}/sitemap.xml`,
  };
}
