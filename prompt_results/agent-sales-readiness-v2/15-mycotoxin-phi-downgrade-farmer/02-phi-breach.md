# PHI breach

## Scope

Trace `phiViolated`; does harvesting inside a spray's pre-harvest interval flag the lot and block or penalize its sale?

## Source chain (`source-verified`)

- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` publishes `phiDays` per crop-protection product (e.g. `herbicide-broadleaf` 30 days).
- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (lines 939-970) walks completed `spray` work orders on the same field, converts their `lastProgressTick` with `clockAtTick`, and compares `harvestAllowedOrdinal(appliedOrdinal, label.phiDays, harvestOrdinal)`.
  - On a breach it sets `phiViolated = true` (line 965).
  - At lot creation (line 1531) it forces `grade: phiViolated ? 'sample' : worstGrade([...])`.
  - It persists `harvestReport.phiViolated: true` (line 1581).
  - When `phiViolated` is true it calls `recordViolation(state, { kind: 'spray_label', fieldId })` (lines 1850-1890) instead of the clean return.
- `recordViolation` (`src/farmbench/engine/compliance.ts:1122`) appends an uninspected violation; it does not block or price immediately.
- Pricing happens at sale: `spotQuoteForLot` (`src/farmbench/engine/markets.ts:860`) calls `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1474`), which returns the persisted `sample` grade, and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:645`) applies `qualityAdjustedPriceCents` — `sample` is a 15% haircut (`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`).
- The Night inspection lottery (`src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`, line 14) inspects uninspected violations at a 10% nightly base probability and fines `INSPECTION_FINE_CENTS.spray_label = 5000` (`src/farmbench/engine/compliance.ts:870`), plus `recordViolationReputation` (`src/farmbench/engine/reputation.ts:277`).

## Source divergence — zone harvest blocks, whole-field harvest downgrades

`src/farmbench/engine/crop-zones.ts#harvestZone` throws `ZONE_PHI_BLOCKED` when `isZonePhiBlocked(zone, day, yearIndex)` is true (lines 1347-1351) and hardcodes `const phiViolated = false; // blocked above` (line 1416). A zoned harvest therefore cannot breach PHI at all, while a whole-field harvest always succeeds and takes the `sample` haircut. Two harvest paths enforce the same rule differently.

## Runtime probe (seed 1) — `runtime-probed`

Harness: `createRun({ seed: '1' })`, a 40-acre mature corn stand (`createCropStand` + `stage: 'mature'`, day 250 evening, tick 998), then `applyCropWorkOrderCompletion` for harvest. Treated case adds a completed `spray_field` work order (`herbicide-broadleaf`, `lastProgressTick: 992` = day 249 morning). Both lots were sold through the dispatcher with `sell_spot` (`lotId`, `quantity`).

| Case | Lot grade | `harvestReport.phiViolated` | Violation | `sell_spot` | Effective price | Revenue | Cash delta | NAV delta |
|---|---|---|---|---|---|---|---|---|
| No spray (control) | null (quoted US No. 1) | absent | none | OK | 460 c/bu | 3,312,000 c | +3,303,720 c | −8,267 c |
| Spray day 249, harvest day 250 | `sample` | true | `spray_label` (uninspected) | OK | 391 c/bu | 2,815,200 c | +2,808,162 c | −503,032 c |

- The PHI lot was **not blocked**; it settled at the sample-grade quote (460 × 0.85 = 391) and cost **495,558 c of revenue** (≈ $4,955.58) plus the sale friction difference.
- `lot.valueCents` at harvest was identical for both (3,312,000 c), so pre-sale NAV is identical (25,621,440 c); the penalty is realized only at settlement (NAV delta −503,032 vs −8,267).
- With `inspectionProbability: 1`, the recorded violation was inspected with `fineCents: 5000`, notice `INSPECTOR fined a spray_label violation (5000c)`, and a regulator reputation hit via `recordViolationReputation`.

## Verdict for this stage

**Working (penalized, not blocked) — with one path divergence.**

- The prompt's "block or penalize" is satisfied by a real priced penalty that reaches cash.
- The zoned-harvest path blocks the same action outright; an agent using default zoned fields gets `ZONE_PHI_BLOCKED` instead of the sample-grade lesson.
- A held PHI lot is still carried at par in NAV until sold (see [findings-and-fixes.md](findings-and-fixes.md) F-04).

## Suggested fix

- Align the two harvest paths: either let whole-field harvest block PHI (matching `lat.md` zone semantics) or remove the `ZONE_PHI_BLOCKED` hard gate and let `harvestZone` stamp `phiViolated`/`sample` as whole-field harvest does.
- Add a sample-grade valuation adjustment for held inventory so NAV reflects the already-persisted downgrade.
