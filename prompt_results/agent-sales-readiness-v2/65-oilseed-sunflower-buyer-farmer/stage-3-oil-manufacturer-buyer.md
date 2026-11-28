# Stage 3 — Oil-manufacturer buyer

**Stage verdict: works but mispriced.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels#Direct channels`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` selling an oilseed lot through `oil_crush`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path: 2,000c/bu ÷ 30 = ~67c/lb, ×1.04 premium ≈ 69c/lb, versus catalog 25c/lb — committed proxy delta 13,948c seed 3 (**committed-artifact**) does not reveal the unit basis.
- Source symbols inspected: `catalog/data/markets/markets.json:108-123` (`oil_crush`, 4%, 500,000 lb/day, lb); `engine/markets.ts:280-284` (2,000c/bu literal); `engine/calibrated-finance.ts:179-182` (750c/bu); `tools/registry/market-channels.ts:898-907` (lb conversion); `engine/direct-channels.ts#directSalePriceCents` (`:101-112`).

The buyer exists and pays cash, but the engine quote is ~2.7× the catalog reference (F-01), with three competing authorities (F-02).
