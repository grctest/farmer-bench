# Stage 8 - Evidence and settlement

**Stage question:** does a fixed-seed 365-day year produce observable evidence that
registers gate constants, or are they advisory?

Per the runner brief no season was run. The static equivalent: trace what a 365-day
run can observe and settle about the registers.

## Stage contract

The season horizon is 365 days
(`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`,
`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`), four phases per day, 1,460
ticks. `lat.md/catalog-domains.md` claims registers make modeling assumptions
auditable and that coverage fails closed; `lat.md/validity.md` claims calibration
keeps modeled economics inside guardrails.

## What works

- The run is long enough to exercise both live register consumers repeatedly:
  - `fishProvisionalPrice()` (`src/farmbench/engine/animal-enterprises.ts:81-108`)
    is read by fish valuation at 1352/1602/1614, so the `fish-cents-per-lb`
    provisional value changes pond economics;
  - `fastBearingProvisionalHaircutPct()` (`src/farmbench/engine/perennial-blocks.ts:217-231`)
    is read at 1056/1241, so the `perennial-fast-bearing-yield-price` tolerance
    changes strawberry lot value.
- The register value is part of the catalog hash, so a register edit changes run
  identity and replay refuses the old snapshot (`src/farmbench/engine/facade.ts:262`).
- Release-time calibration (`scripts/calibration-report.ts`) recomputes bands
  against observations and exits 1 on blockers (lines 1443-1446); it is a real
  check, just an operator one.

## What is broken or missing for an AI agent

1. **No in-run evidence ties a register to a constant.** The only observation
   surface is `evidenceStatusSummary`
   (`src/farmbench/tools/registry/observe.ts:347`) plus the per-field
   `evidenceStatus` label; neither changes a decision, and no notice, alert or
   opportunity is derived from a register gap. A 365-day year produces exactly the
   same register evidence on day 1 and day 365: a constant summary blob.
2. **Register changes do not settle anything differently except through two
   prices.** For the other 92 source rows and 92+ provisional rows there is no
   engine read at all; they exist for calibration bands/reporting (static scan:
   most ids appear only in `src/farmbench/validity/calibration*.ts`).
3. **The V8 calibration evidence does not carry the register checks.**
   `calibration:report --evidence-out` writes only
   `{v8: {metrics, documented, accepted, rejected, acceptanceGate}}`
   (`scripts/calibration-report.ts:1389-1406`). Source coverage, provisional gaps and
   the operator hash live in the printed report, not in the evidence consumed by
   the publication gate (`src/farmbench/validity/evidence.ts#parseCalibrationEvidence`
   reads metrics only).
4. **The documented numbers are stale.** `lat.md/catalog-domains.md` and
   `lat.md/provenance-integrity.md` say "All 95 register rows", "17 operator-dataset
   rows ... total drops from 95 to 78". The code has 94 source rows, 93 low
   confidence, 17 operator rows, and `provenanceGapReport()` returns
   `total = provisionalGaps.length` = 77 (`src/farmbench/catalog/evidence-status.ts:99-114`).
   `ProvenanceGapReport.total` is also misleadingly the provisional-gap count, not
   the coverage total.
5. **No settlement consequence for a provenance failure.** Nothing in the Night
   settlement or scoring path reads a register verdict; a register gap cannot
   produce a notice, penalty, haircut or gate. The two consumers above are prices,
   not provenance gates.

## Evidence chain

Fixed seed 1: `runSeasonCli` (`src/farmbench/season/cli.ts:123`) →
`orchestrateSeason` → `executeAttempt` → `createRun` → 365-day
`runProviderDay`/`endPhase` → `scoreFarmRun` → manifest with
`catalogHash` (`src/farmbench/season/attempt.ts:109`). The manifest carries the
catalog hash but no register verdict; `buildSeasonReport`
(`src/farmbench/season/reports.ts:375`) adds `catalogProvenance:
hashCatalogProvenance()` and `writeSeasonReport` (656) compares it - a report
consistency check, not a settlement gate.

## Fixes

- Make `calibration:report --evidence-out` also emit
  `{sourceCoverage, provisionalGap, operatorEvidenceIntegrity, registerHash}` and
  parse/require them in `src/farmbench/validity/evidence.ts#parseCalibrationEvidence`.
- Emit a real observation notice when `provenanceGapReport().total > 0` (or when a
  constant used in the current tick is untagged), with an enabling read tool.
- Fix `ProvenanceGapReport.total` to mean coverage total (or rename it
  `provisionalGapCount`).
- Update the 95/78 numbers in `lat.md/catalog-domains.md` and
  `lat.md/provenance-integrity.md` to the code's 94/77.
