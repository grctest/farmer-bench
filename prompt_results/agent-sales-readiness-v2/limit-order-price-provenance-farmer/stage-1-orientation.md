# Stage 1 - Orientation

Does an observation tool expose limit/stop order tools and base prices with source attribution before any sale?

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Verdict |
|---|---|---|---|
| Parked limit orders are in the observation | `src/farmbench/engine/observe-views.ts:954-976` | source-verified | Pass |
| Each parked order names its enabling tool | `observe-views.ts:973` | source-verified | Pass |
| Spot quote is shown beside the limit | `observe-views.ts:961-970` | source-verified | Pass |
| Base-price provenance is surfaced | `priceSourceId: marketPriceProvenance(...)` `observe-views.ts:860` | source-verified | Pass |
| Placement tool is discoverable | `place_limit_order` `src/farmbench/tools/registry/markets.ts:339-397` | source-verified | Pass |
| Stop-order tool is exposed | none in `src/farmbench` | source-verified | Fail (no stop surface) |

## Trace

- Public tools: `place_limit_order` (`domain: markets`, phase `M/A/E`), `sell_spot`, `get_inventory`/observation.
- Observation: `slices.parkedOrders[]` with `limitCents`, `engineQuoteCents`, `crossing`, `dueDay`, `dueYearIndex`, `enablingTool`.
- Provenance: `marketPriceProvenance(state.market, lot.productId)` on the inventory sale row.
- Ledger: none (read-only).

## What works

An agent can see resting orders, whether they cross the engine quote, when they are due, and where a lot's base price came from.

## What is broken

There is no stop-order tool or observation field at all, despite the prompt lens naming "limit/stop". The lat docs only describe limit fills (`lat.md/events-markets.md`), so this is a missing capability rather than a broken one.

## How to fix

If stop orders are intended, register a `place_stop_order` action with the same Night queue and a stop trigger (`quote <= stop` for a sell), and surface it in `parkedOrders`. Otherwise remove the "stop" claim from the prompt/design text.
