"use client";
/**
 * 댕댕도감 소개 카드(#55): 같은 사람이 만든 토스 미니앱 '댕댕도감'을 오늘 댕댕이 픽을 다 쓴 회원에게만 보여 준다.
 * 자리는 댕댕이 게시판 제목·마감 띠 아래(BoardPage). 판 모양은 DESIGN_SYSTEM.md "안내 판"을 따른다.
 *
 * 보여 주는 조건(리뷰 1회차에서 정함):
 * 1. 구글 회원만. 손님·익명은 두 게시판 합쳐 하루 1픽이라 냥이 1픽만 해도 remaining.dog 이 0 이 되고,
 *    그 사람에게 필요한 다음 단계는 로그인(3픽)이지 다른 앱이 아니다.
 * 2. 이 화면을 처음 그릴 때 이미 0 이었을 때만. 목록 아래에서 마지막 픽을 누른 순간 위에 카드가 끼어들면
 *    스크롤 고정이 없는 브라우저(iOS 사파리)에서 보던 자리가 밀린다. 그 순간은 토스트가 알리고, 카드는 다음 방문부터.
 * 3. "오늘은 그만 보기"를 누른 날(KST 날짜, 이 브라우저)에는 숨긴다.
 * 링크는 토스 앱에서만 열리므로 넓은 화면(720px~)은 버튼 대신 휴대폰으로 찍을 QR 을 보여 준다(사용자 결정 2026-12-03).
 */
import { useEffect, useState } from "react";
import type { Board } from "@/shared/lib/format";
import { kstDate } from "@/shared/lib/kst";
import { trackPulse } from "@/shared/lib/pulse";
import { usePicks } from "@/features/picks/PicksProvider";
import ui from "@/shared/ui/ui.module.css";
import s from "./entries.module.css";

/** 댕댕도감 토스 미니앱 공유 주소(daengdaeng-dogam README). QR(public/promo/dogam-qr.svg)도 이 주소로 만들었다 */
export const DOGAM_URL = "https://tossminiapp.com/s/DTPuZV46";
const HIDE_KEY = "pd-dogam-hidden"; // 값: 숨긴 날의 KST 날짜(YYYY-MM-DD)

function hiddenToday(): boolean {
  try {
    return localStorage.getItem(HIDE_KEY) === kstDate();
  } catch {
    return false; // 저장소를 못 쓰는 브라우저는 그냥 보여 준다
  }
}

export function DogamCard({ board }: { board: Board }) {
  const { viewer, remaining } = usePicks();
  // 처음 그릴 때의 값만 본다(조건 2). 같은 화면에서 픽을 다 써도 바뀌지 않는다.
  const [usedUpAtOpen] = useState(() => viewer === "member" && remaining.dog <= 0);
  // 서버 렌더에는 localStorage 가 없으니 그린 뒤에 숨김 여부를 읽는다(처음엔 숨겨 두어 번쩍이지 않게)
  const [hidden, setHidden] = useState(true);
  const show = board === "dog" && usedUpAtOpen && !hidden;

  useEffect(() => {
    setHidden(hiddenToday()); // eslint-disable-line react-hooks/set-state-in-effect -- 브라우저 저장소는 그린 뒤에만 읽을 수 있다
  }, []);
  useEffect(() => {
    if (show) trackPulse("dogam_view"); // 본 수(누른 수 dogam_open 과 나눠 누른 비율을 본다)
  }, [show]);

  if (!show) return null;
  const hideToday = () => {
    try {
      localStorage.setItem(HIDE_KEY, kstDate());
    } catch {
      // 저장이 안 되면 이번 화면에서만 숨긴다
    }
    setHidden(true);
  };

  return (
    <section className={s.dogam} aria-labelledby="dogam-t">
      <img className={s.dogamIcon} src="/promo/dogam-icon.png" alt="" width={56} height={56} />
      <div className={s.dogamHead}>
        <p className={s.dogamKicker}>오늘 댕댕이 픽은 다 썼어요. 자정에 다시 생겨요</p>
        <h2 id="dogam-t">산책길 댕댕이로 견종 도감 채우기</h2>
      </div>
      <div className={s.dogamBody}>
        <p>사진을 찍으면 견종을 알려 주는 토스 앱 댕댕도감이에요.</p>
        <p>프로듀스 댕냥 만든 사람의 다른 앱이에요.</p>
        <div className={s.dogamActs}>
          <a className={`${ui.pill} ${s.dogamBtn}`} href={DOGAM_URL} target="_blank" rel="noopener noreferrer" data-track="dogam_open">
            토스에서 열기 <span aria-hidden="true">↗</span>
            <span className={s.srOnly}>(새 창)</span>
          </a>
          <button type="button" className={s.dogamHide} onClick={hideToday} data-track="dogam_hide">
            오늘은 그만 보기
          </button>
        </div>
      </div>
      <figure className={s.dogamQr}>
        <img src="/promo/dogam-qr.svg" alt="댕댕도감 토스 앱 QR 코드" width={112} height={112} />
        <figcaption>휴대폰 카메라로 찍어요</figcaption>
      </figure>
    </section>
  );
}
