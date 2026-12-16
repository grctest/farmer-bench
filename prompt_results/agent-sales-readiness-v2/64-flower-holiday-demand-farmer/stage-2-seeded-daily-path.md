# Stage 2 - Seeded daily path

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/markets.ts#stepMarketPrices` (568-642), `#createMarketSystem` caller, `src/farmbench/core/rng.ts#normal`.

## What works

- `stepMarketPrices` is deterministic: common and per-crop shocks come from the named `markets` stream keyed by seed, day, phase coordinate and crop; there is no wall-clock or mutable RNG.
- It is mean-reverting (0.12 per day toward `base × seasonal`), applies a stationary-variance correction, and evicts non-positive prices to 1 cent.
- It runs only on the evening phase and is idempotent within a day (`lastClose` check), and the market system drives it nightly, so the path advances exactly once per simulated day.
- Replaying the same seed and days reproduces the same close.

## What is broken

No defect.

## Fix

None.
