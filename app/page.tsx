/** 메인(그달 호 표지). 조립은 features/featured/MainPage. */
import type { Metadata } from "next";
import { MainPage } from "@/features/featured/MainPage";

// 표준 주소(#60). 레이아웃에 두면 표준이 없는 하위 화면까지 홈을 가리키게 되므로 화면마다 둔다
export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <MainPage />;
}
