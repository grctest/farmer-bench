# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Exposes |
|---|---|---|---|
| `get_market_prices` | `*` | `src/farmbench/tools/registry/observe.ts:886` | engine market state (prices, contracts, positions via market payload) |
| `manage_markets` | `M/A/E` | `src/farmbench/tools/registry/market-rhythm.ts:48` | `calendar` (report days + alerts), `bid` (noisy cash bid for a crop or lot), `enable` |
| `get_market_standing` | `*` | `src/farmbench/tools/registry/market-channels.ts:441` | buyer standing, miss penalties, blacklist cause (`src/farmbench/engine/buyer-standing.ts:113-165`) |
| `get_options` | `*` | `src/farmbench/tools/registry/advanced-systems.ts:196` | option contracts, open positions, marks from the engine market (`advanced-systems.ts:207-261`) |
| `get_profit_levers` | `*` | `src/farmbench/tools/registry/profit-levers.ts:21` | relevant marketing levers with prerequisites |

## Caller-price integrity at orientation

- `get_options` computes `underlyingPriceCents` from `marketPrice(...)`, not
  from caller input (`advanced-systems.ts:207`).
- `manage_markets bid` returns a `cashBidCents` derived from the market close
  plus a seeded noise term (`market-rhythm.ts:100-140`), with
  `bidBasis: 'market-close'`.
- `get_market_standing` derives score/penalty from persisted state
  (`buyer-standing.ts:113-165`).

## Stage verdict

**Fully functional (source-verified).** Offers, pricing variants, report days,
cash bids, standing, contracts and positions are all visible, and none of the
orientation reads accepts a caller price as truth.
