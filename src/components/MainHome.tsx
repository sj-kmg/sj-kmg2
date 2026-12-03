'use client';

import { useState } from 'react';
import type { SafetyData } from '@/lib/types';
import LineIcon, { type IconName } from './LineIcon';
import { useOps } from '@/lib/useOps';
import { todayLocal } from '@/lib/workforce';
import OpsCalendar from './OpsCalendar';
import SiteBoard from './SiteBoard';
import OpsTrend from './OpsTrend';
import WeatherPanel from './WeatherPanel';
import NoticesPanel from './NoticesPanel';
import AccidentsPanel from './AccidentsPanel';
import EducationStatusPanel from './EducationStatusPanel';
import GeneralAffairsPanel from './GeneralAffairsPanel';

/**
 * 메인 화면 — "오늘 어느 현장에서 · 누가 지휘하고 · 누가 몇 명 일하는가"를 축으로 구성한다.
 * 상단 KPI → 캘린더/현장 보드 → 인원 배치·추세 → 교육·공무 → (작게) 공지·알림·중대재해.
 */
export default function MainHome({
  onOpenEducation,
  onOpenWorkforce,
  onOpenTbm,
  onOpenNearMiss,
  data,
}: {
  data: SafetyData | null;
  onOpenEducation?: () => void;
  onOpenWorkforce?: () => void;
  onOpenTbm?: () => void;
  onOpenNearMiss?: () => void;
}) {
  const ops = useOps();
  const [date, setDate] = useState(todayLocal());
  const day = ops.dayOf(date);
  const isToday = date === todayLocal();

  const siteCount = day.sites.length;
  const tbmDone = day.sites.filter((s) => day.tbmSites.has(s)).length;
  const nearMiss = day.nearMisses;

  return (
    <div className="space-y-4">
      {/* ── KPI ─────────────────────────────────────────────── */}
      {/* tilt-stage: 숫자 카드 줄만 아주 살짝 눕혀 유리판이 떠 있는 느낌을 준다 */}
      <div className="tilt-stage">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            label={isToday ? '오늘 가동 현장' : '가동 현장'}
            value={siteCount}
            unit="곳"
            sub={siteCount > 0 ? day.sites.join(' · ') : '등록된 현장 없음'}
            tone="blue"
            icon="building"
          />
          <Kpi
            label="투입 인원"
            value={day.headcount}
            unit="명"
            sub={`직원 ${day.staff} · 인력 ${day.labor}`}
            tone="cyan"
            icon="users"
          />
          <Kpi
            label="TBM 실시"
            value={siteCount === 0 ? '-' : `${tbmDone}/${siteCount}`}
            unit=""
            sub={siteCount === 0 ? '해당 없음' : tbmDone === siteCount ? '전 현장 실시 완료' : `미실시 ${siteCount - tbmDone}곳`}
            tone={siteCount > 0 && tbmDone < siteCount ? 'red' : 'emerald'}
            icon="clipboard"
          />
          <Kpi
            label={isToday ? '금일 아차사고' : '아차사고 발생'}
            value={nearMiss.length}
            unit="건"
            sub={
              nearMiss.length > 0
                ? nearMiss.map((n) => n.place || n.finder || '장소 미기재').join(' · ')
                : '접수된 아차사고 없음'
            }
            tone={nearMiss.length > 0 ? 'red' : 'emerald'}
            icon="bolt"
            onClick={onOpenNearMiss}
          />
        </div>
      </div>

      {/* ── 현장·인원 관리 ───────────────────────────────────── */}
      <div className="grid grid-cols-12 gap-4">
        <Panel
          title="현장·인원 캘린더"
          icon="calendar"
          hint="날짜 선택"
          className="col-span-12 xl:col-span-4 xl:h-[430px]"
        >
          <OpsCalendar selected={date} onSelect={setDate} />
        </Panel>

        <Panel
          title="현장 운영 보드"
          icon="building"
          hint={isToday ? 'LIVE' : '조회'}
          live={isToday}
          className="col-span-12 h-[430px] xl:col-span-8"
        >
          <SiteBoard
            ops={ops}
            date={date}
            onDateChange={setDate}
            onOpenWorkforce={onOpenWorkforce}
            onOpenTbm={onOpenTbm}
          />
        </Panel>

        <Panel title="투입 인원 추세" icon="chart" className="col-span-12 h-[260px] xl:col-span-6">
          <OpsTrend ops={ops} date={date} onSelect={setDate} />
        </Panel>

        <Panel title="오늘의 날씨" icon="cloud" className="col-span-12 h-[260px] xl:col-span-6">
          <WeatherPanel />
        </Panel>

        {/* ── 교육·공무 ─────────────────────────────────────── */}
        <Panel
          title="안전교육 현황"
          icon="cap"
          className="col-span-12 h-[320px] md:col-span-6"
          action={
            onOpenEducation && (
              <button onClick={onOpenEducation} className="text-[11px] font-semibold text-blue-700 hover:underline">
                명부 보기 →
              </button>
            )
          }
        >
          <EducationStatusPanel />
        </Panel>
        <Panel title="공무관리 현황" icon="folder" className="col-span-12 h-[320px] md:col-span-6">
          <GeneralAffairsPanel />
        </Panel>

        {/* ── 참고 정보 (비중 축소) ─────────────────────────── */}
        <Panel title="공지사항" icon="megaphone" muted className="col-span-12 h-[240px] md:col-span-6 xl:col-span-4">
          <div className="flex h-full min-h-20 items-center justify-center rounded-lg border-2 border-dashed border-slate-200 px-3 py-4 text-center">
            <p className="text-xs text-slate-400">
              공지사항이 표시될 영역입니다
              <span className="mt-0.5 block text-[10px] text-slate-300">구성 예정</span>
            </p>
          </div>
        </Panel>
        <Panel title="알림메세지" icon="bell" muted className="col-span-12 h-[240px] md:col-span-6 xl:col-span-4">
          <NoticesPanel compact />
        </Panel>
        <Panel title="중대재해 발생현황" icon="alert" muted className="col-span-12 h-[240px] xl:col-span-4">
          <AccidentsPanel compact />
        </Panel>
      </div>
    </div>
  );
}

/* ---------------- KPI 타일 ---------------- */

/*
   숫자 카드의 색 묶음 — 유리 관제탑 테마.
   흰 유리면 위에 올라가므로 숫자는 진한 먹색을 쓰고, 색은 위쪽 띠와 점으로만 낸다
   (다크에서 쓰던 네온 글자색은 밝은 면에서 2:1 수준이라 읽히지 않는다).
*/
const TONE: Record<string, { text: string; dot: string; bar: string }> = {
  blue: { text: '#0f2440', dot: '#0d6e8c', bar: 'linear-gradient(90deg,#0d6e8c,#0b9488)' },
  cyan: { text: '#0f2440', dot: '#0b9488', bar: 'linear-gradient(90deg,#0b9488,#3ab7a6)' },
  emerald: { text: '#0f2440', dot: '#0f7a52', bar: 'linear-gradient(90deg,#0f7a52,#34a06f)' },
  red: { text: '#9c1f3e', dot: '#be3455', bar: 'linear-gradient(90deg,#be3455,#e0674a)' },
  amber: { text: '#7a4a17', dot: '#b45309', bar: 'linear-gradient(90deg,#b45309,#d99a2b)' },
  slate: { text: '#0f2440', dot: '#51688a', bar: 'linear-gradient(90deg,#51688a,#8fa3bf)' },
};

function Kpi({
  label,
  value,
  unit,
  sub,
  tone = 'blue',
  icon,
  onClick,
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  tone?: keyof typeof TONE | string;
  icon?: IconName;
  onClick?: () => void;
}) {
  const t = TONE[tone] ?? TONE.blue;
  const body = (
    <>
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5" style={{ background: t.bar }} />
      <div className="flex items-center gap-1.5">
        {icon ? (
          <span aria-hidden style={{ color: t.dot }}>
            <LineIcon name={icon} size={14} />
          </span>
        ) : (
          <span
            aria-hidden
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: t.dot, boxShadow: `0 0 0 3px ${t.dot}22` }}
          />
        )}
        <p className="truncate text-[11px] font-semibold text-slate-500">{label}</p>
        {onClick && (
          <span aria-hidden className="ml-auto text-slate-400">
            <LineIcon name="chevron" size={12} strokeWidth={2} />
          </span>
        )}
      </div>
      <p className="mt-1.5 font-mono text-[28px] font-bold leading-none" style={{ color: t.text }}>
        {value}
        {unit && <span className="ml-1 text-xs font-normal text-slate-400">{unit}</span>}
      </p>
      {sub && <p className="mt-1.5 truncate text-[11px] text-slate-400" title={sub}>{sub}</p>}
    </>
  );
  const cls = 'panel-lit lift relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm';
  if (onClick) {
    return (
      <button onClick={onClick} className={`${cls} text-left`}>
        {body}
      </button>
    );
  }
  return <section className={cls}>{body}</section>;
}

/* ---------------- 공통 패널 ---------------- */

function Panel({
  title,
  icon,
  hint,
  live,
  muted,
  className = '',
  action,
  children,
}: {
  title: string;
  icon?: IconName;
  hint?: string;
  live?: boolean;
  muted?: boolean;
  className?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`panel-lit flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      <header className="flex items-center gap-2 px-4 pb-2 pt-3">
        {icon && (
          <span aria-hidden className="text-[color:var(--primary)]">
            <LineIcon name={icon} size={15} />
          </span>
        )}
        <h3 className={`shrink-0 text-[13px] font-bold tracking-tight ${muted ? 'text-slate-500' : 'text-slate-800'}`}>
          {title}
        </h3>
        {hint && (
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-bold tracking-wider ${
              live ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
            }`}
          >
            {live && <span aria-hidden className="mr-1 inline-block h-1 w-1 animate-pulse rounded-full bg-emerald-400 align-middle" />}
            {hint}
          </span>
        )}
        <span aria-hidden className="mx-1 h-px min-w-4 flex-1 bg-gradient-to-r from-slate-200 to-transparent" />
        {action && <span className="shrink-0">{action}</span>}
      </header>
      {/* min-h-0이 있어야 flex 안에서 실제로 스크롤이 걸린다 (없으면 내용만큼 늘어난다) */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
    </section>
  );
}
