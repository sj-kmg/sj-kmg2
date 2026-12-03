'use client';

import { useEffect, useState } from 'react';
import type { SafetyData } from '@/lib/types';
import { loadData, saveData, clearData } from '@/lib/store';
import FileDrop from '@/components/FileDrop';
import ScreenGuard from '@/components/ScreenGuard';
import LineIcon, { type IconName } from '@/components/LineIcon';
import MainHome from '@/components/MainHome';
import Ledgers from '@/components/Ledgers';
import TbmLog from '@/components/TbmLog';
import NearMissReport from '@/components/NearMissReport';
import WorkforceLog from '@/components/WorkforceLog';
import SupervisorSheet from '@/components/SupervisorSheet';
import RiskAssessment from '@/components/RiskAssessment';
import ChemicalAccess from '@/components/ChemicalAccess';
import YnccWorkers from '@/components/YnccWorkers';
import YnccVehicles from '@/components/YnccVehicles';
import AccessPass from '@/components/AccessPass';
import AnnualPlan from '@/components/AnnualPlan';
import HealthCheckSheet from '@/components/HealthCheckSheet';
import HealthFollowup from '@/components/HealthFollowup';
import GasDetectorSheet from '@/components/GasDetectorSheet';
import VehicleCheckSheet from '@/components/VehicleCheckSheet';
import InventorySheet from '@/components/InventorySheet';
import SafetyStockSheet from '@/components/SafetyStockSheet';
import EquipmentCheck from '@/components/EquipmentCheck';
import LaborRoster from '@/components/LaborRoster';
import FireExtinguisher from '@/components/FireExtinguisher';
import SearchResults from '@/components/SearchResults';
import AccessAdmin from '@/components/AccessAdmin';
import GoogleAuthBox from '@/components/GoogleAuthBox';
import { FIELD_VIEWS, useRole } from '@/lib/useRole';

type ViewKey =
  | 'main'
  | 'ledgers'
  | 'tbm'
  | 'nearmiss'
  | 'health-general'
  | 'health-special'
  | 'health-followup'
  | 'edu-supervisor'
  | 'edu-chemical'
  | 'edu-yncc'
  | 'annual-plan'
  | 'card'
  | 'yncc-vehicle'
  | 'gas-meter'
  | 'vehicle-service'
  | 'inventory'
  | 'safety-stock'
  | 'equipment-check'
  | 'labor-roster'
  | 'extinguisher'
  | 'risk-assess'
  | 'people'
  | 'access'
  | 'data'
  | 'search';

/**
 * 위험성평가 — 따로 만든 웹앱으로 연결한다.
 *
 * 이 주소는 그 앱이 도는 PC에서만 열린다. 나중에 서버에 올리면 여기 한 줄만 바꾸면 된다.
 * (https 로 열린 대시보드에서 http://localhost 로 '새 탭 이동'하는 것은 브라우저가 막지 않는다
 *  — localhost 는 안전한 출처로 치기 때문이다.)
 */
const RISK_APP_URL = 'http://localhost:3300/';

/**
 * 다단계 메뉴 노드 — 대분류(중분류(소분류…))
 *
 * 시안 C 구성에서 1단(대분류)은 누르는 버튼이 아니라 구획 제목이 된다.
 * 그래서 아이콘은 '메인'에만 남는다 — 나머지 항목은 글자만 쓴다
 * (구획 제목에는 아이콘을 넣을 자리가 없고, 2단 항목들은 원래부터 글자뿐이라
 *  일부에만 아이콘이 붙으면 줄이 들쭉날쭉해진다).
 */
interface MenuNode {
  key?: ViewKey;
  label: string;
  icon?: IconName;
  /** 바깥 사이트로 나가는 항목 — key 대신 이걸 쓰면 새 탭으로 연다 */
  href?: string;
  wip?: boolean;
  /** 오른쪽에 표시할 알림 숫자 (권한허용의 대기 건수) */
  badge?: number;
  children?: MenuNode[];
}

const MENU: MenuNode[] = [
  { key: 'main', label: '메인', icon: 'home' },
  {
    label: '안전관리',
    children: [
      { key: 'tbm', label: 'TBM일지' },
      { key: 'nearmiss', label: '아차사고' },
    ],
  },
  {
    label: '공무관리',
    children: [
      { key: 'annual-plan', label: '공무연간계획' },
      {
        label: '건강검진',
        children: [
          { key: 'health-general', label: '일반검진' },
          { key: 'health-special', label: '특수검진' },
          { key: 'health-followup', label: '유소견자 관리' },
        ],
      },
      {
        label: '안전교육',
        children: [
          { key: 'edu-supervisor', label: '관리감독자' },
          { key: 'edu-chemical', label: '유해화학물질' },
          { key: 'edu-yncc', label: 'YNCC출입' },
        ],
      },
      {
        label: '출입신청',
        children: [
          { key: 'card', label: 'LG 상시카드&차량' },
          { key: 'yncc-vehicle', label: 'YNCC차량' },
        ],
      },
      {
        label: '관리현황',
        children: [
          { key: 'gas-meter', label: '산소&가스측정기' },
          { key: 'vehicle-service', label: '차량점검내역' },
          { key: 'inventory', label: '통합재고관리' },
          { key: 'safety-stock', label: '안전용품관리' },
          { key: 'equipment-check', label: '장비점검' },
          { key: 'extinguisher', label: '소화기관리' },
        ],
      },
      { key: 'labor-roster', label: '인력관리' },
    ],
  },
  { key: 'people', label: '작업인원관리' },
  { label: '위험성평가', href: RISK_APP_URL },
];

/** 허용된 화면만 남긴다 — 현장 계정·열람 전용 계정 공용 */
function limitMenu(nodes: MenuNode[], allowed: string[]): MenuNode[] {
  const out: MenuNode[] = [];
  for (const n of nodes) {
    if (n.children) {
      const kids = limitMenu(n.children, allowed);
      if (kids.length) out.push({ ...n, children: kids });
    } else if (n.key && allowed.includes(n.key)) {
      out.push(n);
    }
  }
  return out;
}

/** 노드(트리)에 해당 뷰가 포함되는가 */
function hasView(node: MenuNode, view: ViewKey): boolean {
  if (node.key === view) return true;
  return (node.children ?? []).some((c) => hasView(c, view));
}

/** 뷰의 전체 경로 라벨 (예: 공무관리 — 안전교육 — 유해화학물질) */
function findPath(nodes: MenuNode[], view: ViewKey): string[] | null {
  for (const n of nodes) {
    if (n.key === view) return [n.label];
    if (n.children) {
      const sub = findPath(n.children, view);
      if (sub) return [n.label, ...sub];
    }
  }
  return null;
}

/** 모든 말단(leaf) 노드 */
function leaves(nodes: MenuNode[]): MenuNode[] {
  return nodes.flatMap((n) => (n.children ? leaves(n.children) : [n]));
}

/* 메뉴 컴포넌트는 모듈 레벨로 정의 — Page 리렌더(시계 등)에도 펼침 상태가 유지된다 */

/** 사이드바 메뉴 노드 (대·중·소분류 아코디언) */
function SideNode({
  node,
  depth,
  view,
  go,
}: {
  node: MenuNode;
  depth: number;
  view: ViewKey;
  go: (k: ViewKey) => void;
}) {
  const containsActive = hasView(node, view);
  const [open, setOpen] = useState(containsActive);

  // 바깥 사이트로 나가는 항목 — 새 탭으로 열어 대시보드는 그대로 둔다
  if (node.href) {
    return (
      <a
        href={node.href}
        target="_blank"
        rel="noreferrer"
        className="side-link"
        style={{ paddingLeft: `${0.7 + depth * 0.75}rem` }}
      >
        <span className="truncate">{node.label}</span>
        <span aria-hidden className="ml-auto shrink-0 text-slate-400">
          <LineIcon name="external" size={13} />
        </span>
        <span className="sr-only">(새 탭에서 열림)</span>
      </a>
    );
  }

  if (!node.children) {
    const active = node.key ? view === node.key : false;
    return (
      <button
        onClick={() => node.key && go(node.key)}
        className={`side-link ${active ? 'side-link--on' : ''}`}
        style={{ paddingLeft: `${0.7 + depth * 0.75}rem` }}
      >
        <span className="truncate">{node.label}</span>
        {node.badge != null && node.badge > 0 && (
          <span
            aria-label={`처리할 신청 ${node.badge}건`}
            className="ml-auto shrink-0 rounded-full bg-red-500 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-[0_4px_10px_-4px_rgba(190,52,85,0.9)]"
          >
            {node.badge}
          </span>
        )}
        {node.wip && <span className="ml-auto shrink-0 text-[9px] font-normal text-slate-400">예정</span>}
      </button>
    );
  }

  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className={`side-link ${containsActive && !open ? 'text-slate-800' : ''}`}
        style={{ paddingLeft: `${0.7 + depth * 0.75}rem` }}
        aria-expanded={open}
      >
        <span className="truncate">{node.label}</span>
        <span
          aria-hidden
          className={`ml-auto shrink-0 text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}
        >
          <LineIcon name="chevron" size={13} strokeWidth={2} />
        </span>
      </button>
      {open && (
        <div className="ml-4 mt-0.5 space-y-0.5 border-l border-slate-200 pl-1">
          {node.children.map((c) => (
            <SideNode key={c.key ?? c.label} node={c} depth={depth} view={view} go={go} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * 사이드바 구획 — 제목을 누르면 접힌다.
 *
 * 처음에는 펼쳐 두고, 접은 상태는 그대로 유지한다(화면을 옮겨도 멋대로 펴지 않는다).
 * 대신 접힌 구획 안에 지금 보고 있는 화면이 들어 있으면 제목 옆에 점을 찍어,
 * 내가 어디에 있는지 사라지지 않게 한다.
 */
function NavSection({
  label,
  items,
  view,
  go,
}: {
  label: string;
  items: MenuNode[];
  view: ViewKey;
  go: (k: ViewKey) => void;
}) {
  const [open, setOpen] = useState(true);
  const containsActive = items.some((n) => hasView(n, view));

  return (
    <section className="mt-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="side-cap">
        <span>{label}</span>
        {!open && containsActive && (
          <span
            aria-label="이 구획에 지금 보고 있는 화면이 있습니다"
            className="h-1.5 w-1.5 rounded-full bg-[color:var(--primary)]"
          />
        )}
        <span aria-hidden className={`ml-auto transition-transform ${open ? 'rotate-90' : ''}`}>
          <LineIcon name="chevron" size={11} strokeWidth={2.4} />
        </span>
      </button>
      {open && (
        <div className="space-y-0.5">
          {items.map((c) => (
            <SideNode key={c.key ?? c.label} node={c} depth={0} view={view} go={go} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * 사이드바 전체 — 시안 C 구성.
 *
 * 1단(대분류)을 아코디언 버튼이 아니라 구획 제목으로 눕히고, 그 아래에 2단 항목을
 * 바로 펼쳐 놓는다. 자주 쓰는 화면까지 두 번 누르지 않고 한 번에 닿는다.
 * 3단(건강검진 > 일반검진)은 실제로 세 단계이므로 그 자리만 아코디언으로 남긴다.
 * 대분류가 없는 1단 항목(작업인원관리·위험성평가·권한허용)은 '그 외'로 모은다.
 */
function NavSections({
  menu,
  view,
  go,
}: {
  menu: MenuNode[];
  view: ViewKey;
  go: (k: ViewKey) => void;
}) {
  const home = menu.find((m) => m.key === 'main');
  const groups = menu.filter((m) => (m.children?.length ?? 0) > 0);
  const loose = menu.filter((m) => !m.children && m.key !== 'main');

  return (
    <>
      {home && (
        <button
          onClick={() => go('main')}
          className={`side-link ${view === 'main' ? 'side-link--on' : ''}`}
          aria-current={view === 'main' ? 'page' : undefined}
        >
          <LineIcon name="home" size={15} />
          <span className="truncate">{home.label}</span>
        </button>
      )}

      {groups.map((g) => (
        <NavSection key={g.label} label={g.label} items={g.children!} view={view} go={go} />
      ))}

      {loose.length > 0 && <NavSection label="그 외" items={loose} view={view} go={go} />}
    </>
  );
}

export default function Page() {
  const [data, setData] = useState<SafetyData | null>(null);
  const [view, setView] = useState<ViewKey>('main');
  const session = useRole();
  const { role } = session;
  /** 현장 계정이면 쓸 수 있는 화면만 보여 준다 */
  const isField = role === 'field';
  /** 승인된 열람 전용 계정 — 지정된 메뉴만 보이고, 저장·삭제는 서버가 막는다 */
  const isViewer = role === 'viewer';
  const viewerMenus = session.menus ?? [];
  const [ready, setReady] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [clock, setClock] = useState('');
  const [today, setToday] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setData(loadData());
    setReady(true);
    // 앱 아이콘 바로가기(?view=tbm 등)로 열었을 때 해당 화면부터 보여 준다
    const wanted = new URLSearchParams(window.location.search).get('view');
    if (wanted && leaves(MENU).some((n) => n.key === wanted)) {
      setView(wanted as ViewKey);
    }
  }, []);

  // 쓸 수 없는 화면에 있으면 허용된 첫 화면으로 돌려보낸다
  useEffect(() => {
    if (isField && !FIELD_VIEWS.includes(view)) setView('tbm');
  }, [isField, view]);
  useEffect(() => {
    if (isViewer && view !== 'search' && !viewerMenus.includes(view)) {
      setView((viewerMenus[0] as ViewKey) ?? 'main');
    }
  }, [isViewer, viewerMenus, view]);

  // 헤더 라이브 시계
  useEffect(() => {
    const DOW = ['일', '월', '화', '수', '목', '금', '토'];
    const tick = () => {
      const d = new Date();
      const p = (n: number) => String(n).padStart(2, '0');
      setClock(`${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`);
      setToday(`${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} (${DOW[d.getDay()]})`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, []);

  const onLoaded = (d: SafetyData) => {
    saveData(d);
    setData(d);
    setView('main');
  };

  const hasLedgers =
    !!data && data.edu.length + data.insp.length + data.incidents.length + data.schedule.length > 0;
  // 관리대장은 데이터가 있을 때만 안전관리 하위에 노출
  const fullMenu: MenuNode[] = MENU.map((m) =>
    m.label === '안전관리' && hasLedgers
      ? { ...m, children: [...(m.children ?? []), { key: 'ledgers' as ViewKey, label: '관리대장' }] }
      : m,
  );
  // 권한허용은 관리자에게만 — 대기 건수를 배지로 알린다
  if (role === 'admin') {
    fullMenu.push({ key: 'access', label: '권한허용', badge: session.pendingCount });
  }
  // 현장 계정은 TBM일지·아차사고만, 열람 계정은 승인된 메뉴만
  const menu: MenuNode[] = isField
    ? limitMenu(fullMenu, FIELD_VIEWS)
    : isViewer
      ? limitMenu(fullMenu, viewerMenus)
      : fullMenu;

  const go = (key: ViewKey) => {
    setView(key);
    setNavOpen(false);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setQuery(q);
    setView('search');
    setNavOpen(false);
  };

  const viewPath = (v: ViewKey): string[] => {
    if (v === 'data') return ['데이터 관리'];
    if (v === 'ledgers') return ['안전관리', '관리대장'];
    if (v === 'search') return ['검색'];
    if (v === 'access') return ['권한허용'];
    return findPath(menu, v) ?? ['메인'];
  };
  const path = viewPath(view);

  /* ── 사이드바 본문 (데스크톱·모바일 공용) ─────────────────────
     로고·검색·계정은 전체폭 상단바로 올라갔으므로 여기엔 메뉴만 남는다.
     (모바일 드로어에서는 상단바가 가려지니 상호만 다시 얹는다)            */
  const sidebar = (
    <div className="flex h-full flex-col">
      <button
        onClick={() => go('main')}
        className="flex shrink-0 items-center gap-2.5 px-4 pb-3 pt-4 text-left lg:hidden"
      >
        <span
          aria-hidden
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 ring-1 ring-white"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-symbol.png" alt="" className="h-full w-full object-contain" />
        </span>
        <span className="truncate text-[14px] font-black tracking-tight text-slate-900">㈜신정개발</span>
      </button>

      {/* 메뉴 */}
      <nav aria-label="주요 메뉴" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pt-1">
        <NavSections menu={menu} view={view} go={go} />
      </nav>

      {/* 계정 · 데이터 */}
      <div className="shrink-0 space-y-2 border-t border-[color:var(--line)] p-3">
        <GoogleAuthBox session={session} />
        {!isField && !isViewer && (
          <button
            onClick={() => go('data')}
            className={`w-full rounded-xl px-3 py-2 text-xs font-semibold ${
              view === 'data'
                ? 'bg-[#1f3864] text-white'
                : 'border border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            데이터 관리
          </button>
        )}
      </div>
    </div>
  );

  const roleLabel = isField ? '현장 계정' : isViewer ? '열람 계정' : '관리자';
  const pending = session.pendingCount ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      {/* ── 전체폭 상단바 ─────────────────────────────────────
         시안 C의 뼈대: 상단바가 화면 전체를 가로지르고, 사이드바는 그 아래에 달린다. */}
      <header className="topbar sticky top-0 z-40 border-b border-[color:var(--line)] bg-[color:var(--bg)]/75 backdrop-blur-xl">
        <div className="flex items-center gap-3 px-4 py-2.5 lg:px-6">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="메뉴 열기"
            className="shrink-0 rounded-xl border border-slate-200 p-2 text-slate-500 lg:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          {/* 상호 */}
          <button onClick={() => go('main')} className="flex min-w-0 shrink-0 items-center gap-2.5 text-left">
            <span
              aria-hidden
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-[0_8px_20px_-8px_rgba(13,110,140,0.55)] ring-1 ring-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-symbol.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="hidden min-w-0 sm:block">
              <span className="block truncate text-[15px] font-black leading-tight tracking-tight text-slate-900">
                ㈜신정개발
              </span>
              <span className="block truncate text-[8.5px] font-bold tracking-[0.22em] text-[color:var(--primary-ink)]">
                SMART SAFETY PLATFORM
              </span>
            </span>
          </button>

          <span aria-hidden className="flex-1" />

          {/* 데이터 연결 상태 — 파일이 연결돼 있을 때만 조용히 표시 */}
          {ready && data && (
            <span
              className="hidden shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] text-slate-400 2xl:flex"
              title={`${data.fileName} · ${new Date(data.loadedAt).toLocaleString('ko-KR')} 불러옴`}
            >
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="max-w-40 truncate font-semibold text-slate-500">{data.fileName}</span>
            </span>
          )}

          {/* 날짜·시계 */}
          <div className="hidden shrink-0 text-right md:block">
            <p className="font-mono text-[10px] leading-tight text-slate-400">{today}</p>
            <p className="font-mono text-sm font-bold leading-tight text-slate-800">{clock}</p>
          </div>

          {/* 검색 — 유리 알약 */}
          <form onSubmit={submitSearch} className="glass-pill hidden items-center gap-2 lg:flex">
            <span aria-hidden className="text-slate-400">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-4.3-4.3" />
              </svg>
            </span>
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="이름 · 차량번호 · 키워드"
              aria-label="전체 검색"
              className="w-40 border-0 bg-transparent p-0 text-[13px] text-slate-700 outline-none placeholder:text-slate-400 xl:w-48"
            />
          </form>

          {/* 계정 */}
          {role === 'admin' ? (
            <button
              onClick={() => go('access')}
              title="권한허용"
              className="relative shrink-0 rounded-full bg-[#0f2440] px-4 py-2 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-10px_rgba(15,36,64,0.8)]"
            >
              관리자
              {pending > 0 && (
                <span
                  aria-label={`처리할 신청 ${pending}건`}
                  className="absolute -right-1.5 -top-1.5 rounded-full bg-[#be3455] px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-[0_4px_10px_-4px_rgba(190,52,85,0.9)]"
                >
                  {pending}
                </span>
              )}
            </button>
          ) : (
            <span className="shrink-0 rounded-full bg-[#0f2440] px-4 py-2 text-[12.5px] font-semibold text-white">
              {roleLabel}
            </span>
          )}
        </div>

        {/* 모바일 검색 */}
        <form onSubmit={submitSearch} className="relative px-4 pb-2.5 lg:hidden">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="이름·차량번호·키워드 전체 검색"
            aria-label="전체 검색"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-sm text-slate-700 placeholder:text-slate-300"
          />
          <button type="submit" aria-label="검색" className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-4.3-4.3" />
            </svg>
          </button>
        </form>
      </header>

      <div className="flex min-w-0 flex-1">
        {/* ── 사이드바 (데스크톱) ─────────────────────────────
           테두리도 면도 없는 '투명' 기둥 — 바탕의 낮빛이 그대로 비친다. */}
        <aside
          className="sticky hidden w-[248px] shrink-0 overflow-hidden lg:block xl:w-[262px]"
          style={{ top: 'var(--hdr)', height: 'calc(100vh - var(--hdr))' }}
        >
          {sidebar}
        </aside>

        {/* ── 사이드바 (모바일 드로어) ───────────────────────── */}
        {navOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              aria-label="메뉴 닫기"
              onClick={() => setNavOpen(false)}
              className="absolute inset-0 bg-[#0f2440]/45 backdrop-blur-sm"
            />
            <div className="absolute left-0 top-0 h-full w-64 border-r border-[color:var(--line)] bg-[color:var(--bg-soft)] shadow-2xl">
              {sidebar}
            </div>
          </div>
        )}

        {/* ── 본문 ──────────────────────────────────────────── */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main key={view === 'search' ? `search-${query}` : view} className="view-enter flex-1 p-4 lg:px-7 lg:py-6">
            {/* 화면 제목 — 시안 C처럼 제목은 상단바가 아니라 본문 머리에 둔다.
               메인은 숫자 카드가 바로 제목 노릇을 하므로 띄우지 않는다. */}
            {view !== 'main' && (
              <div className="mb-4 min-w-0">
                <p className="truncate text-[10.5px] font-bold tracking-[0.14em] text-[#6c83a3]">
                  {path.slice(0, -1).length > 0 ? path.slice(0, -1).join(' / ') : '대시보드'}
                </p>
                <h1 className="mt-0.5 flex items-center gap-2 truncate text-lg font-bold tracking-tight text-slate-900 md:text-xl">
                  {view === 'search' ? (
                    <>
                      검색{' '}
                      <span className="truncate text-base font-medium text-[color:var(--primary-ink)]">
                        &ldquo;{query}&rdquo;
                      </span>
                    </>
                  ) : (
                    path[path.length - 1]
                  )}
                </h1>
              </div>
            )}
          {!ready ? null : (
            <ScreenGuard view={view}>
              {view === 'main' && (
                <MainHome
                  data={data}
                  onOpenEducation={() => setView('edu-supervisor')}
                  onOpenWorkforce={() => setView('people')}
                  onOpenTbm={() => setView('tbm')}
                  onOpenNearMiss={() => setView('nearmiss')}
                />
              )}
              {view === 'ledgers' && (data ? <Ledgers data={data} /> : <NeedData onGo={() => setView('data')} />)}
              {view === 'tbm' && <TbmLog data={data} />}
              {view === 'nearmiss' && <NearMissReport />}
              {view === 'people' && <WorkforceLog data={data} />}
              {view === 'edu-supervisor' && <SupervisorSheet />}
              {view === 'edu-chemical' && <ChemicalAccess />}
              {view === 'edu-yncc' && <YnccWorkers />}
              {view === 'annual-plan' && <AnnualPlan />}
              {view === 'card' && <AccessPass />}
              {view === 'yncc-vehicle' && <YnccVehicles />}
              {view === 'risk-assess' && <RiskAssessment />}
              {view === 'search' && <SearchResults query={query} onNavigate={(v) => go(v as ViewKey)} />}
              {view === 'health-general' && <HealthCheckSheet kind="general" />}
              {view === 'health-special' && <HealthCheckSheet kind="special" />}
              {view === 'gas-meter' && <GasDetectorSheet />}
              {view === 'vehicle-service' && <VehicleCheckSheet />}
              {view === 'inventory' && <InventorySheet />}
              {view === 'safety-stock' && <SafetyStockSheet />}
              {view === 'equipment-check' && <EquipmentCheck />}
              {view === 'labor-roster' && <LaborRoster />}
              {view === 'extinguisher' && <FireExtinguisher />}
              {view === 'access' && <AccessAdmin onChanged={session.refresh} />}
              {view === 'health-followup' && <HealthFollowup />}
              {view === 'data' && (
                <div className="mx-auto max-w-2xl py-6">
                  <h2 className="mb-2 text-xl font-bold text-slate-800">안전관리 데이터 불러오기</h2>
                  <p className="mb-6 text-sm text-slate-500">
                    데이터 파일을 선택하면 위험성평가 현황을 한눈에 보여드립니다. 파일을 다시 선택하면 최신 내용으로
                    교체됩니다.
                  </p>
                  <FileDrop onLoaded={onLoaded} />
                  {data && (
                    <div className="mt-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                      <p className="text-sm text-slate-600">
                        현재 데이터: <b>{data.fileName}</b>
                        <span className="ml-2 text-xs text-slate-400">
                          {new Date(data.loadedAt).toLocaleString('ko-KR')} 불러옴 · 위험요인 {data.risks.length}건
                        </span>
                      </p>
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              '이 브라우저에 저장된 대시보드 데이터를 삭제할까요?\n(원본 파일은 영향을 받지 않습니다)',
                            )
                          ) {
                            clearData();
                            setData(null);
                          }
                        }}
                        className="shrink-0 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        데이터 삭제
                      </button>
                    </div>
                  )}
                </div>
              )}
            </ScreenGuard>
          )}
          </main>

          <footer className="px-6 py-4 text-center text-[11px] text-slate-400">
            데이터는 이 브라우저에서만 처리·보관되며 서버로 전송되지 않습니다.
          </footer>
        </div>
      </div>
    </div>
  );
}

function NeedData({ onGo }: { onGo: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-4xl">📂</p>
      <p className="mt-3 font-semibold text-slate-700">불러온 데이터가 없습니다</p>
      <p className="mt-1 text-sm text-slate-500">데이터 파일을 먼저 불러와 주세요.</p>
      <button
        onClick={onGo}
        className="mt-4 rounded-lg bg-[#1f3864] px-4 py-2 text-sm font-medium text-white hover:bg-[#2a4a80]"
      >
        데이터 관리로 이동
      </button>
    </div>
  );
}
