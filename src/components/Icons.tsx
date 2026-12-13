import type { SVGProps } from 'react';

/** Iconos propios (trazo 1.6, geometría simple) para no depender de emojis ni de un pack genérico. */
const P: Record<string, React.ReactNode> = {
  thermo: <><path d="M10 14.5V5a2 2 0 1 1 4 0v9.5a4 4 0 1 1-4 0Z" /><path d="M12 9v7" /></>,
  people: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19c.6-3 2.7-4.6 5.5-4.6s4.9 1.6 5.5 4.6" /><path d="M16 5.4a3 3 0 0 1 0 5.2M17.5 14.6c1.8.5 3 1.9 3.5 4.4" /></>,
  door: <><path d="M6 20V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v15" /><path d="M3.5 20h17" /><circle cx="13" cy="12.5" r=".8" fill="currentColor" /></>,
  bolt: <path d="m13 3-8 11h6l-1 7 8-11h-6l1-7Z" />,
  leaf: <><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" /><path d="M5 19c2-4 5-7 9-9" /></>,
  bell: <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />,
  download: <><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5" /><path d="M5 19.5h14" /></>,
  send: <><path d="m21 3-9.5 18-2.2-7.8L3 11 21 3Z" /><path d="m9.3 13.2 5.2-4.7" /></>,
  signal: <><path d="M5 18v-2M10 18v-5M15 18V9M20 18V5" /></>,
  snow: <><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2" /></>,
  flame: <path d="M12 21c4 0 6.5-2.6 6.5-6 0-3-2-4.6-3-7-1.8 1.4-2.6 2.8-3 4-.8-1.2-1-2.8-.5-5C9 8 5.5 11 5.5 15c0 3.4 2.5 6 6.5 6Z" />,
  radar: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12 18 6" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  trend: <><path d="M3.5 17 9 11.5l3.5 3.5 7-8" /><path d="M15 7h5v5" /></>,
  table: <><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M3.5 10h17M9.5 5v14" /></>,
  pulse: <path d="M3 12h4l2.5-6 4 12 2.5-6H21" />,
  sliders: <><path d="M5 7h9M18 7h1M5 17h1M10 17h9" /><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /></>,
  grid: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  play: <path d="m8 5 11 7-11 7V5Z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  doc: <><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20V3.5Z" /><path d="M14 3.5V8h4M9.5 12.5h5M9.5 16h5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7" /><path d="M6.5 7l.8 12.5h9.4L17.5 7M10 11v5M14 11v5" /></>,
  plug: <><path d="M9 3.5v5M15 3.5v5" /><path d="M6.5 8.5h11v3a5.5 5.5 0 0 1-11 0v-3Z" /><path d="M12 17v3.5" /></>,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2" /><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" /></>,
  wifi: <><path d="M3 9.5a14 14 0 0 1 18 0M6 13a9.5 9.5 0 0 1 12 0M9 16.5a5 5 0 0 1 6 0" /><circle cx="12" cy="19.5" r=".8" fill="currentColor" /></>,
};

export type IconName = keyof typeof P;

export function Icon({ name, size = 18, className, ...rest }: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, 'name'>) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" {...rest}>
      {P[name]}
    </svg>
  );
}

/** Marca: gota-hoja con onda térmica. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-label="EcoClima">
      <defs>
        <linearGradient id="lg" x1="6" y1="4" x2="42" y2="44"><stop stopColor="#5eead4" /><stop offset=".55" stopColor="#34d399" /><stop offset="1" stopColor="#a3e635" /></linearGradient>
      </defs>
      <rect x="1" y="1" width="46" height="46" rx="14" fill="rgb(var(--c-800))" stroke="rgb(var(--c-700))" />
      <path d="M12 33c0-11 7-17 21-18 0 12-7 18-17 18-1.4 0-2.9-.2-4-.5" stroke="url(#lg)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 33c3-5 7-9 13-12" stroke="url(#lg)" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 39.5c2.4-1.6 4.6-1.6 7 0s4.6 1.6 7 0 4.6-1.6 6 0" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" className="air" opacity=".9" />
    </svg>
  );
}
