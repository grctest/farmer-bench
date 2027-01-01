/** Reports catalog provenance coverage and optionally fails on unverified values. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  assertProvisionalCoverage,
  PROVISIONAL_REGISTER,
  untaggedProvisional,
} from '../src/farmbench/catalog/provisional.ts';
import {
  aggregateCoverage,
  REQUIRED_SOURCE_CONSTANT_IDS,
  SOURCE_REGISTER,
  summarizeProvenance,
} from '../src/farmbench/catalog/source-register.ts';
import { FISH_CENTS_PER_LB } from '../src/farmbench/engine/animal-enterprises.ts';
import {
  CALIBRATED_TAX,
  eqipCoverCropRateCentsPerAcre,
  FSA_CALIBRATED_REFERENCE_CENTS as FSA_REFS,
  CONTRACT_FEE_BANDS as MARKET_CONTRACT_FEES,
  RMA_CROP_PROFILES,
} from '../src/farmbench/engine/calibrated-finance.ts';
import {
  ANTIBIOTIC_WITHDRAWAL_DAYS,
  CALIBRATED_APIARY,
  CALIBRATED_DAIRY,
  CALIBRATED_MACHINERY,
  SPECIES_LIFECYCLE_BASELINES,
} from '../src/farmbench/engine/calibrated-livestock.ts';
import {
  AMES_ANCHOR,
  CALIBRATED_DRYDOWN,
  CALIBRATED_EXTREMES,
  WET_DRY_MARKOV,
} from '../src/farmbench/engine/calibrated-weather.ts';
import {
  buildCalibrationReport,
  type CalibrationBand,
  type CalibrationClaim,
  type CalibrationConfidence,
  calibrationReleaseGate,
} from '../src/farmbench/engine/calibration-registry.ts';
import {
  DEFAULT_FROST_DAY,
  DEFAULT_GDD_PER_DAY,
  ZONE_SAFE_MOISTURE_PCT,
} from '../src/farmbench/engine/crop-zones.ts';
import { ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR } from '../src/farmbench/engine/ecosystem-markets.ts';
import {
  CONFINED_OUTBREAK_MORTALITY_PER_DAY,
  FOX_RAID_TAKE_SHARE,
  pastureGrowthKgHa,
  RANGE_HEALTH_BONUS,
} from '../src/farmbench/engine/housing-grazing.ts';
import { MACRO_COUPLING_BETAS } from '../src/farmbench/engine/input-market.ts';
import {
  MANURE_PROFILE_BANDS,
  MANURE_SETBACK_FT,
  MANURE_WINTER_RULES,
} from '../src/farmbench/engine/manure-application.ts';
import { MMP_CALIBRATED_FRAMEWORK } from '../src/farmbench/engine/manure-management.ts';
import { cornMRTNNitrogenBand } from '../src/farmbench/engine/nutrient-recommendations.ts';
import { FALL_ANHYDROUS_MAX_SOIL_TEMP_C } from '../src/farmbench/engine/nutrient-timing.ts';
import { PARCEL_CLOSING_COST_PCT } from '../src/farmbench/engine/parcel-transfers.ts';
import {
  createSoil,
  dailyDenitrificationLossKgHa,
  dailyNitrogenMineralizationKgHa,
  hydraulicConductivityMmPerHour,
} from '../src/farmbench/engine/soil.ts';
import {
  DRIFT_EXPOSURE_FACTOR,
  HAIL_SWATH_HALFWIDTH_BASE_U,
  HAIL_SWATH_HALFWIDTH_SPAN_U,
  HAIL_SWATH_PEAK_BASE,
  HAIL_SWATH_PEAK_SPAN,
} from '../src/farmbench/engine/spatial/weather-field.ts';
import { DEFAULT_TILE_SYSTEM } from '../src/farmbench/engine/tile-drainage.ts';
import {
  FLOWERING_HEAT_RULES,
  floweringHeatYieldFactor,
  greenSnapFactor,
  PLANTING_SLOPES,
  shatterLossFactor,
} from '../src/farmbench/engine/timing-curves.ts';
import {
  dailyWeather,
  forecastWeatherWithConfidence,
  weatherYear,
} from '../src/farmbench/engine/weather.ts';
import { waterloggingStressFactor } from '../src/farmbench/engine/yield.ts';
import {
  assertCalibrationBands,
  CALIBRATION_BANDS,
  type CALIBRATION_DEVIATION_REVIEWS,
  CALIBRATION_REVIEW_AS_OF,
  CALIBRATION_SOURCE_EXCLUSIONS,
  type CalibrationObservation,
  calibrateCatalogRevenue,
  calibrationAcceptanceGate,
  calibrationEvidence,
  calibrationReviewAsOf,
  calibrationSourceBandCoverageProblems,
  catalogCropRevenueCents,
  deviationReviewFor,
  evaluateCalibrationBands,
  loadCalibrationDeviationReviewFile,
  runCalibrationSweep,
  summarizeCalibration,
  summarizeCalibrationBands,
  summarizeCalibrationSourceCoverage,
} from '../src/farmbench/validity/calibration.ts';

import {
  buildDefaultCalibrationObservations as buildDefaultCalibrationObservationsFromSrc,
  OPERATOR_EVIDENCE,
  OPERATOR_EVIDENCE_FILE,
  type OperatorEvidence,
  type OperatorEvidenceBacking,
  operatorEvidenceBackingFor as operatorEvidenceBackingForFromSrc,
  operatorEvidenceProvenance as operatorEvidenceProvenanceFromSrc,
} from '../src/farmbench/validity/calibration-observations.ts';

/** Measures current engine and catalog values for every acceptance band. */
export function buildDefaultCalibrationObservations(
  root?: string,
): CalibrationObservation[] {
  return buildDefaultCalibrationObservationsFromSrc(root);
}

/** Reports which observations are sourced from the checked-in operator evidence file. */
export function operatorEvidenceProvenance(): Readonly<Record<string, string>> {
  return operatorEvidenceProvenanceFromSrc();
}

/** Reports the operator evidence row backing a source constant, when present. */
export function operatorEvidenceBackingFor(
  constantId: string,
): OperatorEvidenceBacking | undefined {
  return operatorEvidenceBackingForFromSrc(constantId);
}

const ROOT = 'src/farmbench/catalog/data';

interface OperatorEvidenceSection {
  readonly evidenceKind: string;
  readonly evidenceFile: string;
  readonly contentHash: string;
  readonly provenance: Readonly<Record<string, string>>;
  readonly backing: Readonly<Record<string, OperatorEvidenceBacking>>;
}

type EvidenceClaim = CalibrationClaim & {
  readonly evidenceKind?: string;
  readonly datasetId?: string;
};

/** Walk. */
function walk(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile() && entry.name.endsWith('.json')) files.push(path);
  }
  return files;
}

/** Optional string. */
function optionalString(
  record: Record<string, unknown>,
  ...keys: string[]
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

/** Optional number. */
function optionalNumber(
  record: Record<string, unknown>,
  ...keys: string[]
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** Parse band. */
function parseBand(value: unknown): CalibrationBand | undefined {
  if (value === null || typeof value !== 'object') return undefined;
  const record = value as Record<string, unknown>;
  const min = optionalNumber(record, 'min');
  const max = optionalNumber(record, 'max');
  if (min === undefined || max === undefined) return undefined;
  const unit = optionalString(record, 'unit');
  const basis = optionalString(record, 'basis');
  const tolerancePct = optionalNumber(record, 'tolerancePct', 'tolerance_pct');
  return {
    min,
    max,
    ...(unit === undefined ? {} : { unit }),
    ...(basis === undefined ? {} : { basis }),
    ...(tolerancePct === undefined ? {} : { tolerancePct }),
  };
}

/** Collects every catalog provenance block as a calibration claim. */
export function collectCalibrationClaims(root: string = ROOT): EvidenceClaim[] {
  const claims: EvidenceClaim[] = [];
  for (const file of walk(root)) {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    const visit = (value: unknown, path: string): void => {
      if (Array.isArray(value)) {
        value.forEach((item, index) => {
          visit(item, `${path}[${index}]`);
        });
        return;
      }
      if (value === null || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      const provenance = record['provenance'];
      if (provenance !== null && typeof provenance === 'object') {
        const sourceRecord = provenance as Record<string, unknown>;
        const confidenceRaw = sourceRecord['confidence'];
        const confidence: CalibrationConfidence =
          confidenceRaw === 'medium' || confidenceRaw === 'high'
            ? confidenceRaw
            : 'low';
        // A missing provenance source stays empty so the claim blocker fires
        // (`missing-source`); the report groups it under a display label.
        const source = optionalString(sourceRecord, 'source') ?? '';
        const unit =
          optionalString(record, 'unit') ??
          optionalString(sourceRecord, 'unit');
        const edition = optionalString(
          sourceRecord,
          'edition',
          'datasetEdition',
          'dataset_edition',
        );
        const url = optionalString(sourceRecord, 'url', 'reference');
        const applicableRange = optionalString(
          sourceRecord,
          'applicableRange',
          'applicable_range',
          'range',
        );
        const testId = optionalString(
          sourceRecord,
          'testId',
          'test_id',
          'test',
        );
        const measuredDeviationPct = optionalNumber(
          sourceRecord,
          'measuredDeviationPct',
          'measured_deviation_pct',
          'deviationPct',
          'deviation_pct',
        );
        const reviewer = optionalString(sourceRecord, 'reviewer');
        const evidenceKind = optionalString(sourceRecord, 'evidenceKind');
        const datasetId = optionalString(sourceRecord, 'datasetId');
        const band = parseBand(sourceRecord['band']);
        claims.push({
          id: `${relative(root, file)}:${path}`,
          source,
          confidence,
          ...(unit === undefined ? {} : { unit }),
          ...(edition === undefined ? {} : { edition }),
          ...(url === undefined ? {} : { url }),
          ...(applicableRange === undefined ? {} : { applicableRange }),
          ...(testId === undefined ? {} : { testId }),
          ...(band === undefined ? {} : { band }),
          ...(measuredDeviationPct === undefined
            ? {}
            : { measuredDeviationPct }),
          ...(reviewer === undefined ? {} : { reviewer }),
          ...(evidenceKind === undefined ? {} : { evidenceKind }),
          ...(datasetId === undefined ? {} : { datasetId }),
        });
      }
      for (const [key, child] of Object.entries(record)) {
        if (key === 'provenance') continue;
        visit(child, `${path}.${key}`);
      }
    };
    visit(parsed, '$');
  }
  return claims;
}

/** Converts each source-register row into a release-gate claim. */
export function collectSourceRegisterClaims(
  records = SOURCE_REGISTER,
): EvidenceClaim[] {
  return records.map((record) => {
    const backing = operatorEvidenceBackingFor(record.constantId);
    return {
      id: `source-register:${record.constantId}`,
      source: record.source,
      confidence: record.confidence,
      ...(record.unit === undefined ? {} : { unit: record.unit }),
      ...(record.edition === undefined ? {} : { edition: record.edition }),
      ...(record.url === null ? {} : { url: record.url }),
      ...(record.applicableRange === undefined
        ? {}
        : { applicableRange: record.applicableRange }),
      ...(record.testId === undefined ? {} : { testId: record.testId }),
      ...(backing === undefined
        ? {}
        : {
            evidenceKind: OPERATOR_EVIDENCE.evidenceKind,
            datasetId: backing.datasetId,
          }),
    };
  });
}

export interface CombinedCalibrationRelease {
  readonly ok: boolean;
  readonly status: string;
  /** Registry gate verdict beside the combined status. */
  readonly registryStatus: string;
  /** Whether the registry gate accepted the claim set. */
  readonly registryOk: boolean;
  /** Acceptance (band) gate verdict beside the combined status. */
  readonly acceptanceStatus: ReturnType<
    typeof calibrationAcceptanceGate
  >['status'];
  /** Which gate(s) blocked; `both-pass` only when both agree. */
  readonly agreement:
    | 'both-pass'
    | 'registry-blocked'
    | 'band-blocked'
    | 'both-blocked';
  readonly reason: string;
  readonly blockers: readonly string[];
  readonly report: ReturnType<typeof buildCalibrationReport>;
  readonly sourceCoverage: ReturnType<typeof aggregateCoverage>;
  readonly sourceBandCoverage: ReturnType<
    typeof summarizeCalibrationSourceCoverage
  >;
  readonly provenance: ReturnType<typeof summarizeProvenance>;
  readonly provisionalGap: ReturnType<typeof untaggedProvisional>;
  readonly acceptance: ReturnType<typeof summarizeCalibrationBands>;
  readonly acceptanceResults: ReturnType<typeof evaluateCalibrationBands>;
  readonly acceptanceGate: ReturnType<typeof calibrationAcceptanceGate>;
  readonly deviationReviews: typeof CALIBRATION_DEVIATION_REVIEWS;
  readonly reviewAsOf: string;
  readonly reviewFileIntegrity: ReturnType<
    typeof loadCalibrationDeviationReviewFile
  >['integrity'];
  readonly evidence: ReturnType<typeof calibrationEvidence>;
  readonly operatorEvidence: OperatorEvidenceSection;
}

/** Agreement between the registry and acceptance gates, independent of the combined status. */
export function calibrationGateAgreement(
  registryOk: boolean,
  acceptanceOk: boolean,
): 'both-pass' | 'registry-blocked' | 'band-blocked' | 'both-blocked' {
  if (registryOk) return acceptanceOk ? 'both-pass' : 'band-blocked';
  return acceptanceOk ? 'registry-blocked' : 'both-blocked';
}

/**
 * Registry problems that stop the release report, as messages instead of
 * thrown asserts, so the CLI can print a blocked report. An empty list means
 * the provisional coverage and the calibration band registry are valid.
 */
export function calibrationRegistryProblems(input: {
  readonly provisional: Parameters<typeof assertProvisionalCoverage>[0];
  readonly lowConfidenceSourceIds: Parameters<
    typeof assertProvisionalCoverage
  >[1];
  readonly bands: Parameters<typeof assertCalibrationBands>[0];
}): readonly string[] {
  const problems: string[] = [];
  try {
    assertProvisionalCoverage(input.provisional, input.lowConfidenceSourceIds);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  try {
    assertCalibrationBands(input.bands);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
  }
  return problems;
}

/** Builds the full fail-closed calibration release report. */
export function buildCalibrationRelease(
  argv: readonly string[] = process.argv.slice(2),
  root: string = ROOT,
): CombinedCalibrationRelease {
  assertProvisionalCoverage(
    PROVISIONAL_REGISTER,
    SOURCE_REGISTER.filter((record) => record.confidence === 'low').map(
      (record) => record.constantId,
    ),
  );
  assertCalibrationBands(CALIBRATION_BANDS);
  const operatorEvidenceBacking: Record<string, OperatorEvidenceBacking> = {};
  for (const record of SOURCE_REGISTER) {
    const backing = operatorEvidenceBackingFor(record.constantId);
    if (backing !== undefined) {
      operatorEvidenceBacking[record.constantId] = backing;
    }
  }
  const operatorEvidence: OperatorEvidenceSection = {
    evidenceKind: OPERATOR_EVIDENCE.evidenceKind,
    evidenceFile: OPERATOR_EVIDENCE_FILE,
    contentHash: OPERATOR_EVIDENCE.contentHash,
    provenance: operatorEvidenceProvenance(),
    backing: operatorEvidenceBacking,
  };
  const sourceCoverage = aggregateCoverage(
    SOURCE_REGISTER,
    REQUIRED_SOURCE_CONSTANT_IDS,
  );
  const provisionalGap = untaggedProvisional(
    PROVISIONAL_REGISTER,
    REQUIRED_SOURCE_CONSTANT_IDS,
  );
  const sourceBandCoverage = summarizeCalibrationSourceCoverage(
    CALIBRATION_BANDS,
    REQUIRED_SOURCE_CONSTANT_IDS,
    CALIBRATION_SOURCE_EXCLUSIONS,
  );
  const acceptanceResults = evaluateCalibrationBands(
    CALIBRATION_BANDS,
    buildDefaultCalibrationObservations(root),
  );
  // The pinned review baseline is the floor; wall-clock expiry still applies.
  const asOfIndex = argv.indexOf('--as-of');
  const requestedAsOf = asOfIndex >= 0 ? argv[asOfIndex + 1] : undefined;
  const todayAsOf = calibrationReviewAsOf();
  const reviewAsOf =
    requestedAsOf ??
    (todayAsOf > CALIBRATION_REVIEW_AS_OF
      ? todayAsOf
      : CALIBRATION_REVIEW_AS_OF);
  const reviewFile = loadCalibrationDeviationReviewFile();
  const activeReviews = reviewFile.reviews;
  const acceptanceGate = calibrationAcceptanceGate(
    acceptanceResults,
    activeReviews,
    reviewAsOf,
  );
  const evidence = calibrationEvidence(
    acceptanceResults,
    activeReviews,
    reviewAsOf,
  );
  const acceptanceById = new Map(
    acceptanceResults.map((result) => [result.id, result] as const),
  );
  const bandsBySourceId = new Map(
    CALIBRATION_BANDS.map((band) => [band.sourceId, band] as const),
  );
  const bandsByTestId = new Map<string, (typeof CALIBRATION_BANDS)[number][]>();
  for (const band of CALIBRATION_BANDS) {
    const bands = bandsByTestId.get(band.testId) ?? [];
    bands.push(band);
    bandsByTestId.set(band.testId, bands);
  }
  // Resolve a claim's band by its own source id first, then by an unambiguous
  // test id. A shared test id has no single band: guessing one would attribute
  // the verdict to the wrong band (last-write-wins in a Map is not a join).
  const bandForClaim = (
    claim: CalibrationClaim,
  ): (typeof CALIBRATION_BANDS)[number] | undefined => {
    if (claim.id.startsWith('source-register:')) {
      const sourceId = claim.id.slice('source-register:'.length);
      const bySource = bandsBySourceId.get(sourceId);
      if (bySource !== undefined) return bySource;
    }
    if (claim.testId === undefined) return undefined;
    const candidates = bandsByTestId.get(claim.testId) ?? [];
    return candidates.length === 1 ? candidates[0] : undefined;
  };
  const claims = [
    ...collectCalibrationClaims(root),
    ...collectSourceRegisterClaims(),
  ].map((claim) => {
    const band = bandForClaim(claim);
    if (band === undefined) return claim;
    const result = acceptanceById.get(band.id);
    return {
      ...claim,
      // Populate the registry's out-of-band check from the shared band and
      // acceptance observation instead of leaving `claimBlockers` dead.
      band:
        claim.band ??
        ({
          min: band.min,
          max: band.max,
          unit: band.unit,
          basis: band.basis,
          tolerancePct: band.tolerancePct,
        } satisfies CalibrationBand),
      ...(claim.measuredDeviationPct === undefined &&
      result?.deviationPct !== null &&
      result?.deviationPct !== undefined
        ? { measuredDeviationPct: result.deviationPct }
        : {}),
    } satisfies CalibrationClaim;
  });
  const report = buildCalibrationReport(claims);
  const catalogGate = calibrationReleaseGate(claims, {
    acceptProvisional: argv.includes('--accept-provisional'),
  });
  // Join registry claims to the same band verdict the acceptance path uses.
  // A high-confidence claim cannot call a failing source band "verified".
  const claimBandFailures: string[] = [];
  for (const claim of claims) {
    const band = bandForClaim(claim);
    if (band === undefined) continue;
    const result = acceptanceById.get(band.id);
    if (result === undefined || result.withinBand) continue;
    const review = deviationReviewFor(result, activeReviews, reviewAsOf);
    if (review?.decision !== 'accept') {
      claimBandFailures.push(
        `claim ${claim.id} band ${band.id} is out of band without an accepted review`,
      );
    }
  }
  const blockers: string[] = [];
  for (const bandId of evidence.rejected) {
    const review = activeReviews.find(
      (candidate) => candidate.bandId === bandId,
    );
    blockers.push(
      `calibration deviation rejected: ${bandId}${review === undefined ? '' : ` (${review.owner} ${review.issue})`}`,
    );
  }
  if (!catalogGate.ok) {
    blockers.push(...catalogGate.blockers.map((blocker) => blocker.id));
  }
  if (sourceCoverage.missing.length > 0) {
    blockers.push(
      ...sourceCoverage.missing.map((id) => `source-register missing: ${id}`),
    );
  }
  // One authority for the coverage problems, shared with the assertion.
  const sourceBandProblems =
    calibrationSourceBandCoverageProblems(sourceBandCoverage);
  blockers.push(...sourceBandProblems);
  if (provisionalGap.untagged.length > 0) {
    blockers.push(
      ...provisionalGap.untagged.map(
        (id) => `provisional register missing: ${id}`,
      ),
    );
  }
  blockers.push(...acceptanceGate.blockers);
  blockers.push(...claimBandFailures);
  const ok =
    catalogGate.ok &&
    sourceCoverage.missing.length === 0 &&
    sourceBandProblems.length === 0 &&
    provisionalGap.untagged.length === 0 &&
    acceptanceGate.ok &&
    evidence.rejected.length === 0 &&
    claimBandFailures.length === 0;
  return {
    ok,
    status: ok ? catalogGate.status : 'blocked',
    registryStatus: catalogGate.status,
    registryOk: catalogGate.ok,
    acceptanceStatus: acceptanceGate.status,
    agreement: calibrationGateAgreement(catalogGate.ok, acceptanceGate.ok),
    reason: ok
      ? `${catalogGate.reason}; ${acceptanceGate.reason}`
      : `${blockers.length} calibration release blocker(s)`,
    blockers,
    report,
    sourceCoverage,
    sourceBandCoverage,
    provenance: summarizeProvenance(SOURCE_REGISTER),
    provisionalGap,
    acceptance: summarizeCalibrationBands(acceptanceResults),
    acceptanceResults,
    acceptanceGate,
    deviationReviews: activeReviews,
    reviewAsOf,
    reviewFileIntegrity: reviewFile.integrity,
    evidence,
    operatorEvidence,
  };
}

/** Runs the release report; prints JSON and returns a process exit code. */
export function runCalibrationReport(
  argv: readonly string[] = process.argv.slice(2),
  root: string = ROOT,
): number {
  const registryProblems = calibrationRegistryProblems({
    provisional: PROVISIONAL_REGISTER,
    lowConfidenceSourceIds: SOURCE_REGISTER.filter(
      (record) => record.confidence === 'low',
    ).map((record) => record.constantId),
    bands: CALIBRATION_BANDS,
  });
  if (registryProblems.length > 0) {
    // Structured blocked report instead of an uncaught assert exception.
    console.log(
      JSON.stringify(
        {
          kind: 'calibration_report',
          status: 'blocked',
          gate: {
            ok: false,
            reason: 'calibration registry invalid',
            blockerCount: registryProblems.length,
          },
          blockers: registryProblems,
        },
        null,
        2,
      ),
    );
    return 1;
  }
  const release = buildCalibrationRelease(argv, root);
  const evidenceIndex = argv.indexOf('--evidence-out');
  const evidencePath = evidenceIndex >= 0 ? argv[evidenceIndex + 1] : undefined;
  const reportOnly = argv.includes('--report-only');
  const evidenceOnly = argv.includes('--evidence-only');
  if (reportOnly && evidencePath !== undefined) {
    // A report-only run skips the registry gate's exit code, so it must not
    // feed the V8 evidence path: reject the combination instead of writing an
    // artifact that silently skipped the gate.
    throw new Error(
      '--report-only is for console inspection and cannot write --evidence-out evidence',
    );
  }
  if (evidenceOnly && evidencePath === undefined) {
    throw new Error('--evidence-only requires --evidence-out <path>');
  }
  if (evidencePath !== undefined) {
    writeFileSync(
      evidencePath,
      JSON.stringify(
        {
          v8: {
            metrics: release.evidence.metrics,
            documented: release.evidence.documented,
            accepted: release.evidence.accepted,
            rejected: release.evidence.rejected,
            acceptanceGate: release.acceptanceGate,
            reviewAsOf: release.reviewAsOf,
            reviewFileIntegrity: release.reviewFileIntegrity,
            registryGate: {
              ok: release.registryOk,
              status: release.registryStatus,
            },
            agreement: release.agreement,
          },
        },
        null,
        2,
      ),
      'utf8',
    );
  }
  console.log(
    JSON.stringify(
      {
        kind: 'calibration_report',
        status: release.status,
        agreement: release.agreement,
        registryStatus: release.registryStatus,
        acceptanceStatus: release.acceptanceStatus,
        gate: {
          ok: release.ok,
          reason: release.reason,
          blockerCount: release.blockers.length,
        },
        summary: release.report.summary,
        bySource: release.report.bySource,
        byConfidence: release.report.byConfidence,
        metadataGaps: release.report.metadataGaps,
        sourceRegister: {
          ...release.provenance,
          coverage: release.sourceCoverage,
          bandCoverage: release.sourceBandCoverage,
        },
        provisional: release.provisionalGap,
        acceptance: release.acceptance,
        acceptanceGate: release.acceptanceGate,
        acceptanceDeviations: release.acceptanceResults
          .filter((result) => result.disposition !== 'pass')
          .slice(0, 50),
        deviationReviews: release.deviationReviews,
        reviewAsOf: release.reviewAsOf,
        reviewFileIntegrity: release.reviewFileIntegrity,
        evidence: release.evidence,
        operatorEvidence: release.operatorEvidence,
        blockers: release.blockers.slice(0, 50),
      },
      null,
      2,
    ),
  );
  if (!reportOnly && !evidenceOnly && !release.ok) {
    console.error(release.reason);
    return 1;
  }
  return 0;
}

/**
 * Runs the real-run calibration sweep plus the catalog revenue cross-check.
 * This is the production caller for `runCalibrationSweep` and
 * `calibrateCatalogRevenue`; the regular report path stays synchronous.
 */
export async function runCalibrationSweepReport(): Promise<number> {
  const { loadCatalogBundle } = await import(
    '../src/farmbench/catalog/loader.ts'
  );
  const catalog = await loadCatalogBundle();
  const catalogRevenue = summarizeCalibration(
    calibrateCatalogRevenue(catalog.crops),
  );
  const sweep = await runCalibrationSweep();
  console.log(
    JSON.stringify(
      { kind: 'calibration_sweep', catalogRevenue, sweep },
      null,
      2,
    ),
  );
  return sweep.pass && catalogRevenue.incompatible === 0 ? 0 : 1;
}

if (import.meta.main) {
  if (process.argv.includes('--sweep')) {
    process.exitCode = await runCalibrationSweepReport();
  } else {
    process.exitCode = runCalibrationReport();
  }
}
