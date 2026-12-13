# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus the holiday sale loop
  twice (state-derived vs forged inputs), diffing cash, inventory, NAV and standing.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/engine/market-system.ts#createMarketSystem` :436-570 - evening step,
  event overlay, Night drivers (processing, cooler cost, delivery misses, futures, limit
  orders).
- `src/farmbench/tools/registry/market-channels.ts:1189-1235` - direct settlement and
  standing write-back.
- `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` :1029-1110.
- `src/farmbench/engine/crop-quality.ts:1218-1320`.
- `src/farmbench/engine/flower-enterprise.ts:534-599` - florist demand settlement.

## Verdict: works with caveats

Works:

- The evening step writes a real close for the flower crop, and every outlet prices from
  that close through `settledLotPriceCents`; cash is posted and inventory debited in the
  same call.
- Standing is written back on the direct-channel sale, and capacity, labour and
  certification are charged.
- Unsold inventory loses quantity and value through the Night decay, and processed goods
  post a matching write-down.

Caveats:

- The holiday pulse is the generic +4% pre-harvest curve, not a modelled holiday demand
  (F64-01); whether the spike is economically meaningful is unproven without a run.
- The peak-day timing has no catalog provenance (F64-02).
- No runtime run was made, so the realized 365-day P&L direction is asserted from source,
  not observed.

Findings: F64-01, F64-02.
