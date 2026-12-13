# Stage 1 - longest course

Scenario: a herd has several overlapping treatments and the agent expects a
short or completed course to clear the sale.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/compliance-trade.md#Food safety` - withdrawal gates animal sales.
- `lat.md/livestock-systems.md#Disease and health`.

## Source chain

- `withdrawalTicksRemaining`
  (`src/farmbench/engine/livestock-health.ts:175-185`) =
  `max(0, startedTick + withdrawalTicks - currentTick)`; it rejects an invalid
  clock with `ToolInputError`.
- `checkLivestockSaleAllowed`
  (`src/farmbench/engine/livestock-health.ts:201-245`) iterates every record for
  the group and keeps the **longest** remaining course:
  `if (left > remaining) { remaining = left; blocking = record.id; }`
  (lines 224-230), returning `WITHDRAWAL_BLOCKED` with the blocking id.
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1817-1858`)
  repeats the same max rule for group records and then for individual animals
  (`checkAnimalSaleAllowed`, `livestock-cohorts.ts:741-752`).
- `matchingWithdrawalActive` (`src/farmbench/engine/food-safety.ts:77-102`) uses
  `herdWithdrawalActive` (lines 61-69), a boolean over any unfinished treatment.

## Observed outcome (from source)

- Two courses, one short and one long: the sale is blocked for the long
  remainder, and the long treatment id is reported.
- A completed short course cannot mask an outstanding long one.

## Classification

**Held.**
