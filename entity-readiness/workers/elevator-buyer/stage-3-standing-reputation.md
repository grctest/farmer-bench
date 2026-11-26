# Stage 3 — Standing as the gating credential, and reputation

Scope: `get_reputation` reports elevator standing; sale handler reads `COUNTERPARTY.elevator` key; bounds/persistence; price/terms band; caller injection.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `get_reputation` (community, `*`), `get_market_standing` (read-only sales view), `settle_elevator` (logistics, `M/A/E`), `sell_spot` (markets, `E`). Handler schemas expose `counterpartyId`, `lotId`, `lot_id`; caller price aliases appear only in ignored-argument sets. |
| Registration / availability | `community.ts:95-135`; `logistics.ts:933-1496`; `markets-tool-sell-spot.ts:78-86`. No state predicate on reads. |
| Handler | `getCounterpartyReputation(state, counterpartyId)` (`community.ts:107-123`); `getBuyerStanding(state, dest)` (`logistics.ts:1002`), `buyerStandingBlock` (`:1003-1015`); `sell_spot` gates on `COUNTERPARTY.elevator` (`markets-tool-sell-spot.ts:93-107`). |
| Engine mutation | `settle_elevator` calls `recordBuyerSale` (`logistics.ts:1342`) → `recordSaleReputation` (`reputation.ts:154-161`); `sell_spot` calls `recordBuyerSale` (`markets-tool-sell-spot.ts:498-502`). `adjustReputation` clamps 0..100 (`reputation.ts:119-151,268-275`). |
| Scheduler / Night caller | Night market pass applies delivery-window misses (`market-system.ts#applyDeliveryWindowMisses:645`) into `programsState.funds['delivery_miss:<buyer>']`, read by `getBuyerStanding` (`buyer-standing.ts:60-65`). |
| Persisted state + invariants | `state.reputation.counterparties` seeded for `elevator` (`scenario.ts:525-528`); `assertStateInvariants` (`invariants.ts:89`) covers reputation/standings via advanced-systems invariants; bounded score invariant explicit in `reputation.ts:38-40`. |
| Observation / alert | `observe-views.ts:343-345` reports score and `reputationPriceMultiplier`; alert `contract:blacklist:*` at `observe-alerts.ts:1339-1349` directs `get_market_standing` + `appeal_contract_default`. |
| Ledger / NAV settlement | Reputation is non-financial by contract (`reputation.ts:5-7`); only the *effect* on price reaches cash via `sellSpotLot` (`markets.ts:654-777`). |
| Exact source symbols | `reputation.ts#COUNTERPARTY` (18), `#recordSaleReputation` (154), `#adjustReputation` (119); `buyer-standing.ts#getBuyerStanding` (42), `#buyerStandingBlock` (84); `elevator.ts#applyReputationTermsToSettlement` (1018); `market-sale-paths.ts#settledLotPriceCents` (108). |
| Evidence class | source-verified; no runtime probe. |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` (reputation read available all phases; settlement only interactive phases) → dispatcher `validateToolArgs`/`normalizeToolArgKeys` (`dispatcher.ts:1169,1387`) → `invokeTool` → `get_reputation` handler or settlement handler → `getBuyerStanding` derives score from persisted reputation + delivery standing + miss funds (`buyer-standing.ts:42-81`) → `settledLotPriceCents` grades and applies `reputationPriceMultiplier` (`market-sale-paths.ts:108-182`) → `applyReputationTermsToSettlement` scales terms (`elevator.ts:1018`) → `sellSpotLot` posts cash → Night `applyDeliveryWindowMisses` and `recordSaleReputation` mutate persisted standing → observation reads score → `scoreFarmRun` reads cash/inventory → `assertStateInvariants` checks bounds.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `COUNTERPARTY.elevator` exists and is exposed by `get_reputation`. |
| Reachable | Pass | Neutral 50 pre-seeded; no hidden state for reads. |
| Executed | Pass | Standing read and written by live handlers. |
| Effective | Pass | ±5% price band (`reputation.ts:61-64`), ±10% terms (`:67-69`), 8¢/bu miss penalty (`buyer-standing.ts:34`), blacklist refusal. |
| Observable + recoverable | **Partial** | Observation uses raw score, not blended standing (`EB-06`); recovery via `appeal_contract_default` is advertised only in the blacklist alert. |
| Settled + durable | Pass | Score clamped and persisted; sale posts cash once. |
| Repeatable + economical | Pass (source) | No caller can inject a standing: `open_negotiation` echoes `relationshipScore` in `ignoredArgs` (`advanced-systems.ts:349-358`); `settle_elevator` echoes ignored price/basis/premium (`logistics.ts:1437-1442`). |

Stage verdict: **Partially functional** — find `EB-06` (Medium).
