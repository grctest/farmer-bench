# Stage 1 — Orientation

The agent needs to see a lot's grade, the buyer's bid and the applicable discount schedule before committing to a sale. **This stage is only partly ready**: separate read tools expose inventory grades, market prices, buyer standing and offers, but `buildObservation` — the primary orientation payload — publishes none of them, no tool exposes `GRADE_DISCOUNTS`, and the displayed spot price is not the reputation-adjusted quote the sale engine actually uses. A seed-1 dispatcher probe confirmed the observation has zero grade/bid/discount fields.

## What works

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-355`, `readOnly: true`) returns the full `state.inventory` rows, so a graded lot's `grade`, `moisturePct`, `valueCentsPerUnit` and `harvestReport` are directly readable; the fallback schema exposes `lot_id`/`product_id` (`input-schema-fallbacks.json`, tool `get_inventory`).
- `get_market_prices` (`src/farmbench/tools/registry/observe.ts:743-752`) returns `state.market`; the seed-1 probe returned `OK` with `pricesCents.corn = 460`, `soybean = 1150`, `wheat = 600`. `get_market_offers` (`observe.ts:1321-1370`) adds forward prices, buyer channel ids and delivery slots. [[lat.md/events-markets#Markets and prices]]
- Buyer reputation is published: `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:184`) exposes standing bands; `getReputationScore` feeds the actual quote (`src/farmbench/engine/market-system.ts:828-832`, [[lat.md/marketing-channels#Direct channels]]).
- Sale-context opportunities are attached to observation through `visibleProfitOpportunities` (`observe.ts:1120,1215-1216`), which includes `sign_marketing_contract`, `open_negotiation`, `manage_markets` and malting/graded-lot hints (`src/farmbench/engine/profit-opportunities.ts:267-286,322-330`). [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- **F-02 — `buildObservation` is grade-blind.** `buildObservation` (`src/farmbench/engine/observe.ts:667`) and its observation interfaces (`observe.ts:180-190,435-540`) carry fields such as `fields`, `herds`, `opportunities`, `cashFlow` and `marketReport`, but no `lotGrade`, `bidCents`, `gradeDiscountRate` or `settledValue`. The only grade-ish text in the file is an apiary `buyerStanding` band (`observe.ts:222,760`). Seed-1 probe: `JSON.stringify(obs.data).match(/grade|bid|discount/gi)` returned `0`.
- **No discount schedule is exposed.** `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) has exactly one internal consumer, `gradeDiscountRate` (`:43-45`), and is not re-exported by any tool or by `src/farmbench/public/engine-markets.ts:30-42` or `public/engine.ts`. An agent cannot learn that `sample` = 15%, `feed` = 12% or `US No. 2` = 2% without reading source.
- **F-08 — the displayed bid is not the sale quote.** `get_market_offers` computes `spotPriceCents` from `marketPrice(...)` (`observe.ts:1339-1340`), while `sell_spot` quotes `counterpartySalePriceCents(state, 'elevator', crop)` (`src/farmbench/tools/registry/markets.ts:201-205`), which multiplies by `reputationPriceMultiplier(getReputationScore(...))` (`src/farmbench/engine/market-system.ts:819-833`). With a non-neutral buyer standing, the observed bid and the price used at settlement diverge.
- **F-07 — buyer-selection helper is dead.** `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:514`) is exported by `public/engine-markets.ts:40` and `public/engine.ts:813` and tested (`tests/unit/engine/physical-delivery-hauling.test.ts:12,133-164`), but has no production caller; only `elevatorBuyerAlternatives` is live through `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:161`). [[lat.md/marketing-channels#Elevator and freight]]

## How to fix

1. Add `saleContext` to `buildObservation`: up to N graded lots with `grade`, `valueCentsPerUnit`, `moisturePct`, the engine `counterpartySalePriceCents` bid, `gradeDiscountRate(grade)` and the resulting `qualityAdjustedPriceCents`; populate from the same functions used by `sell_spot` so observed and settled prices cannot diverge.
2. Publish the discount schedule through a read tool (e.g. `get_grade_schedule` returning `GRADE_DISCOUNTS` and `DEFAULT_GRADE_DISCOUNT`) and add an enabling `sell_spot` opportunity for graded lots to `visibleProfitOpportunities`.
3. Wire `selectElevatorBuyer` into `rankHaulDestinations` or delete it so the public barrel does not advertise a dead seam.

## Evidence

Source-verified: `observe.ts:180-190,222,435-540,667,760,1120,1215-1216,1321-1370`; `market-sale-paths.ts:22-45`; `markets.ts:201-205`; `market-system.ts:819-833`; `logistics.ts:161`; `elevator.ts:514`; `public/engine-markets.ts:30-42`. Seed-1 probe (`createRun` → `createSession` → `invokeTool`): `get_market_prices` `OK`, `get_observation` `OK` with zero grade/bid/discount matches. [[lat.md/tool-domains#Registry groups]] [[lat.md/agent-readiness#Agent readiness audits]]
