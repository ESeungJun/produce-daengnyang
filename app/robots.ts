/**
 * robots.txt(#53). 관리·내 정보·로그인 경로는 검색에서 빼고 sitemap 주소를 알린다.
 * 운영에서는 Cloudflare 가 이 내용 앞에 자기 content-signal 안내를 붙여 준다.
 */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/shared/lib/site-move";

// 주소를 옮기는 시각(#67)을 요청마다 보려고 빌드 때 굳히지 않는다
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/me", "/auth", "/register"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
