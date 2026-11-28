# Stage 2 — Seeded daily path

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/events-markets.md#Markets and risks#Markets and prices`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` (repeat twice under the same seed); fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); committed proxy delta 4,946c seed 3 is **committed-artifact** and deterministic under that seed.
- Source symbols inspected: `engine/markets.ts#stepMarketPrices` (`:460-534`, evening-only, `lastClose` idempotence), `#marketPrice` (`:537`), volatility constants `:368-370`, mean reversion `:370-372`; `engine/market-system.ts#createMarketSystem` (`:198`) is the live nightly caller.

The path is seeded, mean-reverting and identical across repeated runs under a fixed seed; no caller price enters the step.
