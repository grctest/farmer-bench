# Findings and fixes

## Resolved since prior audit

The older run in this folder was read from git history as historical evidence and re-checked in current source:

| Prior id | Status | Current evidence |
|---|---|---|
| F-01 pre-sale readout uses a different mycotoxin index than the sale gate | **Partly resolved, still open (narrowed)** | [[src/farmbench/engine/drying.ts#grainStorageRiskReadout]] now builds its context with [[src/farmbench/engine/drying.ts#mycotoxinRiskContextForLot]] (`drying.ts:1780-1791`), so catalog profile, field DON and aeration equilibrium match the gate. It still does not apply the co-storage uplift that `effectiveGradeForLot` applies (`drying.ts:1465-1473`), so a clean lot beside a heating mate can read safer than the gate (now F1). |
| F-02 next-day spoilage readout omits bin-prep multiplier | **Still open** | `nextDayLoss = wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)` (`drying.ts:1801-1804`) uses the default prep multiplier and the wet-bin branch only, while [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]] dispatches branches (`:333-379`) (now F2). |
| NEW-01 dockage/inspection readout uses a third mycotoxin formula | **Still open** | `mycotoxinRiskIndex(lot.moisturePct, 20, lot.wetHoldingHours ?? 0, { donRiskPct })` at `observe-views-slices.ts:316-321`, no catalog profile (now F3). |

No prior finding is fully resolved; the shared-context half of F-01 is now implemented.

## Critical

None.

## High

None.

## Medium

### F1 — Pre-sale storage readout omits the co-storage mycotoxin uplift the sale gate applies

- **Where**: [[src/farmbench/engine/drying.ts#grainStorageRiskReadout]] (`drying.ts:1794-1840`) versus [[src/farmbench/engine/drying.ts#effectiveGradeForLot]] (`:1465-1473`) and [[src/farmbench/engine/drying.ts#coStoredMycotoxinRisk]] (`:1541`).
- **Caller chain**: `get_storage_status` → [[src/farmbench/engine/drying.ts#preSaleStorageRiskView]] (`drying.ts:1850-1860`; caller `observability.ts:291`) → `grainStorageRiskReadout`; sale → `effectiveGradeForLot`.
- **Persisted before/after**: no write; both are reads. The readout's input type has no co-stored mate risk indexes, so it cannot see the mates the gate sees.
- **Ledger/NAV effect**: none directly; an operator trusting `sampleGradeSuspected: false` may hold a lot that the buyer will grade `sample`, realizing a larger discount later.
- **Evidence class**: source-verified.
- **Fix**: give the readout the same co-stored mate indexes (or call one shared `lotMycotoxinRiskIndex(lot, mates)` helper used by both) so advisory and gate cannot drift.
- **Positive regression**: clean corn lot stored beside a high-risk mate → readout index and `sampleGradeSuspected` equal the gate's.
- **Negative regression**: dry, cool, isolated lot → `dry_safe`, `sampleGradeSuspected: false`, gate premium.

## Low

### F2 — Next-day spoilage readout omits the bin-prep multiplier and night branch dispatch

- **Where**: [[src/farmbench/engine/drying.ts#grainStorageRiskReadout]] (`drying.ts:1801-1812`) versus [[src/farmbench/engine/drying.ts#grainNightShrinkLoss]] (`:333-379`) with `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` (`:613`) and the storage-sensitive branch (`:746`).
- **Detail**: the readout always estimates 24 h of the wet-bin curve with the default prep multiplier; the Night path chooses staged-outdoor, wet-bin, neglected or prepped branches.
- **Ledger/NAV effect**: none directly; `nextDaySpoilagePct` can understate the Night loss.
- **Evidence class**: source-verified.
- **Fix**: pass the structure's `binPrepSpoilageMultiplier` into the readout, or reuse `grainNightShrinkLoss` for the one-day estimate.
- **Positive regression**: neglected, storage-sensitive bin → readout matches one-night Night loss within rounding.
- **Negative regression**: prepped, ordinary bin → unchanged baseline.

### F3 — Dockage/inspection readout uses a third mycotoxin formula

- **Where**: `src/farmbench/engine/observe-views-slices.ts:316-329`.
- **Detail**: hard-coded 20 C and no catalog handling profile, compared to `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`.
- **Ledger/NAV effect**: none directly; `inspectionRecommended` can miss a warm or mould-prone lot.
- **Evidence class**: source-verified.
- **Fix**: call the shared `lotMycotoxinRiskIndex` helper (or `ownMycotoxinRiskIndexForCoStorage`) instead of the inline curve.
- **Positive regression**: 16% oats at 30 C with 40 wet hours → same index as the sale gate.
- **Negative regression**: dry, cool corn → risk 0, no inspection recommendation.
