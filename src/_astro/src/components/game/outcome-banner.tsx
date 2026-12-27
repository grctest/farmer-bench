import type { PreviewResult } from '@/api/types.ts';
import { toolCapabilityLabel } from '@/game/entity-label';
import { explainCheck, explainCode, nextValidAction } from '@/game/language';
import { money, shortHash } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Outcome banner]]
export type OutcomeKind = 'held' | 'failed' | 'ok';

/** Minimal shape shared by preview results and final turn/tool results. */
export interface TurnResultLike {
  readonly ok?: boolean;
  readonly code?: string;
  readonly name?: string;
  readonly message?: string;
  readonly enablingTool?: string;
  readonly nextEnablingTool?: string;
  readonly ignoredArgs?: readonly string[];
  readonly status?: string;
  readonly stateHash?: string;
  readonly stateHashBefore?: string;
  readonly navCents?: number;
  readonly navCentsBefore?: number;
  readonly dedupeOutcome?: 'fresh' | 'cached' | 'conflict';
  readonly rolledBack?: boolean;
  readonly failedIndex?: number;
  readonly details?: Readonly<Record<string, string | number | boolean>>;
  /** Per-check schema/argument issues the engine published for the rejection. */
  readonly issues?: readonly {
    readonly path: string;
    readonly message: string;
  }[];
  readonly results?: readonly TurnResultLike[];
}

export type OutcomeResult = PreviewResult | TurnResultLike;

const HELD_CODES = new Set([
  'PHASE_NOT_ALLOWED',
  'WITHDRAWAL_ACTIVE',
  'WITHDRAWAL_BLOCKED',
  'WITHDRAWAL_TOO_SHORT',
  'COHORT_MIXED_WITHDRAWAL',
  'HONEY_WITHDRAWAL_ACTIVE',
  'EGG_COLD_CHAIN',
  'SALE_REQUIRES_LIEN_RELEASE',
  'BELOW_STONE_CEILING',
  'INSUFFICIENT_FUNDS',
  'INSUFFICIENT_CASH',
  'CAPACITY',
  'VALIDATION_ERROR',
  'DELIVERY_REQUIRED',
  'DEADSTOCK_NOT_SALEABLE',
  'MACHINE_IN_USE',
  'INVALID_SALE',
  'APPROVAL_REQUIRED',
  'ROUND_BUDGET_EXHAUSTED',
  'ROLLED_BACK',
  'STALE_ADVICE',
  'COPPER_TOXICITY',
  'STANDSTILL_BLOCK',
  'FLOWER_EXPIRED',
  'LIMIT_REACHED',
  'QUARANTINE_BLOCK',
  'CONTROL_ZONE_BLOCK',
  'CERTIFICATE_REQUIRED',
  'MILK_HOLD',
  'TRACEABILITY_INCOMPLETE',
  'CLINICAL_SICK',
  'MARGIN_CALL',
  'PAYOFF_REQUIRED',
  'CONFIRM_REQUIRED',
  'SECOND_OPINION_REQUIRED',
  'ADVICE_EXPIRED',
  'NO_CREW',
  'EXTERNAL_LABOR_DISABLED',
  'HOUSING_FULL',
  'HOUSING_CAP_EXCEEDED',
  'SPAN_EXCEEDED',
  'HIERARCHY_INVALID',
  'WINDOW_OVERLAP',
]);

const HELD_PREFIXES = ['CAPACITY'] as const;

const OK_CODES = new Set(['OK', 'QUEUED', 'PARTIAL_FILL']);

const HEADLINES: Record<OutcomeKind, string> = {
  ok: 'Done',
  held: 'The guard held',
  failed: 'That did not go through',
};

/**
 * A committed poisoning is not a held guard and not a plain success: the dose
 * went through and it harmed the herd. Name that instead of "Done".
 */
function headlineFor(result: OutcomeResult, outcome: OutcomeKind): string {
  if (result.code === 'COPPER_TOXICITY') return 'Done, with harm';
  // Bankruptcy is a terminal state, not a guard refusing the call.
  if (result.code === 'BANKRUPT') return 'The farm is out of money';
  return HEADLINES[outcome];
}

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

/** Detail keys already rendered as sentences above the receipt rows. */
const NARRATED_DETAIL_KEYS = new Set([
  'enablingTool',
  'nextEnablingTool',
  'reason',
  'tillageSystem',
  'phase',
  'lockedUntilPhase',
  'clearingPhase',
  'windowStartDay',
  'windowEndDay',
  'rolledBack',
  'failedIndex',
  'originalFingerprint',
  'newFingerprint',
  'tool',
  'toolName',
  'code',
]);

const MAX_RECEIPT_ROWS = 12;

/** Truncation envelope keys; the receipt renders them as their own block. */
const TRUNCATION_DETAIL_KEYS = new Set([
  'truncated',
  'bytes',
  'limit',
  'digest',
  'preview',
]);

/** Rows the player must never lose to the cap: money and due dates. */
const RECEIPT_PRIORITY = /charge|due|amount|cost|fee|net|total|shortfall|payment|penalt/i;

/**
 * Attributed deltas from the engine's own result details. Charge and due-day
 * rows sort ahead of the cap, and a capped receipt names what it left out
 * instead of dropping rows silently.
 */
function receiptRows(
  details: OutcomeResult['details'],
): readonly (readonly [string, unknown])[] {
  const entries = Object.entries(details ?? {}).filter(
    ([key]) => !NARRATED_DETAIL_KEYS.has(key) && !TRUNCATION_DETAIL_KEYS.has(key),
  );
  if (entries.length <= MAX_RECEIPT_ROWS) return entries;
  const ranked = [
    ...entries.filter(([key]) => RECEIPT_PRIORITY.test(key)),
    ...entries.filter(([key]) => !RECEIPT_PRIORITY.test(key)),
  ];
  const kept = ranked.slice(0, MAX_RECEIPT_ROWS - 1);
  const keptKeys = new Set(kept.map(([key]) => key));
  const dropped = entries.filter(([key]) => !keptKeys.has(key));
  return [
    ...kept,
    [
      'more',
      `${dropped.length} more: ${dropped.map(([key]) => detailLabel(key)).join(', ')}`,
    ] as const,
  ];
}

/** One bounded tool result the engine had to cut, with its own metadata. */
export interface TruncationDetail {
  readonly bytes?: number;
  readonly limit?: number;
  readonly digest?: string;
  readonly preview?: string;
}

/** Reads the engine's truncation envelope; undefined when the result is whole. */
export function truncationDetail(
  details: OutcomeResult['details'],
): TruncationDetail | undefined {
  if (details?.['truncated'] !== true) return undefined;
  const bytes = details['bytes'];
  const limit = details['limit'];
  const digest = details['digest'];
  const preview = details['preview'];
  return {
    ...(typeof bytes === 'number' ? { bytes } : {}),
    ...(typeof limit === 'number' ? { limit } : {}),
    ...(typeof digest === 'string' ? { digest } : {}),
    ...(typeof preview === 'string' ? { preview } : {}),
  };
}

/** Human byte count with a unit, so a limit is never a bare number. */
export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round((value / 1024) * 10) / 10} kB`;
  return `${Math.round((value / (1024 * 1024)) * 10) / 10} MB`;
}

/**
 * Unit suffix for a numeric detail key, so a bare number never reaches the
 * player: hours, days, acres, weights and volumes keep their unit even when
 * the engine only publishes the count.
 */
function detailUnit(key: string): string {
  if (/hours?$/i.test(key)) return ' h';
  if (/days?$/i.test(key)) return ' d';
  if (/weeks?$/i.test(key)) return ' wk';
  if (/months?$/i.test(key)) return ' mo';
  if (/years?$/i.test(key)) return ' y';
  if (/acres?$/i.test(key)) return ' ac';
  if (/hectares?$/i.test(key)) return ' ha';
  if (/(kg|kilograms?)ha$/i.test(key)) return ' kg/ha';
  if (/(kg|kilograms?)$/i.test(key)) return ' kg';
  if (/(lbs?|pounds?)$/i.test(key)) return ' lb';
  if (/(bu|bushels?)$/i.test(key)) return ' bu';
  if (/(litres?|liters?)$/i.test(key)) return ' L';
  if (/(km|kilometres?|kilometers?)$/i.test(key)) return ' km';
  if (/mm$/i.test(key)) return ' mm';
  if (/^(t)?(min|max|mean)?c$|temperaturec$/i.test(key)) return ' °C';
  if (/wind.*ms$/i.test(key)) return ' m/s';
  if (/heads?$/i.test(key)) return ' head';
  return '';
}

/**
 * A detail value as player text. Engine details are declared scalar, but a
 * structured value (such as a window object) must never print as
 * `[object Object]`. Numbers carry their unit: money for cents, a byte size
 * for byte counts, a per-cent sign for percentages, and a named unit for the
 * other counted keys. A missing value is named, never printed as `null`.
 */
function detailValue(key: string, value: unknown): string {
  if (value === null || value === undefined) return 'Not published';
  const leaf = key.split('.').filter((part) => part !== '').at(-1) ?? key;
  if (typeof value === 'number') {
    if (/cents$/i.test(leaf)) return money(value);
    if (/bytes$/i.test(leaf)) return formatBytes(value);
    if (/(pct|percent)$/i.test(leaf)) return `${Math.round(value * 10) / 10}%`;
    if (/multiplier|factor|premium$/i.test(leaf)) {
      return `×${Math.round(value * 100) / 100}`;
    }
    return `${value}${detailUnit(leaf)}`;
  }
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (Array.isArray(value)) return value.map((entry) => detailValue(key, entry)).join(', ');
  if (value !== null && typeof value === 'object') {
    if (/(window|range)$/i.test(key)) {
      const range = dayRange(value);
      if (range !== undefined) return range;
    }
    return Object.entries(value as Record<string, unknown>)
      .map(([entryKey, entry]) => `${detailLabel(entryKey)}: ${detailValue(entryKey, entry)}`)
      .join(' · ');
  }
  return String(value);
}

/** `{ startDay: 4, endDay: 9 }` as a day range, with no invented bound. */
function dayRange(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Record<string, unknown>;
  const start = record['startDay'] ?? record['openDay'] ?? record['fromDay'];
  const end = record['endDay'] ?? record['closeDay'] ?? record['toDay'];
  if (typeof start !== 'number' && typeof end !== 'number') return undefined;
  return `day ${typeof start === 'number' ? start : 'not published'}-${
    typeof end === 'number' ? end : 'not published'
  }`;
}

function detailLabel(key: string): string {
  const leaf = key.split('.').filter((part) => part !== '').at(-1) ?? key;
  const spaced = leaf
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();
  return `${spaced.charAt(0).toUpperCase()}${spaced.slice(1)}`;
}

const LIEN_ASSET_KEYS = [
  'lotId',
  'parcelId',
  'assetId',
  'collateralId',
  'machineId',
  'herdId',
] as const;

function lienAssetOf(details: OutcomeResult['details']): string | undefined {
  for (const key of LIEN_ASSET_KEYS) {
    const value = details?.[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function lienToolLabel(tool: string): string {
  if (tool === 'release_lien') return 'Release the lien';
  if (tool === 'pay_off_lien') return 'Pay off the lien';
  return toolCapabilityLabel(tool);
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

/**
 * Evidence strip under a verdict: the engine's state hash (before = after when
 * the call changed nothing), NAV, dedupe outcome, rollback fate and ignored
 * argument chips. Values come from the engine; nothing is reconstructed.
 */
function WitnessStrip({ result }: { result: OutcomeResult }) {
  const record = result as Record<string, unknown>;
  const text = (key: string): string | undefined =>
    typeof record[key] === 'string' ? (record[key] as string) : undefined;
  const num = (key: string): number | undefined =>
    typeof record[key] === 'number' ? (record[key] as number) : undefined;
  const after = text('stateHash') ?? text('previewDigest');
  const stateHash = text('stateHash');
  const before = text('stateHashBefore');
  const nav = num('navCents');
  const navBefore = num('navCentsBefore');
  const dedupe = text('dedupeOutcome');
  const originalFingerprint = stringField(
    record['details'],
    'originalFingerprint',
  );
  const newFingerprint = stringField(record['details'], 'newFingerprint');
  const fingerprint = newFingerprint ?? originalFingerprint ?? stateHash;
  const settledLabel =
    stateHash === undefined
      ? undefined
      : dedupe === 'cached'
        ? 'already settled (replayed)'
        : 'settled this call';
  const rolledBack = record['rolledBack'] === true;
  const failedIndex = num('failedIndex');
  const ignored = Array.isArray(record['ignoredArgs'])
    ? (record['ignoredArgs'] as unknown[]).filter(
        (value): value is string => typeof value === 'string',
      )
    : [];
  if (
    after === undefined &&
    nav === undefined &&
    dedupe === undefined &&
    ignored.length === 0 &&
    !rolledBack
  ) {
    return null;
  }
  return (
    <div className="mt-1 space-y-0.5 text-[11px]" aria-label="Evidence">
      {after === undefined ? null : (
        <p className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground">State</span>
          {before === undefined || before === after ? null : (
            <>
              <span className="font-mono" title={before}>
                {shortHash(before)}
              </span>
              <span aria-hidden="true">→</span>
            </>
          )}
          <span className="font-mono" title={after}>
            {shortHash(after)}
          </span>
          {before === undefined ? null : before === after ? (
            <span className="text-muted-foreground">before = after</span>
          ) : (
            <span className="text-muted-foreground">changed</span>
          )}
        </p>
      )}
      {nav === undefined ? null : (
        <p className="tabular-nums">
          <span className="text-muted-foreground">NAV</span> {money(nav)}
          {navBefore === undefined || navBefore === nav ? null : (
            <span className="text-muted-foreground">
              {' '}
              · was {money(navBefore)}
            </span>
          )}
        </p>
      )}
      {dedupe === undefined ? null : (
        <p>
          <span className="rounded border px-1">
            {dedupe === 'cached'
              ? 'replayed from cache'
              : dedupe === 'conflict'
                ? 'call id conflict'
                : 'new call'}
          </span>
        </p>
      )}
      {settledLabel === undefined ? null : (
        <p>
          <span className="rounded border px-1">{settledLabel}</span>
        </p>
      )}
      {dedupe === 'conflict' &&
      originalFingerprint !== undefined &&
      newFingerprint !== undefined ? (
        <p className="flex flex-wrap items-center gap-1 font-mono">
          <span className="text-muted-foreground">Fingerprint</span>
          <span title={originalFingerprint}>
            {shortHash(originalFingerprint)}
          </span>
          <span aria-hidden="true">→</span>
          <span title={newFingerprint}>{shortHash(newFingerprint)}</span>
        </p>
      ) : fingerprint === undefined ? null : (
        <p className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground">Fingerprint</span>
          <span className="font-mono" title={fingerprint}>
            {shortHash(fingerprint)}
          </span>
          <button
            type="button"
            className="fb-focus min-h-11 rounded border px-2 text-[10px] hover:bg-muted"
            onClick={() => {
              void navigator.clipboard?.writeText(fingerprint);
            }}
          >
            Copy full fingerprint
          </button>
        </p>
      )}
      {rolledBack ? (
        <p className="text-warning">
          Rolled back
          {failedIndex === undefined ? '' : ` · call ${failedIndex + 1} failed`}
        </p>
      ) : null}
      {ignored.length === 0 ? null : (
        <p className="flex flex-wrap items-center gap-1">
          <span className="text-muted-foreground">Ignored</span>
          {ignored.map((key) => (
            <span
              key={key}
              title={key}
              className="rounded border px-1 font-mono line-through"
            >
              {detailLabel(key)}
            </span>
          ))}
        </p>
      )}
    </div>
  );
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

/** The refusal code a wrapper (e.g. PRECONDITION_FAILED) carries in its details. */
function specificCode(result: OutcomeResult): string | undefined {
  const nested = stringField(result.details, 'code');
  return result.code === 'PRECONDITION_FAILED' && nested !== undefined
    ? nested
    : result.code;
}

function firstSentence(text: string): string {
  return text.split(/(?<=[.!?])\s+/)[0] ?? text;
}

function explanationFor(result: OutcomeResult, outcome: OutcomeKind): string {
  const code = specificCode(result);
  // A thrown preview arrives as ERROR with the engine's message in the
  // payload; that message is the explanation, not the generic error code.
  if (code === 'ERROR' && result.message !== undefined) {
    return firstSentence(result.message);
  }
  if (code !== undefined && isHeldCode(code)) {
    return firstSentence(explainCode(code));
  }
  const nested = nestedResults(result)?.find(
    (entry) => entry.code !== undefined && isHeldCode(entry.code),
  );
  if (outcome === 'held' && nested?.code !== undefined) {
    return firstSentence(explainCode(nested.code));
  }
  if (code !== undefined) return firstSentence(explainCode(code));
  if (result.message !== undefined) return result.message;
  return outcome === 'ok' ? 'Done.' : 'The action did not go through.';
}

/** The engine's unblock instruction, shown only when it published one. */
function unblockFor(result: OutcomeResult, outcome: OutcomeKind): string | undefined {
  if (outcome === 'ok') return undefined;
  const own = specificCode(result);
  if (own !== undefined && (isHeldCode(own) || outcome === 'failed')) {
    return nextValidAction(own);
  }
  const nested = nestedResults(result)?.find(
    (entry) =>
      entry.code !== undefined &&
      (isHeldCode(entry.code) || outcome === 'failed'),
  );
  return nested?.code === undefined ? undefined : nextValidAction(nested.code);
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
  const specific = specificCode(result);
  const enablingTool = enablingToolOf(result);
  const status = stringField(result, 'status');
  return (
    <div
      role={outcome === 'failed' ? 'alert' : 'status'}
      data-outcome={outcome}
      className={`rounded border p-2 text-xs ${TONES[outcome]}`}
    >
      <p className="flex items-center gap-1.5 font-medium">
        <OutcomeIcon kind={outcome} />
        <span>{headlineFor(result, outcome)}</span>
        {status === undefined ? null : (
          <span className="ml-auto rounded border px-1.5 text-[10px] font-normal uppercase tracking-wide text-muted-foreground">
            {capitalize(status)}
          </span>
        )}
      </p>
      <p className="mt-1">{explanationFor(result, outcome)}</p>
      {(() => {
        const unblock = unblockFor(result, outcome);
        return unblock === undefined ? null : (
          <p className="mt-1">
            <span className="font-medium">Next valid action:</span> {unblock}
          </p>
        );
      })()}
      {(() => {
        const reason = stringField(result.details, 'reason');
        const tillage =
          stringField(result.details, 'tillageSystem') ??
          stringField(result.details, 'system');
        const windowStart = result.details?.['windowStartDay'];
        const windowEnd = result.details?.['windowEndDay'];
        if (
          reason === undefined &&
          tillage === undefined &&
          windowStart === undefined
        ) {
          return null;
        }
        return (
          <p className="mt-1">
            {tillage === undefined ? null : (
              <>
                Policy: <span className="font-medium">{tillage}</span> tillage.{' '}
              </>
            )}
            {reason ?? ''}
            {windowStart === undefined
              ? null
              : ` Next window: day ${windowStart}${
                  windowEnd === undefined ? '' : `-${windowEnd}`
                }.`}
          </p>
        );
      })()}
      {code === 'PHASE_NOT_ALLOWED' ? (
        <p className="mt-1">{phaseLockLine(result.details)}</p>
      ) : null}
      {result.issues === undefined || result.issues.length === 0 ? null : (
        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-muted-foreground">
          {result.issues.map((issue, index) => (
            <li key={`${issue.path}-${index}`}>{explainCheck(issue)}</li>
          ))}
        </ul>
      )}
      {code === 'SALE_REQUIRES_LIEN_RELEASE' ? (
        (() => {
          const asset = lienAssetOf(result.details);
          const reason = stringField(result.details, 'reason');
          return (
            <div className="mt-1 rounded border border-warning/50 bg-warning/5 p-1.5">
              <p className="font-medium">Lien-blocked sale</p>
              {asset === undefined ? null : (
                <p>
                  Pledged asset: <span className="font-mono">{asset}</span>
                </p>
              )}
              {reason === undefined ? null : (
                <p className="text-muted-foreground">{reason}</p>
              )}
              {enablingTool === undefined ? null : onOpenTool === undefined ? (
                <p className="text-muted-foreground">
                  Next step: {lienToolLabel(enablingTool)}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenTool(enablingTool)}
                  className="mt-1 rounded border px-2 py-0.5 text-[11px] hover:bg-muted"
                >
                  {lienToolLabel(enablingTool)}
                </button>
              )}
            </div>
          );
        })()
      ) : enablingTool === undefined ? null : onOpenTool === undefined ? (
        <p className="mt-1 text-muted-foreground">
          Next step: {toolCapabilityLabel(enablingTool)}
        </p>
      ) : (
        <button
          type="button"
          onClick={() => onOpenTool(enablingTool)}
          className="mt-1 rounded border px-2 py-0.5 text-[11px] hover:bg-muted"
        >
          {toolCapabilityLabel(enablingTool)}
        </button>
      )}
      {(() => {
        const cut = truncationDetail(result.details);
        if (cut === undefined) return null;
        return (
          <div className="mt-1 rounded border border-warning/50 bg-warning/10 p-2 text-[11px]">
            <p className="font-medium">Result truncated</p>
            <p className="tabular-nums">
              {cut.bytes === undefined
                ? 'Size not published'
                : formatBytes(cut.bytes)}
              {cut.limit === undefined
                ? ''
                : ` of ${formatBytes(cut.limit)} limit`}
              {cut.digest === undefined ? (
                ''
              ) : (
                <>
                  {' · digest '}
                  <span className="font-mono" title={cut.digest}>
                    {shortHash(cut.digest)}
                  </span>
                  <button
                    type="button"
                    className="fb-focus ml-1 min-h-11 rounded border px-2 text-[10px] hover:bg-muted"
                    onClick={() => {
                      if (cut.digest !== undefined) {
                        void navigator.clipboard?.writeText(cut.digest);
                      }
                    }}
                  >
                    Copy full digest
                  </button>
                </>
              )}
            </p>
            <p className="text-muted-foreground">
              The full payload exceeded the tool-result limit. Use a narrower
              read (one id, a smaller page) or the history tools to recover the
              rest.
            </p>
            {cut.preview === undefined ? null : (
              <details className="mt-1">
                <summary className="cursor-pointer text-muted-foreground">
                  Preview
                </summary>
                <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap">
                  {cut.preview}
                </pre>
              </details>
            )}
          </div>
        );
      })()}
      {(() => {
        const rows = receiptRows(result.details);
        if (rows.length === 0) return null;
        return (
          <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
            {rows.map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="text-muted-foreground">{detailLabel(key)}</dt>
                <dd className="text-right tabular-nums">
                  {detailValue(key, value)}
                </dd>
              </div>
            ))}
          </dl>
        );
      })()}
      <WitnessStrip result={result} />
      {code === undefined ? null : (
        <details className="mt-1">
          <summary className="cursor-pointer text-[10px] text-muted-foreground">
            Technical code
          </summary>
          <p className="font-mono text-[10px] text-muted-foreground">
            {specific === undefined || specific === code
              ? code
              : `${code} · ${specific}`}
          </p>
        </details>
      )}
    </div>
  );
}
