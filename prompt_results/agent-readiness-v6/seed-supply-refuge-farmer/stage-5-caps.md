# Stage 5 — Caps

## Stage verdict: Partially functional

Stock caps, safe-integer quantities and on-hand-plus-incoming reads are implemented; caller-supplied stock overrides remain the only defect.

## Scope

Verify category stock caps, positive safe-integer quantities, on-hand plus incoming inventory, and honest buffer/hoarding limits.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `order_input` inputs `*`; `get_input_market` markets `*` | source-verified |
| Provider schema/fallback/aliases | `quantity`/`qty`, `supplierStock`/`supplierStockUnits` admitted | source-verified |
| Dispatcher validation | `placeInputOrder` requires positive safe integer quantity (input-market.ts:508-514) | source-verified |
| Handler | `orderStock = min(cap, floor(callerStock))` when supplied (input-market.ts:567-575) | source-verified |
| Engine | `INPUT_STOCK_CAPS` by category (input-market.ts:242-253), seed cap 20,000,000; `supplierOrderFill` floors partial fills | source-verified |
| Scheduler/Night caller | `deliverDueInputOrders` mints only capped quantities | source-verified |
| Persisted state/invariants | inventory quantities and values checked as safe integers/non-negative by `assertStateInvariants` | source-verified |
| Observation | `inputOrdersInTransitCents` and `scheduledInputOrders` expose on-hand + incoming (market-input-read.ts:20-21) | source-verified |
| Ledger/NAV/scoring | prepaid cash vs delivered lot value; no hoarding penalty | source-verified |

## Positive path

A bulk seed order above the cap is clipped and returned as `PARTIAL_FILL`; on-hand plus in-transit is visible before a second order.

## Negative/guard path

Fractional or non-positive quantities return `VALIDATION_ERROR`; a caller-supplied stock of 0 produces `STOCK_OUT` without a charge.

## Findings

- **SS-04 (Medium):** caller-controlled stock position (detailed at stage 2). Fix: derive stock from `INPUT_STOCK_CAPS` and live supplier state only in `src/farmbench/engine/input-market.ts#placeInputOrder`.

Source label: source-verified throughout. No runtime probe was run.
