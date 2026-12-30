# Settings, hygiene and calibration

## Scope

Verify cadence is 2–3 milkings/day consuming the published 2–3 h/day per 40
cows, that the engine enforces the chosen cadence in mastitis risk (.004/day at
2×, .008/day at 3×), that frequency is persisted rather than a caller label,
whether `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` /
`applyCalibrationConsequences` give the parlor a live calibration seam, and that
withdrawal gates read real treatment state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `set_milking` is a `manage_livestock` action; the schema types `times_per_day` as integer 2–3 (`input-schema-fallbacks.ts`, `TYPED_TOOL_ARGS`). `calibrate_equipment` includes `milking_parlor` in its description and `CALIBRATION_KINDS`. Evidence: source-verified. |
| Reachable | Pass | `setMilkingLivestock` persists `milkingsPerDay` on the herd (validates 2|3). `calibrate_equipment { kind: 'milking_parlor', machineId }` checks the machine is a parlor and charges worker/owner hours. Evidence: source-verified. |
| Executed | Pass | `dailyMilkKg(cow, milkingsPerDay)` applies the 1.15× factor for 3×; `livestock-tick.ts` uses `(milkings === 3 ? 0.008 : 0.004)` as the seeded mastitis draw threshold. `collect` reads `parlor.calibrationDays?.['milking_parlor']` through `calibrationDue` and raises `sccApplied = (herd.scc ?? 100) + 120`, multiplies `componentMultiplier`/`netMultiplier` by 0.9, and posts a `CALIBRATION_STATUS` notice. Evidence: source-verified. |
| Effective | Partial | Mastitis risk, frequency yield and the calibration penalty are real; `set_milking` persists the cadence. But the cadence is not a session cap, and the fresh-parlor default (`?? 0`) makes a year-1+ purchase immediately overdue. `linerHours` accumulates without a consumer. Evidence: source-verified. |
| Observable & recoverable | Pass | `parlourCrew`/machine observation exposes `calibrationDays` and projected calibration due/overdue state; the `CALIBRATION_STATUS` notice names `calibrate_equipment kind=milking_parlor`. Withdrawal is disclosed by `withdrawalCauseView` and `get_herd_status`. Evidence: source-verified. |
| Settled & durable | Pass | `milkingsPerDay`, `calibrationDays`, `vacuumKpa`, `linerHours` persist; `invariants-livestock.ts` rejects out-of-range cadence. Evidence: source-verified. |
| Repeatable | Pass (source) | `calibrate_equipment` resets `calibrationDays.milking_parlor` and `linerHours`. Evidence: source-verified. |

## Trace

Cadence: `manage_livestock action=set_milking` →
`setMilkingLivestock` (`registry-livestock-husbandry.ts`) → `herd.milkingsPerDay`
→ `livestock-tick.ts` mastitis draw and frequency yield → observation
`milkingsDue/Done/Missed`.

Calibration: `collect` → `calibrationDue('milking_parlor', stamp, ordinal)` →
`sccApplied` (`+120`) → `deriveMilkComponents`/`milkComponentPricing`
(×0.9) → `CALIBRATION_STATUS` notice; `calibrate_equipment` →
`machine.calibrationDays.milking_parlor = ordinal`, `vacuumKpa = 42`,
`linerHours = 0` → `updateWorkerDay` + owner hours.

Withdrawal: `collect` → `checkLivestockSaleAllowed` (herd treatments) and
`saleGateForHerd(herd, treatments, ticks, animalIds)` → `WITHDRAWAL_BLOCKED`,
`WITHDRAWAL_ACTIVE` or `COHORT_MIXED_WITHDRAWAL`; a blocked milk draw is
decremented from the bucket with no ledger posting.

## Verdict

**Partially functional** (source-verified): cadence, mastitis risk and the
calibration/withdrawal seams are live; the calibration default and liner/vacuum
wiring are partial.

## Findings

- **MP-F06 (Medium)**: fresh parlor default `0` makes a parlor purchased in
  year ≥1 immediately calibration-overdue.
- **MP-F09 (Low)**: `linerHours`/`vacuumKpa` have no consumer beyond display.
- **MP-F10 (Low)**: `applyCalibrationConsequences` has no `milking_parlor`
  branch; the penalty is inline in collect.
- **MP-F04 (Medium)**: the 2–3× cadence is not enforced as a daily cap.

