# The buyer-reputation farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — check counterparty reputation before contracting, price in terms, record defaults and verify that blacklisting removes a buyer — can run a full 365-day season through FarmBench's public tool surface. The persona does not audit crop grading, dairy or home life; reputation-to-price and blacklist-to-access transmission are the whole edge. Every mechanic was re-derived from current source rather than copied from v1.

## Scope and method

- Grounded in `README.md` and non-test `lat.md` docs, especially [[lat.md/community-welfare#Community and welfare#Counterparty reputation]], [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]], [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]], plus [[lat.md/validity]], [[lat.md/validity-evidence#Validity evidence#Baselines]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains#Tool domains#Registry groups]] and [[lat.md/simulation#Simulation core#Phase clock]].
- Every section-4 symbol was opened and its callers traced across `src/` and `tests/`: `reputationPriceMultiplier`, `reputationTermsMultiplier`, `COUNTERPARTY`, `recordDefaultReputation`, `counterpartySalePriceCents`, `settleDueForwardContracts`, `buyerChannelGate`, `buildObservation` and the input-schema fallbacks. Dispatcher routes, contract settlement, cash/receivable/standing mutations and the 1460-tick nightly order were checked.
- One fixed-seed `--seed 1` probe was attempted three times and never completed (EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`). No live model provider was invoked and no result was fabricated. Findings rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`.

## Verdict

**Partially ready.** Reputation-to-price is genuinely live (`reputation.ts:61-64` → `market-system.ts:890-902`, `market-sale-paths.ts:109-130`, forward settlement `marketing-contracts.ts:936-940`), and the v1 unreachable default cascade is now wired: a forward shortfall writes `buyerDefaultKey(contract.id)` (`marketing-contracts.ts:1173-1199`), which `settleDueForwardContracts` reads at `:737-739` to apply a 50% receivable haircut, a −25 standing hit, a blacklist entry and `recordDefaultReputation` (`:795-901`). But the persona's decisive check still fails: **the `'blacklisted'` band and the `blacklistedBuyers` list gate only new forward contracts** (`marketing-contracts.ts:432-434`), while `sell_spot`, `sell_direct` and livestock `sell_product` have no blacklist check; `buyerChannelGate` is a honey apiary gate, not a reputation gate (`apiary-quality.ts:813-840`, sole caller `registry-livestock-sales.ts:634`). Four uncoordinated standing tracks remain.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Observation now shows scores, bands and price multipliers, but not blacklist state, defaults or a reputation action. |
| 2. Reputation state | [stage-2-reputation-state.md](stage-2-reputation-state.md) | Scores are real persisted state; four parallel standing tracks remain and `COUNTERPARTY` has no `buyer`. |
| 3. Price effect | [stage-3-price-effect.md](stage-3-price-effect.md) | Reputation reaches spot, elevator and forward cash through one shared multiplier; direct channels pass a standing value into a reputation field. |
| 4. Terms effect | [stage-4-terms-effect.md](stage-4-terms-effect.md) | Terms now reach elevator settlement prices and shortfall penalties, but not the forward premium/min-price fee. |
| 5. Default recording | [stage-5-default-recording.md](stage-5-default-recording.md) | The default marker is now written and read; `recordDefaultReputation` has two live callers. |
| 6. Contract settlement | [stage-6-contract-settlement.md](stage-6-contract-settlement.md) | A defaulting deferred-pay buyer now takes a real 50% haircut, standing hit and blacklist. |
| 7. Blacklist | [stage-7-blacklist.md](stage-7-blacklist.md) | **Blacklist still removes a buyer only from new forwards**, not from spot/direct/livestock sale tools. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/receivable/reputation settling is real; no reputation counterfactual in the baseline and prose drift persists. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-11, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-28`) has no `buyer` key; scores are stored under arbitrary ids (`createReputationState` at `:258-266`, `adjustReputation` at `:119-151`) and contract buyers get records lazily on settlement.
- `reputationPriceMultiplier` (`reputation.ts:61-64`) has live callers in `market-sale-paths.ts:130`, `market-system.ts:890-902`, `observe-views.ts:318,696`; `reputationTermsMultiplier` (`:67-69`) in `elevator.ts:1015-1029`, `logistics.ts:1099-1102,1302` and `reputation.ts:103-113`. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- The buyer-default marker `buyerDefaultKey(contract.id)` (`marketing-contracts.ts:104`) is **written** in the shortfall branch (`:1173-1199`) and **read** in deferred-pay settlement (`:737-743`); `recordDefaultReputation` (`:164-176`) is called at `:900` and `:1168`. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- `blacklistedBuyers` is read only by `signForwardContract` (`marketing-contracts.ts:432-434`) and the appeal tool (`tools/registry/market-channels.ts:76,145-149`); the `'blacklisted'` band literal appears only in `reputation.ts:48,57` (type/return), not in any gate.
- `buyerChannelGate` (`apiary-quality.ts:813-840`) tests apiary standing bands `'suspended'`/`'preferred'`; its sole caller is the `honey_extracted` branch of `sell_product` (`tools/livestock/registry-livestock-sales.ts:634`). [[lat.md/tool-domains#Tool domains#Bee and apiary actions]]
- `buildObservation` publishes `sales.buyerStanding` with `score`, `band`, `priceMultiplier`, `enablingTool:'get_market_standing'` and published fee bands (`observe-views.ts:689-706`; `observe.ts:1249`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- Caller prices are rejected: `sell_spot` price args → `INVALID_SALE` (`tools/registry/markets-tool-sell-spot.ts:132-144`); `sign_marketing_contract` caller price → `VALIDATION_ERROR` (`marketing-contracts.ts:432-434` and sign path).
- `docs/reference/scripted-year-baseline.json:14-44`: seed 1 −470,673c (unprofitable), seeds 2/3 +883,993c / +1,511,275c; no reputation/default counterfactual appears in the 12 `mechanicScenarios` (`:47-335`). [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `README.md:3` and `lat.md/validity-evidence.md:11` quote different profit figures than the committed JSON. Phase clock is 1460 ticks (`engine/clock.ts:20`, `core/calendar.ts:30`). [[lat.md/simulation#Simulation core#Phase clock]]
