# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus the sunflower sale
  loop twice (state-derived vs forged inputs), diffing cash, inventory, NAV and standing.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts:1140-1235` (settlement),
  :1086-1118 (standing write-back).
- `src/farmbench/engine/market-sale-paths.ts:474-710`.
- `src/farmbench/engine/crop-completion-harvest.ts:455, :791`.
- `src/farmbench/engine/market-system.ts#createMarketSystem` :436-570.

## Verdict: works with caveats

Works:

- The oil-crush sale prices the pounds from the engine quote, consumes the lot through
  `sellSpotLot`, posts a balanced cash/crop_sales ledger entry and updates buyer standing.
- The market close is stepped by the Night/evening market system on the same clock the
  sale reads, so a dated lot does not settle against a stale close.
- Harvest books a pounds lot while infrastructure sees the 30 lb/bu equivalent, so NAV and
  capacity reconcile.
- A bunch lot cannot reach the oil channel and an oilseed lot cannot reach a bunch
  channel (stage 4), so the two channels cannot double-pay one lot.

Caveats:

- The failed-lot helper is unit-naive (F65-01); latent on the live tool but real for API
  consumers.
- `unit` is silently ignored rather than echoed (F65-02).
- No runtime run was made, so the realized year is asserted from source, not observed.

Findings: F65-01, F65-02.
