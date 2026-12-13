# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV
or buyer standing, or is the mechanic cosmetic?

- Probe command (intended): `bun run farmbench smoke --seed 1` plus the direct/specialty
  sale loop twice (state-derived vs forged inputs), diffing cash, inventory, NAV and
  standing.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only). Ledger legs below are read from
  the posting code.

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts` - direct settlement :1189-1235,
  cash posting via `sellSpotLot` :1250+, standing write-back :1086-1118.
- `src/farmbench/engine/flower-enterprise.ts:534-599` - graded settlement and cull of
  leftovers.
- `src/farmbench/tools/registry/markets-specialty.ts:1275-1327` (engine quote),
  :1384-1417 (premium/shortfall), :1611-1649 and :1754-1822 (cash posting).
- `src/farmbench/engine/crop-quality.ts:1240-1320` (Night decay writes grade, quantity and
  value).

## Verdict: works with caveats

Works:

- Every flower outlet prices through `settledLotPriceCents` and posts a real ledger entry,
  consuming inventory in the same call. Grade haircuts therefore reach cash: a florist_c
  bunch settles at 78% of the quote and a cull at 35% (florist_direct would not accept it;
  the cull channel applies its own -60% premium).
- Standing is written back on the direct-channel sale, so a year of on-time deliveries
  moves the price curve.
- Night decay and cooler holding run on the same clock the sale reads (`state.clock`).

Caveats:

- The specialty florist premium and the florist-demand settlement do not consume standing
  (F63-04), so the standing effect is confined to direct channels.
- A `_downgraded` grade prices at the 5% default, which is better than florist_c's 22%
  (F63-01) - latent while the `contaminated` key stays schema-rejected.
- No runtime run was made, so the direction of these effects across a real year is
  asserted from source, not observed.

Findings: F63-01, F63-04.
