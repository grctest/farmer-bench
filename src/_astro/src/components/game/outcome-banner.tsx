import type { PreviewResult } from '@/api/types.ts';
import { explainCode } from '@/game/language';

export type OutcomeKind = 'held' | 'failed' | 'ok';

/** Minimal shape shared by preview results and final turn/tool results. */
export interface TurnResultLike {
  readonly ok?: boolean;
  readonly code?: string;
  readonly name?: string;
  readonly message?: string;
  readonly enablingTool?: string;
  readonly nextEnablingTool?: string;
  readonly details?: Readonly<Record<string, string | number | boolean>>;
  readonly results?: readonly TurnResultLike[];
}

export type OutcomeResult = PreviewResult | TurnResultLike;

const HELD_CODES = new Set([
  'PHASE_NOT_ALLOWED',
  'WITHDRAWAL_ACTIVE',
  'SALE_REQUIRES_LIEN_RELEASE',
  'BELOW_STONE_CEILING',
  'INSUFFICIENT_FUNDS',
  'CAPACITY',
  'VALIDATION_ERROR',
]);

const HELD_PREFIXES = ['CAPACITY'] as const;

const OK_CODES = new Set(['OK', 'QUEUED', 'PARTIAL_FILL']);

const HEADLINES: Record<OutcomeKind, string> = {
  ok: 'Done',
  held: 'The guard held',
  failed: 'That did not go through',
};

const TONES: Record<OutcomeKind, string> = {
  ok: 'border-success/40 bg-success/10',
  held: 'border-warning/50 bg-warning/10',
  failed: 'border-destructive/40 bg-destructive/10',
};

const PHASE_WORDS = new Set([
  'morning',
  'afternoon',
  'evening',
  'night',
  'next phase',
]);

function isHeldCode(code: string): boolean {
  return (
    HELD_CODES.has(code) ||
    HELD_PREFIXES.some((prefix) => code.startsWith(prefix))
  );
}

/** Child results when the outcome is a turn result rather than a preview. */
function nestedResults(
  result: OutcomeResult,
): readonly OutcomeResult[] | undefined {
  return 'results' in result ? result.results : undefined;
}

/** Splits an outcome into held (expected guard), failed or ok. */
export function classifyOutcome(result: OutcomeResult): OutcomeKind {
  const code = result.code;
  if (code !== undefined && isHeldCode(code)) return 'held';
  const nested = nestedResults(result);
  if (nested !== undefined && nested.length > 0) {
    const kinds = nested.map(classifyOutcome);
    if (kinds.includes('failed')) return 'failed';
    if (kinds.includes('held')) return 'held';
    return result.ok === false ? 'failed' : 'ok';
  }
  if (result.ok === true) return 'ok';
  if (result.ok === false) return 'failed';
  if (code === undefined || OK_CODES.has(code)) return 'ok';
  return 'failed';
}

function stringField(value: unknown, key: string): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const entry = (value as Record<string, unknown>)[key];
  return typeof entry === 'string' && entry.length > 0 ? entry : undefined;
}

function enablingToolOf(result: OutcomeResult): string | undefined {
  return (
    stringField(result, 'enablingTool') ??
    stringField(result, 'nextEnablingTool') ??
    stringField(result.details, 'enablingTool') ??
    stringField(result.details, 'nextEnablingTool')
  );
}

function capitalize(value: string): string {
  const words = value.replace(/_/g, ' ');
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

function reopenText(opens: string): string {
  return PHASE_WORDS.has(opens)
    ? `Changes reopen in the ${opens}.`
    : `Changes reopen in ${opens}.`;
}

function phaseLockLine(details: OutcomeResult['details']): string {
  const phase = stringField(details, 'phase');
  const opens =
    stringField(details, 'lockedUntilPhase') ??
    stringField(details, 'clearingPhase');
  const closed =
    phase === undefined
      ? 'This phase is closed for changes.'
      : `${capitalize(phase)} is closed for changes.`;
  if (opens !== undefined) return `${closed} ${reopenText(opens)}`;
  if (phase === 'night') {
    return `${closed} Changes reopen in the morning.`;
  }
  return `${closed} Changes reopen in the next phase.`;
}

function OutcomeIcon({ kind }: { kind: OutcomeKind }) {
  if (kind === 'ok') {
    return (
      <svg
        aria-hidden="true"
        className="size-3.5 shrink-0"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 8.5 6.5 12 13 4.5" />
      </svg>
    );
  }
  if (kind === 'held') {
    return (
      <svg
        aria-hidden="true"
        className="size-3.5 shrink-0"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M8 1.5 13 3.5v4c0 3-2 5.5-5 7-3-1.5-5-4-5-7v-4Z" />
        <path d="M8 5.5v3" />
        <path d="M8 10.5h.01" />
      </svg>
    );
  }
  return (
    <svg
      aria-hidden="true"
      className="size-3.5 shrink-0"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="8" r="6" />
      <path d="m5.5 5.5 5 5m0-5-5 5" />
    </svg>
  );
}

function explanationFor(result: OutcomeResult, outcome: OutcomeKind): string {
  const code = result.code;
  if (code !== undefined && isHeldCode(code)) return explainCode(code);
  const nested = nestedResults(result)?.find(
    (entry) => entry.code !== undefined && isHeldCode(entry.code),
  );
  if (outcome === 'held' && nested?.code !== undefined) {
    return explainCode(nested.code);
  }
  if (code !== undefined) return explainCode(code);
  if (result.message !== undefined) return result.message;
  return outcome === 'ok' ? 'Done.' : 'The action did not go through.';
}

/**
 * One outcome, explained: headline first, then the plain sentence, an optional
 * next step and only then the raw code.
 */
export function OutcomeBanner({
  result,
  onOpenTool,
}: {
  result: OutcomeResult;
  onOpenTool?: (tool: string) => void;
}) {
  const outcome = classifyOutcome(result);
  const code = result.code;
  const enablingTool = enablingToolOf(result);
  return (
    <div
      role={outcome === 'failed' ? 'alert' : 'status'}
      data-outcome={outcome}
      className={`rounded border p-2 text-xs ${TONES[outcome]}`}
    >
      <p className="flex items-center gap-1.5 font-medium">
        <OutcomeIcon kind={outcome} />
        <span>{HEADLINES[outcome]}</span>
      </p>
      <p className="mt-1">{explanationFor(result, outcome)}</p>
      {code === 'PHASE_NOT_ALLOWED' ? (
        <p className="mt-1">{phaseLockLine(result.details)}</p>
      ) : null}
      {enablingTool === undefined ? null : onOpenTool === undefined ? (
        <p className="mt-1 text-muted-foreground">Next step: {enablingTool}</p>
      ) : (
        <button
          type="button"
          onClick={() => onOpenTool(enablingTool)}
          className="mt-1 rounded border px-2 py-0.5 text-[11px] hover:bg-muted"
        >
          Open {enablingTool}
        </button>
      )}
      {code === undefined ? null : (
        <p className="mt-1 font-mono text-[10px] text-muted-foreground">
          Code: {code}
        </p>
      )}
    </div>
  );
}
