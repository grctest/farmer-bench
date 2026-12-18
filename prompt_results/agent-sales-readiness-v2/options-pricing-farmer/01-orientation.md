# Stage 1 — Orientation

Question: can the agent see option contracts, strikes and expiries through an exposed tool before trading?

## What the docs say

- `lat.md/catalog-domains.md` (Water, sensors, and contracts): the options catalog is loaded by `src/farmbench/catalog/options.ts#loadOptionsCatalog`, and strikes must satisfy `min_strike_cents <= max_strike_cents`.
- `lat.md/tools.md` (Tool contracts and perception): `src/farmbench/tools/registry/quotes.ts` registers read-only discovery and quote tools for spot, futures, **options**, channels and quality schedules; they never create a second price authority.
- `lat.md/enterprise-economics.md` (Options and negotiation): `optionPremiumCentsPerUnit` prices options and `optionMarginCents` tracks margin.

## What the code does

- `src/farmbench/tools/registry/quotes.ts#getOptionContracts` (`get_option_contracts`, order 74.4, phase `*`, read-only) maps `context.catalog.options.contracts` to rows with `id`, `kind`, `underlying`, strike bounds, `catalogFloorCentsPerUnit`, `quotedPremiumCentsPerUnit`, `premiumPct`, `marginPct`, `expiryMonth`, `expiresDay`, and points at `open_option`.
- `src/farmbench/tools/registry/advanced-systems.ts#optionsTool` (`get_options`, order 111, phase `*`, read-only) reports held positions with underlying price, intrinsic, persisted/live mark, catalog premium, maintenance requirement and `marginCallCents`; it does not list contracts.
- Catalog data: `src/farmbench/catalog/data/options/contracts.json` ships four contracts (corn call/put Dec, soybean call Nov, wheat put Jul) with `premium_pct` 4–5 and `margin_pct` 15–18.
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` adds an `options` slice only when a position is already open (`marketPositions`), and `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` has no option lever.

## Observed gaps

1. **The preview cannot quote the live premium.** A live `exportToolSchemas()` probe shows `get_option_contracts` provider properties are only `contract_id, days, fromDay, limit, toDay, yearIndex, zone_id, dry_run`, with `additionalProperties: false`. The handler reads `cropId`/`crop`, `strikeCentsPerUnit` and `daysRemaining` (`quotes.ts#getOptionContracts`), none of which the provider schema allows. So `underlyingPriceCents` is always undefined and `quotedPremiumCentsPerUnit` is always `optionCatalogPremiumCentsPerUnit(contract, contract.min_strike_cents)` — the flat catalog floor at minimum strike. The schema also advertises `contract_id`, which the handler never reads.
2. **No resolved expiry year.** The readout publishes `expiryMonth`/`expiresDay` only; the listed series year is resolved at open by `src/farmbench/engine/options.ts#optionContractExpirySeries`.
3. **No option opportunity in the observation.** An agent that never inspects its tool list is never prompted toward options; the only observation mention is for positions already held (`observe-views.ts#buildSalesObservationSlices`), plus the unconsumed `options` advice topic (see stage 8).

## Fixes

- Add `cropId`/`crop`, `strikeCentsPerUnit` and `daysRemaining` to the `get_option_contracts` provider schema (and drop `contract_id`), or split a dedicated `get_option_quote` tool with them.
- Resolve and publish the expiry year/days-remaining from `optionContractExpirySeries`, and include `standingPriceFactor` so the preview matches `open_option`.
- Surface an option lever in `PROFIT_OPPORTUNITIES` (or an observation hint) that names `get_option_contracts` while no option position exists.
