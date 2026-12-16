# Findings and fixes - `logistics` role

## LOG-A1 - All crops are weighed at 56 lb/bu in the truck gates (High)

- Evidence: `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`src/farmbench/engine/elevator.ts:40`) is applied unchanged in `haulLoadGate` (`src/farmbench/engine/crop-haul.ts:410`, `:419`) and in the scheduler gross-lb calculation (`src/farmbench/engine/scheduler/index.ts:445`). Corn is 56 lb/bu, but wheat/soybeans are 60 and oats 32, so a wheat load is under-weighed by ~7% and can pass the 80,000 lb GVW and spring axle gates while legally overloaded; oats are over-weighed and refused early.
- Fix: Resolve a per-crop test weight from the crop catalog (add `test_weight_lb_per_bu` to the crop catalog schema/data) and pass it into `haulLoadGate` and the scheduler gross-lb helper instead of `DEFAULT_BUSHEL_WEIGHT_LB`.
- Positive regression: A 1,000 bu wheat haul is refused at the same bushel count where 1,000 bu corn is accepted.
- Negative regression: Corn loads are unchanged at 56 lb/bu and an oats load is accepted at a higher bushel count.

## LOG-A2 - Queue wait is modelled but not a driver-hour cost in the audited path (Medium)

- Evidence: Elevator queue states exist, but no queue-hours term was found in `updateWorkerDay`/`withinOperatorDailyShiftCap` (`src/farmbench/engine/labor.ts:171-191`, `:562-581`).
- Fix: Charge queue time to the driver's daily seam or document it as an elevator-side delay only.
- Positive regression: A 2 h queue consumes 2 h of the driver's 1.5x shift band.
- Negative regression: Empty queue leaves hours unchanged.
