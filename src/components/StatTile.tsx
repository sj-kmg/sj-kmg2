/**
 * 숫자 한 칸 — 유리 관제탑 테마.
 * .shadow-sm 이 전역에서 유리판 스킨을 입히고, .lift 로 마우스를 올리면 떠오른다.
 */
export default function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) {
  return (
    <div className="panel-lit lift rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p
        className="mt-1 font-mono text-3xl font-bold tracking-tight"
        style={{ color: accent ?? '#0f2440' }}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}
