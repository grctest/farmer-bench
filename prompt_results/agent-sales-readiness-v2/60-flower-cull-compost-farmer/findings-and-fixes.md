# Findings and fixes - flower-cull-compost farmer (prompt 60)

Severity: high = value flow wrong/unreachable; medium = reachable but mis-wired; low = polish/consistency. Source-only run; runtime not re-probed. Each finding names a file/symbol pair and its live-caller chain; no fixed-seed observed result is claimed.

Counts: **0 high, 3 medium, 2 low, 1 informational.**

## Medium

### F1 - Flower cull cannot be composted

- Evidence: `src/farmbench/engine/manure-storage.ts#buildCompostPile` (`:861-930`) requires a manure facility level and draws only from the manure pool/store (`removeManureFromPool`, `drawManureFromStorage`); no flower inventory lot is read. Tool: `manage_manure` (`tools/registry/manure-storage.ts:85`). No flower-cull product exists under `catalog/data/products/`.
- Impact: the cull-to-compost half of the boundary is missing wiring; the only cull exit is costed disposal through a donation/forced-sale attempt.
- Fix: accept a named inventory lot as an alternative feedstock source in `buildCompostPile` (and record a feedstock kind), or add a flower-cull product plus a compost intake entry; keep `COMPOST_FINISHED_SHARE = 0.55` as the mass authority.

### F2 - No flower-cull waste duty

- Evidence: `src/farmbench/engine/waste-system.ts#WASTE_DUTY_KINDS` (`:91-103`) and `WasteDutyKind` (`:77-88`) have no flower duty; `chargeWasteDuty` (`:172-195`) prices only the listed kinds; the inspection sample is `WASTE_INSPECTION_SAMPLE_SIZE = 3`.
- Impact: unmanaged cull flowers are not levied or standing-hit by the waste system, contradicting the "waste duties" half of the lens.
- Fix: add `flower_cull` to `WasteDutyKind`/`WASTE_DUTY_KINDS` with a published cost band, and include it in the Night inspection sample when cull lots are held unmanaged.

### F3 - Cull routing depends on where the cull grade is stored

- Evidence: `food-safety.ts#lotGradeHoldQuarantineBlock` refuses grade `cull` (`UNSOUND_LOT_GRADES`, `:486-495`, `:551-588`) before `market-channels.ts:660-675` can route to the `flower_cull` channel (`markets.json:118-133`); a snapshot-only cull with a sound stamped grade passes and can sell. `markets.json` `flower_cull` has no TypeScript reference.
- Impact: the same cull condition is blocked or sold for cash depending on representation; the dedicated cull channel is effectively unreachable for a stamped cull.
- Fix: make the cull channel an explicit exception in the unsound gate (disposal sale) or remove it and route all cull through `disposeFlowerLot`; derive the cull status from one authority (`persistedFlowerSaleGrade`).

## Low

### F4 - `expiredProductApplied` has no production caller

- Evidence: `waste-system.ts:388-393`; only re-exported at `public/engine.ts:490` and tested in `tests/unit/engine/waste-ancillary-income.test.ts`.
- Impact: advisory/no-caller helper (the prompt's "zero callers" class). Ranked low, not high, because it is a trivial boolean predicate with no value path.
- Fix: wire it into the flower expiry check or remove it.

### F5 - Flower budget counts a missing grade as sound

- Evidence: `flower-enterprise.ts:796` counts cull as `(lot.grade ?? snapshot) === 'cull'`, while `persistedFlowerSaleGrade` (`flower-quality.ts:240-254`) floors an unrecognised grade to `cull`.
- Impact: a lot with no valid grade is counted as sound in the budget but priced as cull at sale.
- Fix: use `persistedFlowerSaleGrade` in the budget counter.

## Informational

- **F6 - `GRADE_DISCOUNTS` already covers flowers.** The table has `florist_a: 0`, `florist_b: 0.08`, `florist_c: 0.22`, `cull: 0.65` (`grade-discounts.ts`), so the prompt's suspected missing flower-cull grade does not exist in the current tree; the cull path does not fall to `DEFAULT_GRADE_DISCOUNT`.
