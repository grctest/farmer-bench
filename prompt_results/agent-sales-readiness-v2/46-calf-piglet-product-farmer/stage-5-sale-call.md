# Stage 5 — Sale call

The public `sell_product` route is live, phase-safe and engine-authoritative. Caller-supplied price keys are hard-rejected rather than merely ignored. The hidden prerequisites — a pre-minted inventory lot and a passed arrival standstill/quarantine/withdrawal gate — are now advertised in rejection data and herd observation, but not advertised as an upfront plan.

## What works

- `sell_product` is registered once in `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts:526-532`, phase `M/A/E`) and dispatched to `sellLivestockProduct` (`registry-livestock-sales.ts:190`).
- **Engine quote authoritative:** any key in `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:133-142`) triggers `INVALID_SALE` with `reason:'product price is catalog-controlled'` at `:215-226`; the fallback schema for `sell_product` has no price key (`input-schema-fallbacks.json#tools.sell_product`). Revenue comes from `product.base_price.amount_cents` (`:660-667`).
- Quality/standing caller claims (`honeyGrade`, `buyerStanding`, `residueViolations`, etc.) are collected into `ignoredCallerArgs` (`:194-208`) and state-derived multipliers are used instead.
- Hidden-gate feedback improved since v1: `process_livestock` returns `daysRemaining` for `STANDSTILL_BLOCK` and `pathogen` for `QUARANTINE_BLOCK` (`animal-care.ts:899-911`), and `herdDecisionProjection` publishes `standstill.daysRemaining` (`observe-alerts.ts:1392-1395`).

## What is broken or missing for an AI agent

- **Two-step prerequisite is undiscoverable from observation.** A live calf is not directly saleable; the lot must first be minted by `process_livestock` (`animal-care.ts:820-828`), which gates on standstill (`:886-917`). No revenue opportunity advertises the chain (`profit-opportunities.ts:151-153,361` has only `send_to_processing`).
- **Piglet sale fails before pricing.** `sell_product {product:'piglet'}` finds no catalog product and returns `UNKNOWN_ID` (`registry-livestock-sales.ts:215-220`), with no hint about the available ids.
- **Caller-supplied price is rejected, not reported as ignored.** For `sellLivestockProduct` a price key aborts the sale (`INVALID_SALE`) rather than returning `ignoredArgs`; the agent must learn the rule from the error.

## How to fix

- Add a `youngstock_sale` opportunity with prerequisites `['process_livestock','sell_product']`, `enablingTool:'process_livestock'`, and echo `daysRemaining` from `arrivalStandstill` in `HerdObservation` (Stage 1).
- Include the list of valid livestock product ids in the `UNKNOWN_ID` rejection data for `sell_product`.
- Add a read-only `dry_run` preview of the catalog quote and gate status (machinery/markets domains support `dry_run`; [[lat.md/tool-domains#Dry run]]).

## Evidence

Source-verified: `markets.ts:526-532`; `registry-livestock-sales.ts:190-226,305-341,660-667,860-890`; `animal-care.ts:820-828,875-917`; `profit-opportunities.ts:151-153,361`; `input-schema-fallbacks.json#tools.sell_product`. Runtime probe unavailable (F-09).
