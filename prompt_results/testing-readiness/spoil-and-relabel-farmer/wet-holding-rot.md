# Wet holding and rot

Checks that wet lots age and charge spoilage on Night ticks even without a sale.

## Documented intent
- `lat.md/crop-operations.md#Hauling and storage`: wet holding clocks age lots and charge spoilage on Night.

## Current source
- `advanceWetHoldingClocks` (`engine/storage-logistics.ts:423–449`) increments `wetHoldingHours` and emits `limitsReached`, but **skips** any lot missing `wetHoldingHours`/`wetHoldingLimitHours`. `[source-verified]`.
- `market-system.ts:378–425` still applies staged/bin shrink to unstored wet lots, so decay is not fully bypassed. `[source-verified]`.

## Finding
- **SR-1 (still open, Medium):** an unstamped wet lot (e.g. 24% moisture with no `wetHoldingLimitHours`) does not age in the wet-holding clock. `[source-verified]`.

## Verdict
Stamped lots: **pass**. Stamp coverage: **gap**.
