/**
 * 실시간 교육 현황 수집 — 정적 명부(education.ts) + 입력 시트(YNCC·유해화학물질)를 합쳐
 * 메인 [안전교육 현황] 패널과 스탯 보드가 같은 기준으로 쓴다.
 */
import {
  EDU_COURSES,
  allRenewals,
  chemicalRenewalFromDates,
  daysUntil,
  noticeLevel,
  upcomingRenewals,
  type NoticeLevel,
} from './education';
import { listEntriesSilently } from './sync';
import {
  CHEM_WORKERS_KEY,
  SUPERVISOR_KEY,
  YNCC_NOTICE_DAYS,
  YNCC_WORKERS_KEY,
  type EduSheetWorker,
} from './yncc';

export interface LiveDueItem {
  id: string;
  name: string;
  course: string;
  renewAt: string;
  days: number;
  level: NoticeLevel;
  certFile?: string;
}

export interface LiveUpcoming {
  name: string;
  course: string;
  renewAt: string;
  days: number;
}

export interface EducationStatus {
  /** 갱신기간 도래·기한 초과 — 임박 순 */
  due: LiveDueItem[];
  /** 아직 도래 전 — 가까운 순 */
  upcoming: LiveUpcoming[];
}

export async function collectEducationStatus(now: Date): Promise<EducationStatus> {
  const [ynccWs, chemWs, supWs] = await Promise.all([
    listEntriesSilently<EduSheetWorker>('yncc-workers', YNCC_WORKERS_KEY),
    listEntriesSilently<EduSheetWorker>('chem-workers', CHEM_WORKERS_KEY),
    listEntriesSilently<EduSheetWorker>('supervisor', SUPERVISOR_KEY),
  ]);

  // 시트에 입력된 이름은 정적 명부 대신 시트 데이터를 우선한다
  const chemSheetNames = new Set(chemWs.filter((w) => w.name).map((w) => w.name.trim()));
  const supSheetNames = new Set(supWs.filter((w) => w.name).map((w) => w.name.trim()));
  const staticItems = allRenewals(now).filter(
    (r) =>
      !(r.course.key === 'chemical' && chemSheetNames.has(r.record.name)) &&
      !(r.course.key === 'supervisor' && supSheetNames.has(r.record.name)),
  );

  const due: LiveDueItem[] = staticItems
    .filter((r) => r.level !== null)
    .map((r) => ({
      id: `${r.course.key}-${r.record.name}`,
      name: r.record.name,
      course: r.course.label,
      renewAt: r.renewAt,
      days: r.days,
      level: r.level!,
      certFile: r.record.certFile,
    }));
  const upcoming: LiveUpcoming[] = staticItems
    .filter((r) => r.level === null && r.days >= 0)
    .map((r) => ({ name: r.record.name, course: r.course.label, renewAt: r.renewAt, days: r.days }));

  // YNCC출입 — 교육유효종료일 기준 D-30
  for (const w of ynccWs) {
    if (!w.name || !w.eduExpire) continue;
    const days = daysUntil(w.eduExpire, now);
    const level = noticeLevel(days, YNCC_NOTICE_DAYS);
    if (level) due.push({ id: `yncc-${w.id}`, name: w.name, course: 'YNCC출입', renewAt: w.eduExpire, days, level });
    else if (days >= 0) upcoming.push({ name: w.name, course: 'YNCC출입', renewAt: w.eduExpire, days });
  }

  // 유해화학물질 시트 — 이수년도 기준 갱신년도 1월 1일, D-30
  for (const w of chemWs) {
    if (!w.name) continue;
    const renewAt = chemicalRenewalFromDates(w.offlineDate, w.onlineDate);
    if (!renewAt) continue;
    const days = daysUntil(renewAt, now);
    const level = noticeLevel(days, 30);
    if (level) due.push({ id: `chem-${w.id}`, name: w.name, course: '유해화학물질', renewAt, days, level });
    else if (days >= 0) upcoming.push({ name: w.name, course: '유해화학물질', renewAt, days });
  }

  // 관리감독자 시트 — 이수일 + 1년, D-90
  for (const w of supWs) {
    if (!w.name || !w.offlineDate) continue;
    const d = new Date(`${w.offlineDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) continue;
    d.setFullYear(d.getFullYear() + 1);
    const p = (n: number) => (n < 10 ? `0${n}` : String(n));
    const renewAt = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const days = daysUntil(renewAt, now);
    const level = noticeLevel(days, 90);
    if (level)
      due.push({ id: `sup-${w.id}`, name: w.name, course: '관리감독자', renewAt, days, level, certFile: w.certFile });
    else if (days >= 0) upcoming.push({ name: w.name, course: '관리감독자', renewAt, days });
  }

  due.sort((a, b) => a.days - b.days);
  upcoming.sort((a, b) => a.days - b.days);
  return { due, upcoming };
}

/** 과정 수(참고용) */
export const EDU_COURSE_COUNT = EDU_COURSES.length;
export { upcomingRenewals };

/* ------------------------------------------------------------------
   과정별 집계 — 메인 [교육·자격 레이어] 패널용
   ------------------------------------------------------------------ */

export interface CourseLayer {
  course: string;
  /** 갱신일이 산출되는 전체 인원 */
  total: number;
  /** 아직 갱신기간이 오지 않은 인원 */
  ok: number;
  /** 갱신기간 도래 + 기한 초과 인원 */
  due: number;
  /** ok / total (0~100, 반올림) */
  pct: number;
}

/** 과정 표시 순서 — 명부가 큰 것부터 */
const LAYER_ORDER = ['관리감독자', '유해화학물질', 'YNCC출입'];

/**
 * collectEducationStatus 의 결과만으로 과정별 이수 현황을 센다.
 *
 * 갱신일이 산출되는 사람은 noticeLevel 이 null 을 돌려주지 않는 한 반드시
 * due 아니면 upcoming 한쪽에만 들어간다(노출 기준일을 넘겼으면 null, 넘지 않았으면 등급).
 * 그래서 두 묶음을 과정별로 세면 그게 곧 전체 인원이고, 패널과 완전히 같은 기준이 된다
 * — 여기서 따로 날짜를 다시 계산하지 않는 이유다.
 */
export function courseLayers(s: EducationStatus): CourseLayer[] {
  const tally = new Map<string, { ok: number; due: number }>();
  const touch = (course: string) => {
    let t = tally.get(course);
    if (!t) tally.set(course, (t = { ok: 0, due: 0 }));
    return t;
  };
  for (const d of s.due) touch(d.course).due += 1;
  for (const u of s.upcoming) touch(u.course).ok += 1;

  return [...tally.entries()]
    .map(([course, t]) => {
      const total = t.ok + t.due;
      return { course, total, ok: t.ok, due: t.due, pct: total ? Math.round((t.ok / total) * 100) : 0 };
    })
    .sort((a, b) => {
      const ia = LAYER_ORDER.indexOf(a.course);
      const ib = LAYER_ORDER.indexOf(b.course);
      if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      return b.total - a.total;
    });
}
