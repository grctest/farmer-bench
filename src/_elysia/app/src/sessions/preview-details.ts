import type { UnknownRecord } from 'type-fest';
import type { ToolPreviewPayload } from '../protocol.ts';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Preview and tools#Preview details]]
const LEGACY_LIMITS = {
  maxDepth: 4,
  maxKeys: 40,
  maxString: 200,
  maxArray: 3,
} as const;

// Named receipt views need the full line set for a line-for-line quote vs
// settlement comparison, so their cap is raised instead of silently cutting.
const NAMED_LIMITS = {
  maxDepth: 6,
  maxKeys: 120,
  maxString: 240,
  maxArray: 6,
} as const;

type Limits = typeof LEGACY_LIMITS | typeof NAMED_LIMITS;
type DetailValue = string | number | boolean;

/**
 * Canonical receipt fields. Each name maps to the engine keys that carry it,
 * in priority order. A named view lets the client compare a quote with its
 * settlement line-for-line instead of guessing from a flattened dotted key.
 */
const NAMED_FIELDS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  replantQuote: [
    'replantQuote',
    'replantQuoteCents',
    'replant.quoteCents',
    'replant.quote',
    // Real `REPLANT_REQUIRED` preview shape from replantEconomics().
    'replant.replantCostCentsPerAcre',
    'replantCostCentsPerAcre',
  ],
  bestNet: [
    'bestNet',
    'bestNetCents',
    'best.netCents',
    'bestNetOutcome',
    'replant.netBenefitCentsPerAcre',
    'netBenefitCentsPerAcre',
  ],
  capOutcome: [
    'capOutcome',
    'cappedOutcome',
    'cap.outcome',
    'capResult',
    'capCents',
    'cappedCents',
  ],
  replantRecommendation: [
    'replant.recommendation',
    'recommendation',
    'replant.feasible',
    'feasible',
  ],
  before: [
    'before',
    'beforeCents',
    'netBefore',
    'beforeNet',
    'navBeforeCents',
    'balanceBeforeCents',
  ],
  after: [
    'after',
    'afterCents',
    'netAfter',
    'afterNet',
    'navAfterCents',
    'balanceAfterCents',
  ],
  settled: ['settled', 'settledCents', 'settledNet', 'netSettled'],
  estimate: [
    'estimate',
    'estimateCents',
    'estimatedNet',
    'netEstimate',
    'estimatedValueCents',
  ],
  posted: ['posted', 'postedCents', 'postedNet', 'netPosted'],
  due: ['due', 'dueCents', 'amountDue', 'netDue'],
});

/**
 * Domain receipt views beyond the settlement quote set. They are published
 * under their canonical name when the engine sends one, but an absent one is
 * not listed in `notPublished`: a grain ticket is not missing "restored".
 */
const DOMAIN_NAMED_FIELDS: Readonly<Record<string, readonly string[]>> =
  Object.freeze({
    retained: ['kept', 'keptCents', 'retainedCents'],
    restored: ['restored', 'restoredPct', 'restoredCents'],
    gross: ['gross', 'grossCents', 'grossAmountCents'],
    quantity: [
      'quantity',
      'netQuantity',
      'quantitySold',
      'paidQuantity',
      'litres',
      'milkLitres',
    ],
    price: [
      'priceCents',
      'priceCentsPerUnit',
      'basePriceCents',
      'salePriceCents',
      'price',
    ],
    band: ['qualityBand', 'milkBand', 'gradeBand', 'band'],
  });

const ALL_NAMED_FIELDS: Readonly<Record<string, readonly string[]>> =
  Object.freeze({ ...NAMED_FIELDS, ...DOMAIN_NAMED_FIELDS });

const SEED_KEY = /seed/i;

function boundedString(value: string, limits: Limits): string {
  return value.length > limits.maxString
    ? `${value.slice(0, limits.maxString)}…`
    : value;
}

function isPrimitive(value: unknown): boolean {
  return value === null || typeof value !== 'object';
}

interface FlattenResult {
  readonly details: Record<string, DetailValue>;
  readonly truncated: boolean;
}

function flatten(value: unknown, limits: Limits): FlattenResult {
  const details: Record<string, DetailValue> = {};
  let truncated = false;
  const visit = (entry: unknown, key: string, depth: number): void => {
    if (Object.keys(details).length >= limits.maxKeys) {
      truncated = true;
      return;
    }
    if (entry === null || entry === undefined) return;
    if (SEED_KEY.test(key)) return;
    if (typeof entry === 'string') {
      details[key] = boundedString(entry, limits);
      return;
    }
    if (typeof entry === 'number') {
      if (Number.isFinite(entry)) details[key] = entry;
      return;
    }
    if (typeof entry === 'boolean') {
      details[key] = entry;
      return;
    }
    if (depth >= limits.maxDepth) return;
    if (Array.isArray(entry)) {
      if (entry.every(isPrimitive)) {
        details[`${key}.count`] = entry.length;
        return;
      }
      for (const [index, item] of entry.slice(0, limits.maxArray).entries()) {
        visit(item, `${key}.${index}`, depth + 1);
      }
      return;
    }
    if (typeof entry === 'object') {
      for (const [childKey, child] of Object.entries(entry as UnknownRecord)) {
        visit(child, `${key}.${childKey}`, depth + 1);
      }
    }
  };
  for (const [key, entry] of Object.entries(value)) visit(entry, key, 1);
  return { details, truncated };
}

/** Resolves one canonical field from the flattened dotted keys. */
function namedValue(
  keys: readonly string[],
  aliases: readonly string[],
): string | undefined {
  for (const alias of aliases) {
    if (keys.includes(alias)) return alias;
  }
  for (const alias of aliases) {
    const suffix = `.${alias}`;
    const match = keys.find((key) => key.endsWith(suffix));
    if (match !== undefined) return match;
  }
  return undefined;
}

/** True when any named receipt field exists anywhere in the preview. */
function hasNamedFields(keys: readonly string[]): boolean {
  return Object.values(ALL_NAMED_FIELDS).some((aliases) =>
    aliases.some(
      (alias) =>
        keys.includes(alias) ||
        keys.some((key) => key.endsWith(`.${alias}`)),
    ),
  );
}

/**
 * Per-tool preview payload for a tool envelope: the changed sections and
 * preview digest a dry-run publishes, plus the bounded detail lines a committed
 * receipt renders. Only what the payload actually carries is copied — a field
 * the engine did not publish stays absent.
 */
export function toolPreviewPayload(
  payload: UnknownRecord,
  details: Readonly<Record<string, string | number | boolean>> | undefined,
): ToolPreviewPayload | undefined {
  const changesRaw = payload['previewChanges'] ?? payload['changedSections'];
  const changedSections = Array.isArray(changesRaw)
    ? changesRaw.filter((entry): entry is string => typeof entry === 'string')
    : undefined;
  const digest = payload['previewDigest'];
  const stateChanged = payload['stateChanged'];
  const hasShape =
    (changedSections !== undefined && changedSections.length > 0) ||
    typeof digest === 'string' ||
    typeof stateChanged === 'boolean' ||
    details !== undefined;
  if (!hasShape) return undefined;
  return {
    ...(typeof stateChanged === 'boolean' ? { stateChanged } : {}),
    ...(changedSections === undefined || changedSections.length === 0
      ? {}
      : { changedSections }),
    ...(typeof digest === 'string' ? { previewDigest: digest } : {}),
    ...(details === undefined ? {} : { details }),
  };
}

export function previewDetails(
  value: unknown,
): Record<string, string | number | boolean> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }
  // Probe with named limits so a deep or high-cardinality receipt can still
  // be recognised. Generic previews keep the exact legacy projection.
  const probe = flatten(value, NAMED_LIMITS);
  const legacy = flatten(value, LEGACY_LIMITS);
  if (!hasNamedFields(Object.keys(probe.details))) {
    return Object.keys(legacy.details).length === 0 ? undefined : legacy.details;
  }

  const { details, truncated } = probe;
  const keys = Object.keys(details);
  const notPublished: string[] = [];
  for (const [name, aliases] of Object.entries(NAMED_FIELDS)) {
    const found = namedValue(keys, aliases);
    if (found === undefined) {
      notPublished.push(name);
      continue;
    }
    details[name] = details[found] as DetailValue;
  }
  for (const [name, aliases] of Object.entries(DOMAIN_NAMED_FIELDS)) {
    const found = namedValue(keys, aliases);
    if (found !== undefined) details[name] = details[found] as DetailValue;
  }
  if (notPublished.length > 0) {
    details['namedReceipt'] = 'partial';
    details['notPublished'] = notPublished.join(',');
  } else {
    details['namedReceipt'] = 'complete';
  }
  if (truncated) details['truncated'] = true;
  return details;
}
