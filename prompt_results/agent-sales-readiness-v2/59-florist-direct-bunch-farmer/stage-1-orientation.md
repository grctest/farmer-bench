# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); fixed seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/tools/registry/market-channels.ts#sell_direct` setup (`:540-620`), `src/farmbench/engine/direct-channels.ts#channelSaleUnit` (37), `src/farmbench/tools/registry/quotes.ts:312`.

## What works

Before a sale the agent can read the cut-flower lots (inventory with product, unit, grade, quantity), the channel definitions through the market-channel read (premium, capacity unit, accepted grades), and its own buyer standing through the observation/desk projections. `channelSaleUnit(channel, crop)` resolves the bunch unit shared by the capacity counter and the quote (`quotes.ts:312`, `market-channels.ts:597`), and `directSalesCounterKey(channel, crop, unit)` keeps the writer and reader on one bucket.

## What is broken

The channel read does not publish the remaining daily capacity or the labour minutes per bunch before the call; the agent discovers them from the sale result (`remainingCapacity`) or a refusal.

## Fix

Publish `remainingCapacity`, `labourMinutesPerUnit` and `effectivePremiumPct` on the market-channel readout.

## Evidence standard

No runtime probe was run, so every claim in this document is source-verified (file:symbol) rather than probe-backed.
