import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Receipt celebration pieces]]
const MONOGRAM_TONES = [
  'bg-emerald-500/15 text-emerald-800',
  'bg-amber-500/15 text-amber-800',
  'bg-sky-500/15 text-sky-800',
  'bg-violet-500/15 text-violet-800',
  'bg-rose-500/15 text-rose-800',
] as const;

function initialsFor(name: string): string {
  const words = name
    .split(/[^a-zA-Z0-9]+/)
    .filter((word) => word.length > 0);
  const initials = words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
  return initials.length === 0 ? '?' : initials;
}

function toneFor(name: string): string {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) >>> 0;
  }
  return MONOGRAM_TONES[hash % MONOGRAM_TONES.length] ?? MONOGRAM_TONES[0];
}

/** Initials badge for a counterparty or product; the full name is beside it. */
export function Monogram({
  name,
  size = 'md',
}: {
  name: string;
  size?: 'sm' | 'md';
}) {
  return (
    <span
      aria-hidden="true"
      title={name}
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${
        size === 'sm' ? 'size-6 text-[10px]' : 'size-8 text-xs'
      } ${toneFor(name)}`}
    >
      {initialsFor(name)}
    </span>
  );
}

/**
 * A stamped wax seal for the receipt. The scalloped edge is a ring of dots so
 * it reads as a stamp at small sizes without an external asset.
 */
export function ReceiptSeal({ ok }: { ok: boolean }) {
  const dotCount = 16;
  const dots = Array.from({ length: dotCount }, (_, index) => {
    const angle = (index / dotCount) * Math.PI * 2;
    return {
      cx: 32 + Math.cos(angle) * 27,
      cy: 32 + Math.sin(angle) * 27,
    };
  });
  return (
    <svg
      viewBox="0 0 64 64"
      className={`size-14 shrink-0 rotate-[-8deg] ${
        ok ? 'text-success' : 'text-warning'
      }`}
      role="img"
      aria-label={ok ? 'Settled stamp' : 'Not settled stamp'}
    >
      {dots.map((dot, index) => (
        <circle
          key={index}
          cx={dot.cx}
          cy={dot.cy}
          r={3.2}
          fill="currentColor"
          opacity={0.25}
        />
      ))}
      <circle cx={32} cy={32} r={26} fill="currentColor" opacity={0.12} />
      <circle
        cx={32}
        cy={32}
        r={26}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <circle
        cx={32}
        cy={32}
        r={20.5}
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="2 3"
      />
      {ok ? (
        <path
          d="M22 32.5 L29 39.5 L43 24.5"
          fill="none"
          stroke="currentColor"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <>
          <path
            d="M32 20 V36"
            stroke="currentColor"
            strokeWidth={4}
            strokeLinecap="round"
          />
          <circle cx={32} cy={43} r={2.6} fill="currentColor" />
        </>
      )}
    </svg>
  );
}

/** One money line from the settled receipt details. */
export function MoneyLine({
  label,
  cents,
}: {
  label: string;
  cents: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{money(cents)}</dd>
    </div>
  );
}
