/** A small, data-agnostic calibration registry used by release reporting. */

export type CalibrationConfidence = 'low' | 'medium' | 'high';

// @lat: [[engine-support#Engine support utilities#Rules and calibration]]
/** Numeric acceptance band for a calibration value. */
export interface CalibrationBand {
  readonly min: number;
  readonly max: number;
  readonly unit?: string;
  readonly basis?: string;
  readonly tolerancePct?: number;
}

/** Structured calibration claim exchanged between calibration registry callers. */
export interface CalibrationClaim {
  /** Stable path to the catalog value, e.g. seed.json.products[0].base_price. */
  readonly id: string;
  readonly source: string;
  readonly confidence: CalibrationConfidence;
  readonly unit?: string;
  readonly rationale?: string;
  /** Source edition or dataset vintage, e.g. USDA NASS 2025. */
  readonly edition?: string;
  /** Public URL or document reference for the source. */
  readonly url?: string;
  /** Applicable range/region/unit note for the value. */
  readonly applicableRange?: string;
  /** Identifier of the band test that covers this value. */
  readonly testId?: string;
  /** Band the value was tested against. */
  readonly band?: CalibrationBand;
  /** Observed deviation from the reference, in percent. */
  readonly measuredDeviationPct?: number;
  /** Named reviewer or review board that signed off. */
  readonly reviewer?: string;
}

/** Structured calibration summary exchanged between calibration registry callers. */
export interface CalibrationSummary {
  readonly total: number;
  readonly low: number;
  readonly medium: number;
  readonly high: number;
  readonly incomplete: number;
}

/** Named calibration release status variant used across calibration registry. */
export type CalibrationReleaseStatus =
  | 'verified'
  | 'provisional'
  | 'provisional-accepted'
  | 'blocked';

/** Named calibration blocker reason variant used across calibration registry. */
export type CalibrationBlockerReason =
  | 'missing-id'
  | 'missing-source'
  | 'estimate-source'
  | 'low-confidence'
  | 'missing-metadata'
  | 'out-of-band';

/** Structured calibration blocker exchanged between calibration registry callers. */
export interface CalibrationBlocker {
  readonly id: string;
  readonly reason: CalibrationBlockerReason;
  readonly detail: string;
}

/** Structured calibration report exchanged between calibration registry callers. */
export interface CalibrationReport {
  readonly summary: CalibrationSummary;
  readonly status: CalibrationReleaseStatus;
  readonly publishable: boolean;
  readonly blockers: readonly CalibrationBlocker[];
  readonly bySource: Readonly<Record<string, number>>;
  readonly byConfidence: Readonly<Record<CalibrationConfidence, number>>;
  readonly metadataGaps: {
    readonly missingEdition: number;
    readonly missingUrl: number;
    readonly missingApplicableRange: number;
    readonly missingTest: number;
    readonly missingReviewer: number;
  };
}

/** Structured calibration gate options exchanged between calibration registry callers. */
export interface CalibrationGateOptions {
  /** Explicit operator acceptance of a low-confidence/provisional report. */
  readonly acceptProvisional?: boolean;
  readonly reviewId?: string;
}

/** Structured calibration gate result exchanged between calibration registry callers. */
export interface CalibrationGateResult {
  readonly ok: boolean;
  readonly status: CalibrationReleaseStatus;
  readonly blockers: readonly CalibrationBlocker[];
  readonly reason: string;
}

/** True when a claim carries enough metadata for a release sign-off. */
export function calibrationClaimComplete(claim: CalibrationClaim): boolean {
  return (
    claim.id.length > 0 &&
    claim.source.length > 0 &&
    claim.source !== 'estimate' &&
    claim.confidence !== 'low'
  );
}

/** Claim blockers. */
function claimBlockers(claim: CalibrationClaim): CalibrationBlocker[] {
  const blockers: CalibrationBlocker[] = [];
  if (claim.id.length === 0) {
    blockers.push({
      id: claim.id,
      reason: 'missing-id',
      detail: 'calibration claim has no stable id',
    });
  }
  if (claim.source.length === 0) {
    blockers.push({
      id: claim.id,
      reason: 'missing-source',
      detail: 'calibration claim has no source',
    });
  } else if (claim.source === 'estimate') {
    blockers.push({
      id: claim.id,
      reason: 'estimate-source',
      detail: 'source is an estimate, not a published reference',
    });
  }
  if (claim.confidence === 'low') {
    blockers.push({
      id: claim.id,
      reason: 'low-confidence',
      detail: 'confidence is low; release requires a stronger value',
    });
  }
  // A high-confidence claim must be independently checkable: without a source
  // reference or the band test that covers it, the metadata gap is a blocker,
  // not a counter nobody reads.
  if (claim.confidence === 'high') {
    const missing = [
      ...(claim.url === undefined ? ['url'] : []),
      ...(claim.testId === undefined ? ['testId'] : []),
    ];
    if (missing.length > 0) {
      blockers.push({
        id: claim.id,
        reason: 'missing-metadata',
        detail: `high-confidence claim is missing ${missing.join(', ')}`,
      });
    }
  }
  if (
    claim.band !== undefined &&
    claim.measuredDeviationPct !== undefined &&
    claim.band.tolerancePct !== undefined &&
    Math.abs(claim.measuredDeviationPct) > claim.band.tolerancePct
  ) {
    blockers.push({
      id: claim.id,
      reason: 'out-of-band',
      detail: `measured deviation ${claim.measuredDeviationPct}% exceeds ${claim.band.tolerancePct}%`,
    });
  }
  return blockers;
}

/** Summarizes claims and counts the ones that block a publishable release. */
export function summarizeCalibrationClaims(
  claims: readonly CalibrationClaim[],
): CalibrationSummary {
  let low = 0;
  let medium = 0;
  let high = 0;
  let incomplete = 0;
  for (const claim of claims) {
    if (claim.confidence === 'low') low += 1;
    else if (claim.confidence === 'medium') medium += 1;
    else high += 1;
    if (!calibrationClaimComplete(claim)) incomplete += 1;
  }
  return { total: claims.length, low, medium, high, incomplete };
}

/** Builds a release report with per-source counts and fail-closed blockers. */
export function buildCalibrationReport(
  claims: readonly CalibrationClaim[],
): CalibrationReport {
  const summary = summarizeCalibrationClaims(claims);
  const bySource: Record<string, number> = {};
  const byConfidence: Record<CalibrationConfidence, number> = {
    low: 0,
    medium: 0,
    high: 0,
  };
  const metadataGaps = {
    missingEdition: 0,
    missingUrl: 0,
    missingApplicableRange: 0,
    missingTest: 0,
    missingReviewer: 0,
  };
  const blockers: CalibrationBlocker[] = [];
  for (const claim of claims) {
    // Display label only: an empty source is what the blocker rejects.
    const sourceLabel = claim.source.length === 0 ? 'unknown' : claim.source;
    bySource[sourceLabel] = (bySource[sourceLabel] ?? 0) + 1;
    byConfidence[claim.confidence] += 1;
    if (claim.edition === undefined) metadataGaps.missingEdition += 1;
    if (claim.url === undefined) metadataGaps.missingUrl += 1;
    if (claim.applicableRange === undefined) {
      metadataGaps.missingApplicableRange += 1;
    }
    if (claim.testId === undefined) metadataGaps.missingTest += 1;
    if (claim.reviewer === undefined) metadataGaps.missingReviewer += 1;
    blockers.push(...claimBlockers(claim));
  }
  const status: CalibrationReleaseStatus =
    blockers.length === 0
      ? summary.medium > 0
        ? 'provisional'
        : 'verified'
      : 'blocked';
  return {
    summary,
    status,
    publishable: status === 'verified' || status === 'provisional',
    blockers,
    bySource,
    byConfidence,
    metadataGaps,
  };
}

/**
 * Fail-closed release gate. Low-confidence or incomplete values block a release
 * unless the operator explicitly accepts a provisional report.
 */
export function calibrationReleaseGate(
  claims: readonly CalibrationClaim[],
  options: CalibrationGateOptions = {},
): CalibrationGateResult {
  const report = buildCalibrationReport(claims);
  if (report.publishable) {
    return {
      ok: true,
      status: report.status,
      blockers: report.blockers,
      reason: 'all calibration values meet the confidence gate',
    };
  }
  const hardBlockers = report.blockers.filter(
    (blocker) => blocker.reason !== 'low-confidence',
  );
  if (options.acceptProvisional === true && hardBlockers.length === 0) {
    return {
      ok: true,
      status: 'provisional-accepted',
      blockers: report.blockers,
      reason:
        options.reviewId === undefined
          ? 'operator accepted a provisional calibration report'
          : `operator ${options.reviewId} accepted a provisional calibration report`,
    };
  }
  return {
    ok: false,
    status: 'blocked',
    blockers: report.blockers,
    reason:
      hardBlockers.length > 0
        ? `${hardBlockers.length} hard calibration blocker(s) cannot be provisionally accepted`
        : `${report.blockers.length} calibration value(s) block publication`,
  };
}
