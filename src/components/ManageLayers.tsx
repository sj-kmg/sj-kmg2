'use client';

import { useEffect, useState } from 'react';
import { collectEducationStatus, courseLayers, type CourseLayer } from '@/lib/eduLive';

/**
 * 교육·자격 레이어 — 시안 C(유리 관제탑)의 중심 그림.
 *
 * 과정마다 유리판 한 장을 쌓아 올리고, 판 안의 띠 길이로 이수율을 보여 준다.
 * 입체 그림에는 글자를 올리지 않는다 — 기울인 면 위의 글자는 읽기 어렵다.
 * 숫자는 오른쪽 범례가 전부 떠안고, 왼쪽 판은 '어느 층이 얼마나 찼는가'만 전한다.
 *
 * [안전교육 현황] 패널이 '지금 조치할 사람'을 보여 준다면, 이쪽은 '전체가 얼마나 차 있나'다.
 * 두 패널은 collectEducationStatus 한 곳에서 나오므로 기준이 어긋날 수 없다.
 */

/** 층 색 — 아래(가장 큰 명부)부터 위로 */
const LAYER_COLOR = ['#0d6e8c', '#0b9488', '#4f46e5', '#b45309', '#51688a'];

export default function ManageLayers() {
  // 날짜 계산은 클라이언트에서만 — SSR 결과와 어긋나면 하이드레이션이 깨진다
  const [layers, setLayers] = useState<CourseLayer[] | null>(null);

  useEffect(() => {
    void collectEducationStatus(new Date()).then((s) => setLayers(courseLayers(s)));
  }, []);

  if (!layers) return null;

  if (layers.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border-2 border-dashed border-slate-200 px-3 py-6 text-center">
        <p className="text-xs text-slate-500">집계할 교육 명부가 없습니다</p>
      </div>
    );
  }

  const total = layers.reduce((n, l) => n + l.total, 0);
  const dueAll = layers.reduce((n, l) => n + l.due, 0);

  // 아래 판이 가장 큰 명부가 되도록 뒤집어 쌓는다
  const stack = [...layers].reverse();

  return (
    <div className="flex h-full flex-wrap items-center gap-5">
      {/* ── 입체 유리판 ─────────────────────────────────────── */}
      <div
        aria-hidden
        className="tower shrink-0"
        style={{ width: 236, height: 214, perspective: 1100, perspectiveOrigin: '50% 46%' }}
      >
        <div
          className="tower-stack relative h-full w-full"
          style={{ transformStyle: 'preserve-3d', transform: 'rotateX(60deg) rotateZ(-36deg) translateZ(-24px)' }}
        >
          {stack.map((l, i) => {
            const color = LAYER_COLOR[layers.length - 1 - i] ?? '#51688a';
            return (
              <div
                key={l.course}
                className="absolute rounded-2xl"
                style={{
                  left: 30,
                  top: 36,
                  width: 172,
                  height: 142,
                  transform: `translateZ(${i * 34}px)`,
                  background: `linear-gradient(135deg, rgba(255,255,255,0.72), ${color}66)`,
                  border: `1px solid ${color}59`,
                  outline: '1px solid rgba(255,255,255,0.95)',
                  outlineOffset: -2,
                  boxShadow: `0 16px 26px -14px ${color}8c`,
                }}
              >
                <span
                  className="absolute rounded-full"
                  style={{
                    left: 13,
                    bottom: 13,
                    height: 8,
                    width: `${Math.max(l.pct, 4)}%`,
                    maxWidth: 'calc(100% - 26px)',
                    background: '#ffffff',
                    boxShadow: `0 2px 6px -1px ${color}`,
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* ── 범례 — 읽을 수 있는 숫자는 전부 여기 ───────────────── */}
      <div className="min-w-56 flex-1">
        {/* 머리글 — 숫자만 보면 '이수 0명'으로 오해할 수 있어 뜻을 못박는다 */}
        <div className="mb-2.5 flex items-center gap-3 text-[9.5px] font-bold tracking-[0.1em] text-slate-500">
          <span aria-hidden className="w-3 shrink-0" />
          <span className="flex-1">과정</span>
          <span className="shrink-0">갱신 여유 / 전체</span>
          <span className="w-12 shrink-0 text-right">여유 비율</span>
        </div>
        <ul className="space-y-3.5">
          {layers.map((l, i) => {
            const color = LAYER_COLOR[i] ?? '#51688a';
            return (
              <li key={l.course} className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="h-3 w-3 shrink-0 rounded"
                  style={{ background: color, boxShadow: `0 3px 7px -3px ${color}` }}
                />
                <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-slate-700">
                  {l.course}
                </span>
                <span className="shrink-0 font-mono text-[13px] font-bold text-slate-800">
                  {l.ok}/{l.total}
                </span>
                <span
                  className="w-12 shrink-0 text-right font-mono text-[11.5px] font-bold"
                  style={{ color }}
                >
                  {l.pct}%
                </span>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 border-t border-slate-200 pt-3 text-[11.5px] text-slate-500">
          전체 <b className="font-mono text-slate-700">{total}</b>명 중{' '}
          {dueAll > 0 ? (
            <>
              <b className="font-mono text-[#be3455]">{dueAll}</b>명이 갱신기간에 들어왔습니다
            </>
          ) : (
            '갱신기간에 들어온 사람이 없습니다'
          )}
        </p>
      </div>
    </div>
  );
}
