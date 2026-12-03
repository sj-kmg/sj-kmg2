/**
 * 선(line) 아이콘 — 이모지를 대신한다.
 *
 * 이모지는 기기마다 그림이 다르고(윈도우·안드로이드·아이폰이 전부 제각각),
 * 색을 맞출 수 없어 화면 톤이 깨진다. 그래서 같은 두께의 선 아이콘으로 통일한다.
 * 색은 `currentColor`를 따라가므로 글자색만 정하면 아이콘도 따라온다.
 */

export type IconName =
  | 'home'
  | 'shield'
  | 'folder'
  | 'users'
  | 'clipboard'
  | 'megaphone'
  | 'key'
  | 'building'
  | 'bolt'
  | 'calendar'
  | 'chart'
  | 'cloud'
  | 'cap'
  | 'bell'
  | 'alert'
  | 'chevron'
  | 'external';

/** 각 아이콘의 선 그림 — viewBox 24×24, 선 굵기는 공통 */
const PATHS: Record<IconName, React.ReactNode> = {
  home: (
    <>
      <path d="M4 11l8-7 8 7" />
      <path d="M6 10v9h12v-9" />
    </>
  ),
  shield: <path d="M12 3l7.5 3.6v5.2c0 4.3-3 7.7-7.5 9.2-4.5-1.5-7.5-4.9-7.5-9.2V6.6L12 3z" />,
  folder: (
    <>
      <path d="M3.5 7.5h5l2 2.5h10v9.5h-17z" />
      <path d="M3.5 7.5v-2.5h4.5l1.6 2.5" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 20c0-3.2 2.5-5.3 5.5-5.3s5.5 2.1 5.5 5.3" />
      <path d="M16 11.4a3 3 0 0 0 0-5.8" />
      <path d="M17.2 20c0-2.5-.8-4.2-2.2-5.1" />
    </>
  ),
  clipboard: (
    <>
      <path d="M9 4.5h6v2.5H9z" />
      <path d="M9 5.7H6.5v14.8h11V5.7H15" />
      <path d="M9.2 11.5h5.6M9.2 15.2h3.6" />
    </>
  ),
  megaphone: (
    <>
      <path d="M4 10.5v3l11 4.5V6z" />
      <path d="M15 9.2a2.8 2.8 0 0 1 0 5.6" />
      <path d="M7 14.2V19h2.6v-3.9" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="12" r="3.4" />
      <path d="M11.4 12H20" />
      <path d="M17 12v3M14 12v2.3" />
    </>
  ),
  building: (
    <>
      <path d="M4.5 20V8.5l6-3.5v15" />
      <path d="M10.5 11h6.5v9" />
      <path d="M3 20h18" />
      <path d="M7.2 11.5v.01M7.2 15v.01M13.6 14.5v.01" />
    </>
  ),
  bolt: <path d="M13.2 3L6 13.4h4.6L10.2 21l7.3-10.6h-4.7z" />,
  calendar: (
    <>
      <path d="M4.5 6.5h15v13h-15z" />
      <path d="M4.5 10.6h15" />
      <path d="M8.6 4.3v3.4M15.4 4.3v3.4" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.2V4.8" />
      <path d="M4 19.2h15.5" />
      <path d="M7.2 16.2v-4M11.2 16.2V8.4M15.2 16.2v-6" />
    </>
  ),
  cloud: (
    <>
      <circle cx="9" cy="8.8" r="3" />
      <path d="M9 3.6v1M9 13v1M4.6 8.8h-1M14.4 8.8h-1M5.9 5.7l-.7-.7M12.8 5.7l.7-.7" />
      <path d="M10.6 19.4h6.8a2.6 2.6 0 0 0 .3-5.2 3.9 3.9 0 0 0-7.4-1 2.9 2.9 0 0 0 .3 6.2z" />
    </>
  ),
  cap: (
    <>
      <path d="M3 9.6L12 5.4l9 4.2-9 4.2z" />
      <path d="M7.2 11.6v4.2c0 1.4 2.2 2.4 4.8 2.4s4.8-1 4.8-2.4v-4.2" />
    </>
  ),
  bell: (
    <>
      <path d="M6.8 17h10.4l-1.4-2.2V11a3.9 3.9 0 0 0-7.6 0v3.8z" />
      <path d="M10.2 17a1.9 1.9 0 0 0 3.6 0" />
      <path d="M12 7.1V5.4" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.2l8.2 14.6H3.8z" />
      <path d="M12 10v3.6" />
      <path d="M12 16.4v.01" />
    </>
  ),
  chevron: <path d="M9.5 6l6 6-6 6" />,
  /* 바깥 사이트로 나가는 링크 — 상자 밖으로 나가는 화살표 */
  external: (
    <>
      <path d="M13.5 5H19v5.5" />
      <path d="M19 5l-7.4 7.4" />
      <path d="M17.6 14.2v4.3H5.5V6.4h4.3" />
    </>
  ),
};

/** 아이콘 하나. 글자색을 따라가므로 부모의 text-* 만 정하면 된다. */
export default function LineIcon({
  name,
  size = 16,
  className = '',
  strokeWidth = 1.7,
}: {
  name: IconName;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {PATHS[name]}
    </svg>
  );
}
