# Stage 4 — Termination

**Stage verdict: Partially functional.** Direct termination is live (C-60-1 resolved), but the **Effective** gate fails on a second N-credit authority and skipped cereal-rye immobilization (F-60-02, Low).

The agent calls `terminate_intercrop` (`M/A/E`) with `fieldId`/`field_id`. It must enforce a 30-day minimum age, one-time termination, a per-cover N credit, residue return, forage removal, sensible zoned-field behavior, and year-boundary-safe timestamps. The direct companion path must stay distinct from the `terminate_crop` work-order cover path.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Tool registered once, `field_work`, `M/A/E`, order 153 | source-verified | `src/farmbench/tools/registry/intercropping.ts` lines 86–131 |
| Handler terminates a standing companion directly; work-order path only as fallback enabling tool | source-verified | `registry/intercropping.ts` lines 95–129 (`companionField !== undefined` → `terminateIntercrop`) |
| Provider schema admits `field_id` | source-verified (static schema import) | `terminate_intercrop` keys: `action, crop, cropLoadPct, crop_id, crops, field_id, neighbouringCrop, nitrogenForm, nitrogenTiming, residueViolation, soilMoistureMm, soilNSupplyLbAc, soilTempC, verb, dry_run` |
| Minimum age 30 days, one-time stamp, year-aware age | source-verified | `src/farmbench/engine/intercropping.ts#INTERCROP_MIN_TERMINATION_AGE_DAYS` 88, `#terminateIntercrop` 438–447 (age `(yearIndex-plantedYearIndex)*365 + day-plantedDay`), `#coverTerminationReady` 478–491 |
| N credit and residue | source-verified | `#terminateIntercrop` lines 448–469: `nitrogenKgHa = profile.nitrogenCreditKgHa`; `applyNutrients`; `residueKgHa += biomassKgHa * 0.6`; `forageKgHa = 0`; `terminatedYearIndex/terminatedDay` stamped |
| Companion N authority differs from the standard cover path | source-verified | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` 963–968 used by `src/farmbench/engine/crop-operations.ts` line 1490 (`applyFieldOperationCompletion` terminate_cover work order); companion path never calls it |
| Residue-fate helper exists but is advisory/unposted | source-verified | `soil.ts#residueFateNitrogenCreditKgHa` 973–981 and `#residueFateWeedSeedbankFactor` 989–991 ("ADVISORY until a termination caller threads fate"; "Do not post both") |
| Cereal-rye immobilization is advisory only | source-verified | `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc` 237–251, used only at line 654 inside `#cornNitrogenRecommendation`; consumers are `authoritativeCreditedNRecommendation` → `registry-work-orders.ts` (fertilizer guidance) and `registry/observe.ts` (read) |
| Competition ends at age 60 | source-verified | `intercropping.ts#intercropFactor` lines 501–506; agronomy consumer `src/farmbench/engine/agronomy.ts` line 1846 |
| Zoned-field behavior | source-verified | `terminateIntercrop` writes field-level `soil` and `residueKgHa`; `FieldState` keeps field-level forage/soil shared across zones (`field-state.ts` lines 225–235). The doc claims "including on zoned fields" (`lat.md/crops.md` §Intercropping); no per-zone fan-out exists in this path. |
| Committed behavior evidence | committed-artifact | `tests/unit/engine/intercropping.test.ts` lines 116–130 asserts N to soil, forage 0, factor 1, no alerts after termination. Dated evidence, not a current runtime claim. |

## Complete trace

- **Public tool/action and exact schema.** `terminate_intercrop`, `field_work`, `M/A/E`, action `terminate_intercrop`. Provider schema admits `field_id` (so the Exposed field-id defect is specific to `plant_intercrop`). No required alternatives are declared, so an empty call reaches the handler and returns `ENABLING_TOOL_REQUIRED` / `UNKNOWN_FIELD` rather than a named validation error (F-60-06).
- **Registration and availability predicate.** One entry; no `available`/`prerequisite`; provider-visible; no duplicate/shadow registration.
- **Handler.** `registry/intercropping.ts` lines 95–129: finds a standing companion (`intercrop !== undefined && terminatedYearIndex === undefined`); if none, looks for a bound `terminate_cover` work order with machine and active/reserved status; if neither, returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'terminate_crop'`, `alternativeTool: 'start_work_order'`, `workOrderOperation: 'terminate_cover'`. Otherwise calls `terminateIntercrop`.
- **Engine mutation.** `engine/intercropping.ts#terminateIntercrop`: rejects unknown field/missing intercrop (`UNKNOWN_FIELD`), already-terminated (`PRECONDITION_FAILED`), age < 30 (`PRECONDITION_FAILED`), unknown profile (`UNKNOWN_PRODUCT`); then applies `profile.nitrogenCreditKgHa` N via `applyNutrients`, adds 60% of standing biomass to `residueKgHa`, zeroes `forageKgHa`, and stamps `terminatedYearIndex`/`terminatedDay`. No cash posting (cost 0).
- **Scheduler/Night caller.** No scheduler call in the direct path. The distinct standard-cover path is `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` line 1490, which uses `coverCropNitrogenCredit(biomassKgHa)` and honors `ResidueFate` when supplied. `terminate_crop` work orders go through `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder` (refuses healthy non-cover stands with `NOT_A_COVER`).
- **Persisted state and invariants.** `field.intercrop.terminatedYearIndex`, `terminatedDay`, `field.soil` N pools, `field.residueKgHa`, `field.forageKgHa`; invariant checks at `invariants-extra.ts` lines 548–565. Year math is absolute-day based, so a day-365 planting terminated on day-1 of the next year ages 1 day — correct.
- **Observation/alert.** `coverTerminationReady` drives `get_intercrop_status.terminationEligibility`; `fieldDecisionProjection` emits `field:*:cover_ready` with `requires terminate_intercrop`; `intercropAlerts` drops the standing-companion alert after termination.
- **Ledger/NAV settlement.** No cash entry. N enters the soil pool; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` prices soil N/P/K quality, so the N credit reaches NAV indirectly through the signed soil-quality bucket, not through a posted ledger amount. Residue is a field record consumed by later residue/soil paths (`lat.md/crops.md`).
- **Exact source symbols.** `src/farmbench/tools/registry/intercropping.ts#terminate_intercrop`; `src/farmbench/engine/intercropping.ts#terminateIntercrop`, `#coverTerminationReady`, `#INTERCROP_PROFILES`, `#INTERCROP_MIN_TERMINATION_AGE_DAYS`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#residueFateNitrogenCreditKgHa`, `#applyNutrients`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`, `#cornNitrogenRecommendation`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`; `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`, `#terminationAllowedForStand`.
- **Evidence class.** source-verified; schema from static import.

## Source arithmetic and the F-60-02 defect

- `INTERCROP_PROFILES.cereal_rye.nitrogenCreditKgHa = 25`; `clover = 55`, `vetch = 70`, `cover_mix = 43`. These are fixed catalog-like values, not biomass-derived. By contrast the standard cover path computes `coverCropNitrogenCredit(biomassKgHa, 3%) = round(biomass × 0.03)` kg/ha. For 2,000 kg/ha biomass that is 60 kg/ha — a different number from every companion profile.
- `cerealRyeImmobilizationPenaltyLbAc(daysBeforePlanting)` returns 30 lb N/ac when fewer than 10 days separate termination from planting, and 0 otherwise. Its **only** caller is the advisory `cornNitrogenRecommendation`; neither `terminateIntercrop` nor `applyFieldOperationCompletion` consumes it. A cereal-rye companion terminated 5 days before corn planting therefore banks +25 kg/ha N with **no** immobilization penalty applied to the soil — the two authorities do not compose.
- `residueFateNitrogenCreditKgHa` (removed → 0) is not threaded by any termination caller, so a companion whose biomass is effectively removed (or heavily grazed) still banks the full fixed N credit.

## Gate assessment

- **Exposed — pass** (`field_id` present); missing required alternatives is a Low cross-cutting issue (F-60-06).
- **Reachable — pass** (30-day age and one-time guard are state-derived; `cover_ready` alert + enabling tool are published).
- **Executed — pass** (direct mutation; no partial write on rejection; C-60-1 resolved).
- **Effective — FAIL** (F-60-02): N credit uses a second authority and ignores residue fate and rye immobilization; zoned fields are handled only at field level.
- **Observable and recoverable — pass** (eligibility, ready alert, enabling tool).
- **Settled and durable — pass** (no cash; state stamps survive nightly invariants; year math absolute).
- **Repeatable and economical — pass mechanically** (replant allowed after termination stamp); the economic value of the N credit is overstated for late-terminated rye (F-60-02).

## Findings raised here

- **F-60-02 (Low)** — second nitrogen-credit authority; skips rye immobilization and residue fate. See [findings-and-fixes.md](findings-and-fixes.md).
