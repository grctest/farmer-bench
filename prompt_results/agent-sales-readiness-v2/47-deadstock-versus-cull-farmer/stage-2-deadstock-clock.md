# Stage 2 - Deadstock clock

Question: `deadStockDeadlineHours` - does it produce a live, enforceable deadline the agent can act on?

## What works

- `deadStockDeadlineHours(conditionSeverity)` returns a value inside the published 24-72 h window (`src/farmbench/engine/waste-system.ts:359-369`), and `deadStockConditionSeverity` derives severity from persisted disease severity or health (`waste-system.ts:341-357`).
- The clock has live callers on every relevant path:
  - `disposalClock` in `src/farmbench/engine/livestock-husbandry.ts:1506,1585-1586` decides `DISPOSAL_OK` vs `DISPOSAL_LATE` with a fine.
  - `staleDisposalClock` (`livestock-husbandry.ts:1572-1600`) finds deaths past the deadline for the Night compounding charge.
  - `predation.ts:849` applies the same deadline to predation carcasses.
  - Observation computes it per herd (`observe-views.ts:1174`).
- Enforcement is real, not notice-only: the Night waste inspection adds `dead_stock` to the missed-duty set and charges it (`waste-system.ts:651-700`), and `settleDisposalCompounding` posts a geometric charge, cuts neighbour standing and seeds an enteric outbreak (`livestock-husbandry.ts:1670-1780`, `DISPOSAL_COMPOUND_BASE_CENTS` 1500, growth 1.5/day, cap 30,000).

## What is broken or missing

- **The Night waste inspection uses a fixed 0.5 severity** (`deadStockDeadlineHours(0.5)`, `waste-system.ts:662`) while `disposalClock`, `staleDisposalClock` and observation use the herd's actual condition severity. A herd with severity 0.9 has a 67 h deadline elsewhere but is judged at 48 h by the inspection. See FB-47-02.

## Fix

Compute severity per herd in the inspection loop from `deadStockConditionSeverity({healthPct, diseaseSeverity})` instead of the constant 0.5, so one deadline authority governs disposal, compounding, observation and inspection.
