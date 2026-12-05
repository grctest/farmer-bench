# 65 Stage 2 — Macro pricing

Trace: catalog base → commodity/energy betas → shock multiplier → standing →
one quote shared by reads and mutations?

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `get_input_market` (read) and `order_input`/`refuel` (mutations) — no price args admitted (attestation/price keys rejected or echoed ignored) | `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS:66`; `tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS` |
| Registration | Single entries (01) | — |
| Handler | Quote & order share: shocked base `round(base×shockMult)` → `macroAdjustedUnitPriceCents(…, commodityMove)`; diesel quote adds same via `dieselQuoteCentsPerL` | `market-input-quote.ts:65-77`; `input-market.ts:734-757`; `engine/machinery.ts#dieselQuoteCentsPerL:1329` |
| Mutation | Order also applies seeded supplier price-shock (+25% if drawn) and standing multiplier — **neither is in the quote** | `input-market.ts:760-785` |
| Night caller | Market prices step evening-close (`createMarketSystem`); shock records Night-rolled (05) | `engine/market-system.ts#createMarketSystem` |
| State | `MACRO_COUPLING_BETAS`: fertilizer {comm .35, energy .25}, chemical {.2,.15}, diesel {.1,.6}, feed {.45,.05}; commodity move = corn deviation from profile base | `input-market.ts#MACRO_COUPLING_BETAS:59`, `#commodityReferenceMovePct:82` |
| Observation | Quote publishes `commodityMovePct, priceMultiplier, unitPriceCents`; advice reads publish biased value + coarse band, never truth (`adviceObservation`) — advice is advisory, settlement never reads it | `engine/info-network.ts#adviceObservation:337` (caller `engine/market-advice.ts:370`) |
| Ledger/NAV | Mutation price is what posts to prepaid; quote/mutation delta = standing (±) + seeded shock draw | `input-market.ts:903-915` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — IB-04 confirmed still open** | below |

## IB-04 (still open, source-verified)

`macroAdjustedUnitPriceCents(base, index, commodityMovePct, energyMovePct=0)`
(`input-market.ts:102-125`) — **no caller passes the 4th argument**:
`placeInputOrder:753`, `dieselQuoteCentsPerL` (`machinery.ts:1355`), and
`inputMarketQuote` (`market-input-quote.ts:73`) all pass three args.
Comment at `input-market.ts:77-80` admits "energy leg has no on-farm ticker
yet and prices at 0". Hence diesel (energy beta 0.6, the largest) never
responds to energy, and fertilizer/chemical energy betas (0.25/0.15) are dead.
Commodity leg is live: corn deviation moves indexed quotes in both quote and order.

## Yard-fuel floor divergence (new)

`fuelDeliveryCostCents(litres, dieselCentsPerL)` computes
`base = max(120, dieselCentsPerL)` (`engine/fuel-pricing.ts:42-55`).
So a macro/shock **dip** below 120c/L is floored away on the yard-delivery
path (`refuel` → `orderYardFuel`/`scheduleFuelDelivery`), while pump refuel
(`machinery-logistics.ts:858-859`, `fill×(diesel+premium)`) and `order_input`
diesel (macro price, min 1c) can price below 120. Three diesel paths, three
dip behaviours; none disclosed in quotes. Bulk timer buying the dip on yard
fuel specifically cannot capture sub-120 prices.

## Gates

- **Exposed: Partial** — macro signal published is commodity-only; energy
  betas are published constants with no live input (misleading completeness).
- **Reachable/Executed: Pass** for commodity leg; energy leg unreachable.
- **Effective: Partial** — one shared formula for shock+commodity across
  quote/order/diesel-quote; standing+seeded-shock and 120c floor break parity.
- **Observable: Partial** — `commodityMovePct` visible; no `energyMovePct`
  field exists to show 0.
- **Settled: Pass** (mutation price posts once).
- **Repeatable: Partial** — dip-buying repeatable only above the floor.

Findings → **65-M2 (IB-04)**, **65-M4** (diesel path divergence).
