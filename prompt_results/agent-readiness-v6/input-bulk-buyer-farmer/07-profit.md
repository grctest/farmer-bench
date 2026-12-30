# 7. Profit

**Verdict: Not verifiable (source-derived economics only).** The engine supports all four purchase strategies structurally, but no fixed-seed 365-day runtime run was executed, and a source-only audit cannot establish that the persona is profitable. Source-derived arithmetic shows the buy-low edge is thin and asymmetric, and the committed 365-day reference artifact is loss-making with zero harvested crop lots.

## Scope

Compare bulk, just-in-time, shocked, and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory, and NAV.

## Strategy comparison (source-derived)

| Strategy | Mechanism (source) | Input consumption | Work completion | Crop sale / cash | Inventory / NAV | Result |
|---|---|---|---|---|---|---|
| **Bulk** | `order_input` supplier tier (10/25/50 units → 4/7/10% for coop/chemical) + pre-buy before a shock | `deliverDueInputOrders` → inventory; fertilizer work order consumes | work orders bind inventory at creation (`fertilizer work order backed by delivered product inventory`) | cash leaves immediately (prepaid); no receivable | inventory at par (holding) / 0.85 forced; prepaid at par | Bulk discounts are real, but every neutral order is 90% filled (IB-F07) |
| **JIT** | next-morning lead time (1 day for all suppliers) | order day N, arrive day N+1 morning; plant/spray after ETA | same | cash preserved until needed | no holding time | Structurally viable; exposes the agent to the same 90% fill and to seeded supplier price shocks |
| **Shocked** | `supplyShockPriceMultiplier` multiplies quote; `rationedSupplyQuantity` reduces fill; `revalidateSupplyShockExposure` refunds | delivery may be halved by rationing (substitutes recover 50%) | work may starve if the agent did not pre-buy | refunds post to cash vs prepaid | stock bridged only if pre-bought; 1 bp/day carry while a shock is active | Buying ahead of a shock protects volume; quotes rise with the shock so late buying is expensive |
| **Overbought** | buy far above annual use inside `INPUT_STOCK_CAPS` | carried in inventory; no evaporation | unaffected | cash locked in prepaid/inventory; no operating-line interest unless cash goes negative and drawn | NAV carries inventory at par (holding) / 0.85 (forced); carry only 1 bp/day while a shock is active | Costless to hold in normal years → an agent can over-buy with almost no ongoing penalty, and could tie up liquidity unnecessarily |

## Economic arithmetic (source-derived)

- **Price-timing edge (fertilizer):** quote moves `0.35 × commodityMovePct` (energy leg dead). A +10% corn move is +3.5% on fertilizer; a −10% move is −3.5%. The agent can read corn from `get_market_prices` and target a dip, but the 10% neutral-standing shortfall and the 1-day delivery delay mean it must commit before seeing the fill.
- **Fuel edge (clipped):** delivered yard diesel is `max(120, quote) + 15` × (1 − tier); the floor means a dip to 110 c/L is still billed at 135 c/L (128.25 at 1,000 L). The bulk tier alone does not beat the base (5% of 120 = 6 c/L < 15 c/L fee). This is the main reason the fuel half of the persona cannot "buy low" (IB-F02).
- **Supplier shock:** `fuel_terminal` has `price_shock_events: true` → 20% chance of +25% on an order (seeded, observable via `priceShockApplied`).
- **Carrying cost:** shock-only; 0.0001 × inventory value per night, capped at 100,000 c/night. At 1,000,000 c inventory that is 100 c/night.
- **Committed artifact:** `docs/reference/scripted-year-baseline.json` for the `scripted_farm_year` driver, `standard` ruleset, 365 days, seeds 1–3: `profitCents` −23,045,970 / −27,508,202 / −16,597,981, `harvestedCropLots: 0` for all three (committed-artifact, 2026-12-28). This artifact predates the current tree and is not proof of today's behaviour, but it does not demonstrate a profitable 365-day season.

## Evidence matrix

| Gate | Requirement | Result | Evidence |
|---|---|---|---|
| Exposed | Purchase tools on the surface | **Pass** | `order_input`, `cancel_input_order`, `get_input_market`, `refuel` each have one registry entry |
| Executed | Inputs consumed by work | **Pass** | `crop-operations.ts#applyFertilizerWorkOrder`; spray consumes chemical lots |
| Effective | Crop sale gates apply | **Pass** | shared sale outlet gates (out of scope for this persona, but present) |
| Effective | Cash / prepaid / inventory / NAV settled | **Pass** | `placeInputOrder`, `deliverDueInputOrders`, `computeDetailedNav` |
| Durable | Second cycle / season path | **Partial** | unique ids and one-time delivery work; neutral-fill and dead-stock seam undermine repeatability |
| Economical | 365-day profitability | **Not verifiable** | no runtime probe; committed artifact is negative |
| Source-derived | Buy-low edge exists on all inputs | **Fail (fuel clipped; energy dead)** | IB-F02, IB-F04 |

## End-to-end economic trace

| Stage | Public tool | Engine | Night | State | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Buy low (fertilizer) | `get_input_market` → `order_input` | `macroAdjustedUnitPriceCents` commodity leg | — | `scheduled` | prepaid / cash | `input-market.ts#placeInputOrder` | source-verified |
| Buy low (fuel) | `get_input_market` → `refuel` | `dieselQuoteCentsPerL` then `fuelDeliveryCostCents` floor | `deliverDueFuel` | `scheduled`, `inventory` | prepaid / cash | `fuel-pricing.ts#fuelDeliveryCostCents` | source-verified (IB-F02) |
| Shock protection | pre-buy | shock multiplier | cash refund on rationing | `supplyShocks.records` | prepaid / cash | `supply-shocks.ts#revalidateSupplyShockExposure` | source-verified |
| Carry | — | — | `inventoryCarryChargeNight` | inventory | storage / cash | `finance-system.ts#inventoryCarryChargeNight` | source-verified |
| Sale | crop sale tools | same shared gates | settlement | inventory → cash/receivable | revenue / COGS | `scoring.ts#computeDetailedNav` | source-verified |

## Findings in this stage

- The profit question is dominated by the stage 3/4 findings: **IB-F02** (fuel price floor), **IB-F04** (dead energy beta), **IB-F07** (10% neutral shortfill), and **IB-F03** (fuel cap/fee bypass).
- No separate profit-specific finding is filed: all the economic gaps trace to the purchase and settlement defects already listed.

## What was not verified

- No fixed-seed dispatcher probe or 365-day run was executed, so no claim is made that `--seed 1` yields a profit or loss for this persona today. The committed reference artifact is dated evidence only.
