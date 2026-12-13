# Stage 3 - Compliance gate

Question: `deadStockCompliance` - does non-compliance mutate state or only log a notice?

## What works

- `deadStockCompliance(severity, hoursElapsed)` is a pure predicate (`src/farmbench/engine/waste-system.ts:372-380`) used by `disposalClock` and `staleDisposalClock`; the state change happens in their callers, which is the right split.
- Non-compliance mutates real state on several paths:
  - `manage_livestock action:dispose` charges `LATE_DISPOSAL_FINE_CENTS` to `losses` and drops herd health by 2 when `DISPOSAL_LATE` (`src/farmbench/tools/registry/animal-care.ts:736-760`).
  - Night compounding posts `DISPOSAL_COMPOUND` to the ledger, applies a neighbour-standing hit and seeds an outbreak (`src/farmbench/engine/livestock-husbandry.ts:1670-1780`).
  - The waste inspection charges the missed `dead_stock` duty through `chargeWasteDuty` (`waste-system.ts:686-700`).
- A paid disposal clears the carcass records and therefore the sale gate (`animal-care.ts:753-775`).

## What is broken or missing

- No notice-only defect found: every non-compliance leg observed posts cash/loss, standing or disease state.
- The compound path is once-keyed per death movement (`disposalSettlementKey`, `livestock-husbandry.ts:1530-1535`; `disposalCompoundedMovementIds`), so it cannot double-charge on replay - correct.

## Fix

No fix required for this stage.
