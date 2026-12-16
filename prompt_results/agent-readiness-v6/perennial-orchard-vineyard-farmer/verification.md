# Verification - perennial orchard/vineyard farmer

## Recorded inputs

Seed `17`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `PERENNIAL_RUN_HORIZON_YEARS` | `src/farmbench/engine/perennial-blocks.ts:110` |
| Bearing ages (apple/grape/peach/cherry/strawberry) | `src/farmbench/engine/perennial-blocks.ts:121,137,153,169,190` |
| `establishBlock`, `pruneBlock`, `thinFruit`, `recordBlockYield`, `harvestBlock`, `perennialBlockFactor`, `perennialBlockView` | `src/farmbench/engine/perennial-blocks.ts` |
| `removeBlock` | `src/farmbench/engine/perennial-blocks.ts:1325` |
| `sellPerennialFruitLot` | `src/farmbench/engine/perennial-blocks.ts` (lot-id based, `FRUIT_FLOWER_LOT_CODE` at `:1162`) |
| `perennialPaybackAlerts` | `src/farmbench/engine/observe-alerts.ts:1099` |
| Block tool group | `src/farmbench/tools/registry/perennial-blocks.ts:142,242,299,361,425,444,508,555,612` |

## What the source establishes

- The block lifecycle is implemented end-to-end with windows, annual stamps, NAV structure, lien-safe sale/exit.
- A multi-year block established in the scored year cannot bear within it, by arithmetic.

## What the source cannot establish

- Runtime dispatcher success for the full season.
- Profitability of the strawberry one-year profile (provisional price/yield).
