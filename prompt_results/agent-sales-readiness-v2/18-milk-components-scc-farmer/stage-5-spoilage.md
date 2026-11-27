# Stage 5 — Spoilage

The v1 finding that the sale-time spoilage haircut was unreachable is fixed: warm-tank state now reduces cash through two distinct helpers. The cold chain is derived from persisted herd state, not caller input.

## What works

- `milkSpoilageShare(tankTempC, hoursUncollected)` (`dairy-operations.ts:270-285`) returns a bounded share based on warmth above 4 °C and hours since last milking; full dump at ≥9 °C is handled by `tankDumpShare` (`:190-200`, constants `:86,88`).
- `sellLivestockProduct` derives `milkTankTempC` as a head-weighted average of `herd.tankTempC` (`registry-livestock-sales.ts:498-505`), computes days since the latest `lastMilkDay`/`lastMilkYear` (`:726-742`), applies `milkSpoilageShare` (`:749`) and multiplies revenue by `(1 - share)` at `:753`. A full dump returns `COOLER_FAILURE` (`:722-727`).
- Caller-supplied `tankTempC`, `moisturePct`, `floralPurityPct`, etc. are collected into `ignoredCallerArgs` (`:199-213`), so a caller cannot forge a cold-chain result. [[lat.md/environmental-systems#Environmental readiness integration]]

## What is broken or missing for an AI agent

- The partial-spoilage band is narrow: between 4 °C and 9 °C with uncollected hours > 0. If the agent collects milk daily (the normal cadence), `hoursUncollected = 0` and share is zero even with a warm tank. The lever is reachable mainly by *delaying* collection, which is a negative action rather than a managed one.
- No pre-sale spoilage preview; the result data reports `milkSpoilageShare` only after settlement (`:942`).
- The sale gate deliberately clamps temperature to `TANK_TEMP_SAFE_MAX_C` before `milkAndBlock` (`:531`), so the helper's own warm-tank block path is bypassed at sale; cold-chain enforcement relies entirely on the separate `tankDumpShare`/`milkSpoilageShare` code.

## How to fix

Publish the projected spoilage share in the dairy observation slice and include a cold-chain maintenance tool that the agent can invoke before sale (stage 1 fix).

## Evidence

- `src/farmbench/engine/dairy-operations.ts:190-200,270-285`; `tools/livestock/registry-livestock-sales.ts:498-505,722-753,942`.
- Caller chain: `sellLivestockProduct → milkSpoilageShare → revenueCents → postLedgerEntry('cash'/'receivables')`.
- Probe unavailable (F-08). [[lat.md/livestock#Dairy and processing]]
