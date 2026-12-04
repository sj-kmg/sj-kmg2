'use client';

import { useState } from 'react';
import LineIcon, { type IconName } from './LineIcon';
import { todayLocal } from '@/lib/workforce';
import OpsCalendar from './OpsCalendar';
import WeatherPanel from './WeatherPanel';
import AccidentsPanel from './AccidentsPanel';
import EducationStatusPanel from './EducationStatusPanel';
import ManageLayers from './ManageLayers';
import GeneralAffairsPanel from './GeneralAffairsPanel';

/**
 * 메인 화면 — 캘린더 → 교육·날씨 → 공무·교육 → (작게) 중대재해.
 *
 * 큰 판을 왼쪽(7), 좁은 판을 오른쪽(5)에 두는 리듬을 지킨다.
 *
 * 숫자 카드 네 장(가동 현장·투입 인원·TBM 실시·아차사고)과 [현장 운영 보드]는
 * 2026-12-04에 걷어냈다. 같은 내용을 [작업인원관리]·[TBM일지]·[아차사고]에서
 * 보기 때문에 메인에서는 중복이었다.
 */
export default function MainHome({ onOpenEducation }: { onOpenEducation?: () => void }) {
  /* 캘린더가 고른 날짜 — 지금은 캘린더 자신의 표시(고른 날 강조)에만 쓰인다 */
  const [date, setDate] = useState(todayLocal());

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-12 gap-4">
        {/* ── 캘린더 ───────────────────────────────────────────
           [현장 운영 보드]를 걷어내 짝이 없어졌으므로 한 줄을 다 쓴다.
           폭이 넓어진 만큼 날짜 칸이 커져 공휴일·오늘이 멀리서도 읽힌다. */}
        <Panel title="현장·인원 캘린더" icon="calendar" caption="오늘 · 공휴일" className="col-span-12">
          <OpsCalendar selected={date} onSelect={setDate} />
        </Panel>

        {/* ── 교육 레이어·날씨 ─────────────────────────────── */}
        <Panel
          title="교육·자격 레이어"
          icon="cap"
          caption="갱신 여유 인원"
          className="col-span-12 h-[320px] xl:col-span-7"
        >
          <ManageLayers />
        </Panel>
        <Panel title="오늘의 날씨" icon="cloud" className="col-span-12 h-[320px] xl:col-span-5">
          <WeatherPanel />
        </Panel>

        {/* ── 공무·교육 ─────────────────────────────────────── */}
        <Panel title="공무관리 현황" icon="folder" className="col-span-12 h-[320px] xl:col-span-7">
          <GeneralAffairsPanel />
        </Panel>
        <Panel
          title="안전교육 현황"
          icon="bell"
          className="col-span-12 h-[320px] xl:col-span-5"
          action={
            onOpenEducation && (
              <button
                onClick={onOpenEducation}
                className="text-[11px] font-semibold text-[color:var(--primary-ink)] hover:underline"
              >
                명부 보기 →
              </button>
            )
          }
        >
          <EducationStatusPanel />
        </Panel>

        {/* ── 참고 정보 (비중 축소) ─────────────────────────────
           공지사항을 걷어내 짝이 없어졌으므로 한 줄을 다 쓴다.
           제목이 긴 기사가 잘리지 않아 오히려 읽기 좋다. */}
        <Panel title="중대재해 발생현황" icon="alert" muted className="col-span-12 h-[240px]">
          <AccidentsPanel compact />
        </Panel>
      </div>
    </div>
  );
}

/* ---------------- 공통 패널 ---------------- */

/**
 * 패널 머리 — 시안 C 구성: 제목은 왼쪽, 보조 설명은 오른쪽 끝.
 * 예전의 '제목 — 옅은 선 ——' 장식은 걷었다. 판이 아홉 장 깔리는 화면에서
 * 장식선이 줄마다 반복되면 눈이 쉴 곳이 없다.
 */
function Panel({
  title,
  icon,
  hint,
  live,
  muted,
  caption,
  className = '',
  action,
  children,
}: {
  title: string;
  icon?: IconName;
  hint?: string;
  live?: boolean;
  muted?: boolean;
  /** 제목 오른쪽에 붙는 한 줄 설명 */
  caption?: string;
  className?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`panel-lit flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <header className="flex items-center gap-2 px-5 pb-2.5 pt-4">
        {icon && (
          <span aria-hidden className="shrink-0 text-[color:var(--primary)]">
            <LineIcon name={icon} size={15} />
          </span>
        )}
        <h3 className={`shrink-0 text-sm font-bold tracking-tight ${muted ? 'text-slate-500' : 'text-slate-800'}`}>
          {title}
        </h3>
        {hint && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider ${
              live ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {live && (
              <span
                aria-hidden
                className="mr-1 inline-block h-1 w-1 animate-pulse rounded-full bg-emerald-400 align-middle"
              />
            )}
            {hint}
          </span>
        )}
        <span aria-hidden className="min-w-2 flex-1" />
        {caption && !action && (
          <span className="shrink-0 truncate text-[11.5px] text-slate-500">{caption}</span>
        )}
        {action && <span className="shrink-0">{action}</span>}
      </header>
      {/* min-h-0이 있어야 flex 안에서 실제로 스크롤이 걸린다 (없으면 내용만큼 늘어난다) */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>
    </section>
  );
}
