# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` (17, 89-101), `src/farmbench/engine/observe-views.ts` finished-good read (1269), `src/farmbench/engine/observe-alerts.ts` (2375), `src/farmbench/tools/registry/markets.ts#sell_product` (899-923).

## What works

- Raw flower lots, owned lines and finished lots are visible from inventory/enterprise state, and the observation projects the register price per kg (`observe-views.ts:1269`) and expiry alerts (`observe-alerts.ts:2375`).
- `build_processing_line`, `process_value_added_batch`, `sell_product`, `sell_direct` and `dispose_expired_finished_good` are registered, so the whole loop is discoverable.
- A batch record carries its shelf-life stamp, so the agent can compute the expiry day before selling.

## What is broken

The line/price readout does not publish the per-line remaining daily capacity or the inherited grade beside the finished lot; the agent must join several reads.

## Fix

Add `remainingCapacityKg`, `shelfLifeDays`, `expiresDay` and `inheritedGrade` to the finished-lot readout.
