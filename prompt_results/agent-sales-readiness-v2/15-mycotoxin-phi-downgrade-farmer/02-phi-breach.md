# Stage 2 — PHI breach

**Question:** trace `phiViolated`; does harvesting inside a spray interval
actually flag the lot and block or penalise its sale?

## What the docs say

- `lat.md/compliance-trade.md` (Application label checks): the label gate is
  "the single gate" and PHI is one of its reasons (`src/farmbench/engine/application-constraints.ts#checkApplicationLabel`).
- `lat.md/tool-domains.md` (Work-order tools): the default blocking label set is
  `PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`
  (`src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`).
- `lat.md/spatial-realism.md` and `lat.md/crop-operations.md` describe zoned
  harvest gates as `ZONE_NOT_MATURE`, `ZONE_PHI_BLOCKED`, `ZONE_FAILED`.

## Live-caller chain

1. Whole-field harvest completes through the scheduler:
   `src/farmbench/engine/scheduler/index.ts#runScheduler` →
   `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
   (line ~1738) → `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`
   (line ~1833).
2. Inside `applyHarvestCompletion` the PHI scan walks completed `spray` work
   orders on the field (`crop-completion-harvest.ts` lines ~861-885):
   `daysSince = harvestOrdinal - appliedOrdinal`, and
   `daysSince >= 0 && daysSince < label.phiDays` sets `phiViolated`.
3. `phiViolated` then:
   - forces `grade: 'sample'` on the minted lot (line ~1446),
   - stamps `harvestReport.phiViolated: true` (line ~1495),
   - records a `spray_label` violation through
     `src/farmbench/engine/compliance.ts#recordViolation` (lines ~1751-1790).
4. The violation is priced by
   `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`:
   a seeded nightly inspection at the published 10% base rate, multiplied by
   `1 + 0.15 × repeat offences`, with `spray_label` fined 5,000 cents
   (`src/farmbench/engine/compliance.ts`) times `1 + 0.25 × repeat`, posted
   through `payOrAccrue` (so a cash-poor farm accrues the fine as a payable).
5. The lot grade reaches price through `src/farmbench/engine/drying.ts#effectiveGradeForLot`
   → `src/farmbench/engine/markets.ts#spotQuoteForLot` → `#sellSpotLot`.

## Verdict

**Works, but the penalty is not monotone.**

- The violation is *enforced at harvest*, not merely recorded: the lot is
  minted `sample` and the violation is queued for inspection. A zoned harvest
  inside PHI is hard-blocked earlier by `src/farmbench/engine/crop-zones.ts#harvestZone`
  (`ZONE_PHI_BLOCKED`, published through `src/farmbench/engine/zone-fanout.ts`).
- **M-01 (High): the PHI ternary can improve the lot.** The code is
  `grade: phiViolated ? 'sample' : worstGrade([...])`, not
  `worstGrade([phiViolated ? 'sample' : null, ...])`. `sample` carries a 0.15
  haircut (`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`) while
  `sprout_damaged` is 0.25, `heat_damaged` 0.30, `smoke_damaged` 0.35, `C` 0.28
  and `processing` 0.60. A wet, sprouted wheat lot harvested inside a PHI window
  is therefore graded *better* than the same lot harvested legally.

  Fixed-input probe:

  ```text
  bun -e "import {GRADE_DISCOUNTS, worstGrade, DEFAULT_GRADE_DISCOUNT} from './src/farmbench/engine/grade-discounts.ts'; ..."
  {"natural":"sprout_damaged","naturalDiscount":0.25,"sampleDiscount":0.15,
   "phiForcedGrade":"sample","verdict":"PHI-violation IMPROVES the lot vs natural grade"}
  ```

- **M-06 (Medium): PHI is invisible before harvest.** `harvest_field` is never
  blocked or warned for PHI (`src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
  has no PHI gate), the observation publishes no `phiUntilDay`, and the zoned
  path blocks while the whole-field path prices. The spray-side PHI check also
  only evaluates a harvest day when a pending harvest order exists
  (`src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`),
  so the two halves of the gate depend on different preconditions.

## Fixes

- `crop-completion-harvest.ts#applyHarvestCompletion`: replace the ternary with
  `worstGrade([phiViolated ? 'sample' : null, crackedDowngrade, maltingGrade, combinedGrade, sproutGrade, quality.grade, harvestMoistureGrade])`.
- `registry-work-order-harvest.ts#createHarvestWorkOrder`: derive `phiUntilDay`
  from the latest completed spray + `CROP_PROTECTION_LABELS` and return a
  `PHI_ACTIVE` warning (or block with an explicit override, matching the zoned
  gate).
- `observe-alerts.ts#fieldDecisionProjection`: add `phiUntilDay`/`phiBlocked`
  beside `sprayResistance.lastSpray` so the interval is a decision, not mental
  arithmetic.

## Evidence

Source-verified: `engine/crop-completion-harvest.ts#applyHarvestCompletion`,
`engine/crop-completion.ts#applyCropWorkOrderCompletion`,
`engine/scheduler/index.ts#runScheduler`, `engine/crop-zones.ts#harvestZone`,
`engine/zone-fanout.ts`, `engine/compliance.ts#recordViolation`,
`engine/finance/compliance-night.ts#inspectionLotteryNight`,
`engine/application-constraints.ts#harvestAllowed`.
Fixed-input probe: `grade-discounts.ts#GRADE_DISCOUNTS`/`#worstGrade` (output above).
