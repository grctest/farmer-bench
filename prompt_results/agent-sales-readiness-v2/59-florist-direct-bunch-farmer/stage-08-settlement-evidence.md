# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing,
or is the mechanic cosmetic?

## Gate verdict

**Not verifiable for the real path.** The committed 365-day evidence for prompt 59 is an explicitly
marked priced proxy, not the bunch sale.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Cash | `sellSpotLot` posts cash; labour posts cash credit | `src/farmbench/tools/registry/market-channels.ts:1148-1189` | source-verified |
| Standing | `nextStanding` persisted and read next time | `market-channels.ts:1190-1216`; `src/farmbench/engine/buyer-standing.ts:109-118` | source-verified |
| Reference lens 59 | `marketLens('59-florist-direct-bunch-farmer', 'florist direct bunch quote (priced proxy)', 620, 300)` | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1551-1558` | source-verified |
| Proxy marking | `proxyLens` sets `proxy: true` because the mechanic is advisory-only / priced proxy | `lifecycle-drivers-environmental.ts:1540-1543` | source-verified |
| 365-day real sale | not run | - | not re-probed |

## What works

- Source shows the real sale posts cash, deducts labour and persists standing.

## What is broken

- The only published counterfactual for this prompt is a proxy price delta (620 vs 300), so it does
  not prove the bunch sale, capacity, grade gate or labour are exercised in a season (F59-07).

## Fix

Add a non-proxy season arm that harvests flowers, sells bunches at `florist_direct`, and asserts
cash, labour, capacity and standing deltas on seed 42.
