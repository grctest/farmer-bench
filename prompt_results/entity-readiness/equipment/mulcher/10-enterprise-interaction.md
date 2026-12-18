# Stage 10: Interaction with the crop and enterprise served

**Stage verdict: Partially functional.** Evidence class: **source-verified**. Persona seed `mulcher-audit-seed-1`; no dispatcher probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `terminate_intercrop`, work-order tools, `plant_intercrop` registered |
| Reachable | PASS | cover eligibility/age/acres gates before work order creation |
| Executed | PASS | completion handlers move cover, soil N, residue, field history |
| Effective | PARTIAL | two termination authorities disagree on N basis; possible double-credit |
| Observable and recoverable | PASS | `coverMix` before/after truth, NOT_A_COVER code, notices |
| Settled and durable | PASS | once-per-crop-year field history and ledger service credit |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Work-order path:** `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` branch `order.operation === 'terminate_cover'` (line 1621) calls `applyCoverTermination` then, if a live intercrop exists, `terminateIntercrop` (line 1636). `applyCoverTermination` (lines 1447–1559) banks biomass-scaled N via `applyCoverTerminationNitrogen`, residue += biomass × 0.6, weed-seedbank factor, one-time 5,000¢/ac `soilServiceCreditCents` posted once per field-year with a history watermark.
- **Tool path:** `src/farmbench/engine/intercropping.ts#terminateIntercrop` (lines 427–475) checks field/intercrop existence, `terminatedYearIndex`, 30-day minimum age (`INTERCROP_MIN_TERMINATION_AGE_DAYS=30`), then banks `profile.nitrogenCreditKgHa` (clover 55 / vetch 70 / cereal rye 25 / etc.) via `applyNutrients` and residue += `forageKgHa × 0.6`, zeroing forage and stamping termination year/day.
- **Clearing:** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` handles `effectData.kind === 'terminate_crop'` (lines 1778–1789) by clearing the crop stand; the scheduler calls both completion functions (scheduler/index.ts lines 2616 and 2689), so N/residue and stand clearing both persist.
- **Mulch bonus:** `crop-completion.ts#mulchBeforeTill` (lines 985–999) reads persisted `lastMulchYearIndex/lastMulchDay` written by the mulch branch of `applyFieldOperationCompletion` (lines 2136–2142) and earns +2.5% on `MULCH_BONUS_CROPS`; no caller label is honoured. `establishmentBonusPct` caps legs at +5%.
- **Observation:** `observe.ts#FieldView.coverMix` reports `forageKgHa`, stage, `terminationWindow`, `serviceCreditCents` (lines 1097–1108) and `residueKgHa` (line 1114), built in `observe-views.ts` (lines 3443–3449) so the agent sees before/after N/residue.
- **Wrong-field/immature:** `NOT_A_COVER` (`registry-work-orders.ts#coverTerminationEligible`, lines 193–212) refuses termination of a non-cover stand; `terminateIntercrop` refuses unknown field and pre-30-day cover; effects persist through `runTick` (which asserts invariants).
- **Evidence class:** source-verified.

## Entity-specific checks

- Both termination paths move cover state, N, residue and field history; mulch before till earns the establishment leg.
- `buildObservation` reports before/after N and residue and the termination window.
- Fields with a `cover_mix` stand and an intercrop companion can receive both the biomass-scaled credit (`applyCoverTermination`) and the fixed species credit (`terminateIntercrop`) in the same work order — a dual-authority inconsistency (MULCHER-M-03).

## Resolved since prior audit

- TERMINATE-COVER-LOOP and MULCH-BONUS are resolved: both operations are real and the +2.5% mulch-before-till leg is persisted and scored.

## Findings

- **MULCHER-M-03 (Medium, open):** dual cover-termination N authority (fixed species credit vs biomass-scaled) and potential double-credit when both seams coexist. See [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
