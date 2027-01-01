/** Projects the catalog source and provisional registers into one evidence view. */
import { catalogConstantIds } from '../catalog/constant-inventory.ts';
import {
  evidenceStatusFor,
  provenanceGapReport,
} from '../catalog/evidence-status.ts';
import { hashCatalogProvenance } from '../catalog/loader.ts';
import {
  PROVISIONAL_REGISTER,
  type ProvisionalEstimate,
  provisionalNumericValue,
  untaggedProvisional,
} from '../catalog/provisional.ts';
import type {
  SourceCoverage,
  SourceRecord,
} from '../catalog/source-register.ts';
import {
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
} from '../catalog/source-register.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import {
  CALIBRATION_DEVIATION_REVIEWS,
  type CalibrationDeviationReview,
} from './calibration.ts';

// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Coverage registers and calibration bands]]
/**
 * Exclusive provenance tag for one constant, in precedence order
 * `sourced` > `decision` > `provisional` > `untagged`. A constant with no
 * register entry is `untagged`, never provisionally tagged by default.
 */
export type CatalogProvenanceTag =
  | 'sourced'
  | 'decision'
  | 'provisional'
  | 'untagged';

/** Tag split over every constant named by a register or the required set. */
export interface CatalogProvenanceCounts {
  readonly total: number;
  readonly sourced: number;
  readonly decision: number;
  readonly provisional: number;
  readonly untagged: number;
}

/** One constant with its covering register entries and best-known metadata. */
export interface CatalogProvenanceConstant {
  readonly id: string;
  readonly tag: CatalogProvenanceTag;
  readonly domain: string | null;
  readonly unit: string | null;
  readonly value: string | null;
  /** Validated leading numeric read of `value`, never an ad hoc parse. */
  readonly numericValue: number | null;
  readonly numericUnit: string | null;
  readonly registerEntry: string | null;
  readonly testId: string | null;
  readonly decision: 'accept' | 'reject' | null;
  readonly decisionExpiresOn: string | null;
}

/** Register projection carried on the evidence surface.
 *
 * `standing` is `gate`: an untagged constant, an uncovered low-confidence row
 * or a register/provenance hash drift fails the publication gate instead of
 * being reported as advisory evidence beside it.
 */
export interface CatalogProvenanceRegister {
  readonly provenanceHash: string;
  readonly counts: CatalogProvenanceCounts;
  readonly coverage: SourceCoverage;
  readonly provisionalGapTotal: number;
  readonly provisionalGaps: readonly string[];
  /** Low-confidence source rows with no provisional inventory entry. */
  readonly uncoveredLowConfidence: readonly string[];
  readonly retrievalBacked: readonly string[];
  readonly constants: readonly CatalogProvenanceConstant[];
  readonly truncated: number;
  readonly standing: 'gate';
}

/** Options for the register projection. */
export interface CatalogProvenanceOptions {
  /** Maximum constant rows returned; the remainder is reported as truncated. */
  readonly limit?: number;
}

/** Default constant-row cap keeps the evidence payload bounded. */
export const CATALOG_PROVENANCE_ROW_LIMIT = 200;

const PROVISIONAL_BY_ID: ReadonlyMap<string, ProvisionalEstimate> = new Map(
  PROVISIONAL_REGISTER.map((estimate) => [estimate.constantId, estimate]),
);

const SOURCE_BY_ID: ReadonlyMap<string, SourceRecord> = new Map(
  SOURCE_REGISTER.map((record) => [record.constantId, record]),
);

const DECISION_BY_ID: ReadonlyMap<string, CalibrationDeviationReview> = new Map(
  CALIBRATION_DEVIATION_REVIEWS.map((review) => [review.sourceId, review]),
);

/** Classifies one constant from the existing register authorities. */
export function catalogProvenanceTag(constantId: string): CatalogProvenanceTag {
  const status = evidenceStatusFor(constantId);
  if (
    status === 'sourced' ||
    status === 'verified' ||
    status === 'operator-supplied'
  ) {
    return 'sourced';
  }
  if (DECISION_BY_ID.has(constantId)) return 'decision';
  if (PROVISIONAL_BY_ID.has(constantId)) return 'provisional';
  return 'untagged';
}

function decisionEntry(decision: CalibrationDeviationReview): string {
  const expiry =
    decision.expiresOn === undefined ? '' : `, until ${decision.expiresOn}`;
  return `decision ${decision.decision} (${decision.bandId}${expiry})`;
}

function constantView(constantId: string): CatalogProvenanceConstant {
  const source = SOURCE_BY_ID.get(constantId);
  const provisional = PROVISIONAL_BY_ID.get(constantId);
  const decision = DECISION_BY_ID.get(constantId);
  const numeric =
    provisional === undefined ? null : provisionalNumericValue(provisional);
  const entries: string[] = [];
  if (source !== undefined)
    entries.push(`${source.source}: ${source.citation}`);
  if (provisional !== undefined) {
    entries.push(`provisional ${provisional.issue} (${provisional.owner})`);
  }
  if (decision !== undefined) entries.push(decisionEntry(decision));
  return {
    id: constantId,
    tag: catalogProvenanceTag(constantId),
    domain: source?.owner ?? provisional?.owner ?? null,
    unit: source?.unit ?? provisional?.unit ?? null,
    value: provisional?.value ?? null,
    numericValue: numeric?.number ?? null,
    numericUnit: numeric?.unit ?? null,
    registerEntry: entries.length === 0 ? null : entries.join('; '),
    testId: source?.testId ?? null,
    decision: decision?.decision ?? null,
    decisionExpiresOn: decision?.expiresOn ?? null,
  };
}

/** Every constant named by a register, the required set, or the live constant
 * inventory, in code-unit order. The inventory is what makes `untagged`
 * reachable: a live engine constant with no register row is reported instead
 * of silently omitted. */
export function catalogProvenanceConstantIds(): readonly string[] {
  return [
    ...new Set([
      ...SOURCE_REGISTER.map((record) => record.constantId),
      ...PROVISIONAL_REGISTER.map((estimate) => estimate.constantId),
      ...REQUIRED_SOURCE_CONSTANT_IDS,
      ...catalogConstantIds(),
    ]),
  ].sort(compareCodeUnits);
}

/**
 * Builds the register projection. The provenance hash comes from the loader
 * authority (`hashCatalogProvenance`), coverage and provisional gaps from
 * `provenanceGapReport`, and each tag from `catalogProvenanceTag`; nothing is
 * recomputed here.
 */
export function catalogProvenanceRegister(
  options: CatalogProvenanceOptions = {},
): CatalogProvenanceRegister {
  const limit = options.limit ?? CATALOG_PROVENANCE_ROW_LIMIT;
  const constants = catalogProvenanceConstantIds().map(constantView);
  const counts = {
    total: constants.length,
    sourced: 0,
    decision: 0,
    provisional: 0,
    untagged: 0,
  };
  for (const constant of constants) counts[constant.tag] += 1;
  const gap = provenanceGapReport();
  const lowConfidenceIds = SOURCE_REGISTER.filter(
    (record) => record.confidence === 'low',
  ).map((record) => record.constantId);
  return {
    provenanceHash: hashCatalogProvenance(),
    counts,
    coverage: gap.coverage,
    provisionalGapTotal: gap.provisionalGapCount,
    provisionalGaps: gap.provisionalGaps,
    uncoveredLowConfidence: untaggedProvisional(
      PROVISIONAL_REGISTER,
      lowConfidenceIds,
    ).untagged,
    retrievalBacked: gap.retrievalBacked,
    constants: constants.slice(0, Math.max(0, limit)),
    truncated: Math.max(0, constants.length - Math.max(0, limit)),
    standing: 'gate',
  };
}
