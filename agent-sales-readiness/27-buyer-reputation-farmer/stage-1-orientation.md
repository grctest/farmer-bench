# Stage 1 — Orientation

Before contracting, the agent needs to see counterparty scores, the price/terms those scores buy, and whether a buyer is blacklisted. The read surface is partly healthy: `buildObservation` carries a reputation view and `get_reputation` / `get_market_standing` are live, but the view is descriptive only — no multiplier, blacklist state or default alert reaches the observation, so the agent cannot price counterparty risk before it commits to a sale.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:667`) publishes a `reputation` view of `{counterpartyId, score, band}` for every persisted record (`observe.ts:518-521,1138-1147,1263`), using `reputationBand` (`reputation.ts:51-58`) to name `trusted`/`good`/`neutral`/`watch`/`blacklisted`. The tool wrapper is `get_observation` (`src/farmbench/tools/registry/observe.ts:251,260`). [[lat.md/tools#Observations]]
- `get_reputation` is a live read tool: with no id it returns `reputationReport(state)` plus `communityReport(state)`; with `counterpartyId` it returns that record and its band (`src/farmbench/tools/registry/community.ts:69-104`). Its fallback schema exposes `counterpartyId` (`input-schema-fallbacks.json`, `tools.get_reputation`), so a typed caller can query a named buyer.
- `get_market_standing` exposes the *other* standing track: `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales` (`src/farmbench/tools/registry/market-channels.ts:184-203`). This is the only tool that surfaces the functional blacklist.
- `get_contract_offers` surfaces `forwardPriceCents: forwardOfferPriceCents(spotPriceCents)` (`src/farmbench/tools/registry/observe.ts:1351`, engine helper `marketing-contracts.ts:153-161`), so the agent can see the engine offer before signing.

## What is broken or missing for an AI agent

- **No price or terms in the reputation view.** The observation shows a raw score and a band, not the `price`/`terms` values that `counterpartyReputationMultipliers` (`reputation.ts:103-113`) actually applies at settlement. An agent cannot tell that score 85 buys a 3.5% price premium and a 1.07 terms multiplier without reimplementing the formula. [[lat.md/community-welfare#Counterparty reputation]]
- **The `'blacklisted'` band is decorative.** Grep finds exactly two source occurrences of the literal `'blacklisted'` — the type union at `reputation.ts:48` and the return at `:57`. No dispatcher gate, sale path or tool reads it. A `get_reputation` response saying `band:'blacklisted'` therefore carries no operational meaning, while the functional blacklist lives in a different seam entirely (Stage 7).
- **Blacklist and standing are absent from `buildObservation`.** No `marketSalePaths` / `blacklist` / `defaults` / `counterpartyStanding` reference appears anywhere in `observe.ts`; the agent must know to call `get_market_standing` separately. There is no `enablingTool` hint pointing at `appeal_contract_default` when a buyer is blacklisted.
- **No default alert.** The observation's opportunity/alerts assembly (`observe.ts:935-969,1001-1018,1215`) has crop, finance, compliance and workforce sources but nothing for counterparty default exposure or an about-to-expire receivable. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

1. Add `priceMultiplier`, `termsMultiplier`, `blacklisted`, `standing` and `defaults` to the `reputation` view in `buildObservation` (`observe.ts:1138-1147`), sourced from `counterpartyReputationMultipliers` and `extendedSystems.marketSalePaths`.
2. Add a `counterpartyAlerts()` source to `buildObservation` that surfaces blacklist/default/expiring-receivable state with `enablingTool: 'appeal_contract_default'` or `'sign_marketing_contract'`.
3. Make `reputationBand`'s `'blacklisted'` value a real gate (Stage 5) so the band the agent sees has the same meaning as `blacklistedBuyers`, or rename it to avoid the false signal.

## Evidence

Source-verified: `observe.ts:518-521,667,935-969,1001-1018,1138-1147,1215,1263`; `registry/observe.ts:251,260,1351`; `registry/community.ts:69-104`; `registry/market-channels.ts:184-203`; `reputation.ts:48,51-58,103-113`; `input-schema-fallbacks.json` tool entries. Runtime `--seed 1` probe unavailable (canonical-JSON failure), see folder README.
