# Stage 2 — Best and worst relations and sale assignment

Scope: does elevator standing change price/terms and produce worse terms or refusal, and does `neg-buyer-standard` route buyer negotiations.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `sell_spot` (domain `markets`, phase `E`), `settle_elevator` and `haul_load` (domain `logistics`, phase `M/A/E`); `open_negotiation`/`make_negotiation_offer`/`settle_negotiated_sale` (domain `negotiation`, phase `*`). Generated closed schemas expose `counterpartyKind`/`profileId`/`subjectId`/`priceCents`/`lotId`/`sessionId` (`input-schema-fallbacks.json#tools.*`). |
| Registration / availability | `markets.ts#sellSpotToolEntries` (`markets-tool-sell-spot.ts:78-86`); `logisticsToolEntries` (`logistics.ts:615-616, 617-852, 933-1496`); `advancedSystemsToolEntries` (`advanced-systems.ts:1820-1824`). Name uniqueness asserted at `registry.ts:432-441`. No duplicate registrations found. |
| Handler | `sell_spot` reads `buyerStandingBlock(state, COUNTERPARTY.elevator)` (`markets-tool-sell-spot.ts:93-107`) and `getBuyerStanding(state, deliveryDest)` (`:205`). `settle_elevator` reads `getBuyerStanding(state, dest)` (`logistics.ts:1002-1005`) and applies the score (`:1044-1045, 1232-1239`). `open_negotiation` selects a profile by `profileId` or `counterpartyKind` (`advanced-systems.ts:295-304`). |
| Engine mutation | `recordBuyerSale` → `recordSaleReputation` (`buyer-standing.ts:94-100`, `reputation.ts:154-161`) adds +2 for ≥50,000c else +1 per sale. Late delivery: `deliveryWindowStandingDelta` (`direct-channels.ts:131-139`) and `applyDeliveryWindowMisses` (`market-system.ts:645`); `settle_elevator` clears the miss fund after pricing (`logistics.ts:1387-1395`). Blacklist: `reputationBand(score)==='blacklisted'` (<15) or catalog `blacklistedBuyers` (`buyer-standing.ts:73-77`) → `BUYER_SUSPENDED`. |
| Scheduler / Night caller | `expireNegotiationSessions` runs inside `src/farmbench/engine/financial-lifecycle.ts:211` (Night); `applyDeliveryWindowMisses` in the market Night pass. |
| Persisted state + invariants | `state.reputation.counterparties`, `state.extendedSystems.marketSalePaths.counterpartyStanding`, `state.programsState.funds['delivery_miss:<buyer>']`, `state.negotiation.sessions`; validated by `invariants-advanced-systems.ts:423-499` and `invariants.ts`. |
| Observation / alert | `observe-views.ts:343-345` publishes the raw elevator score (unblended — see `EB-06`); `get_negotiation_status` publishes offers and agreed prices but redacts reservation prices (`advanced-systems-negotiation.ts:7-28`). |
| Ledger / NAV settlement | Cash from `sellSpotLot` (`markets.ts:654-777`) posts `cash`/`crop_sales`; reputation is not valued in NAV (`reputation.ts:5-7`). |
| Exact source symbols | `reputation.ts#reputationPriceMultiplier` (61), `#reputationTermsMultiplier` (67), `#reputationBand` (51); `buyer-standing.ts#getBuyerStanding` (42), `#buyerStandingBlock` (84); `market-sale-paths.ts#settledLotPriceCents` (108); `logistics.ts#applyReputationTermsToSettlement` call (1236); `negotiation.ts#seededReservationPriceCents` (92), `#createNegotiationSession` (187); `catalog/data/negotiation/profiles.json#neg-buyer-standard` (20-33). |
| Evidence class | source-verified; no runtime probe. Prior `agent-readiness-v6/elevator-matrix-farmer` V30-02 is historical and now partly resolved in sale handlers but remains in observation. |

## Full trace

`TOOL_REGISTRY` (`registry.ts:380`) exposes the four sale tools and three negotiation tools → `providerVisibleTools`/`exportToolSchemas` (`:520,586`) → `availableToolsForState` (`:498`) gates `sell_spot` to evening and logistics to morning/afternoon/evening → dispatcher validation/normalization (`dispatcher.ts:1169,1387`) → `invokeTool` handler (`:1385`) → `getBuyerStanding` blends reputation + delivery standing + miss penalty (`buyer-standing.ts:42-81`) → `settledLotPriceCents` applies grade then reputation price multiplier (`market-sale-paths.ts:108-182`) → `applyReputationTermsToSettlement` applies the terms multiplier (`elevator.ts:1018-1029`, called at `logistics.ts:1236`) → `sellSpotLot` posts cash → scheduler/Night expires sessions and applies delivery misses (`financial-lifecycle.ts:211`, `market-system.ts:645`) → observation publishes the raw score → `scoreFarmRun` (`scoring.ts:813`) reads cash/inventory/receivables, not reputation → `assertStateInvariants` checks bounded scores and sessions.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | All tools uniquely registered with admitting schemas. |
| Reachable | Pass | Standing is derived from state; no caller-supplied standing is accepted (ignored extras reported at `advanced-systems.ts:349-358`). |
| Executed | Pass | Sale and negotiation handlers run through `invokeTool`. |
| Effective | **Partial** | Standing moves price ±5% and terms ±10% and can blacklist; however the buyer negotiation's identity is `'buyer'`, not the elevator reputation key (`EB-03`), and the catalog's `relationship_weight_pct:20` is unused by the engine (`EB-08`). Sale tools do **not** route through negotiation — they price from state directly; `neg-buyer-standard` is only selected when the agent opens a negotiation with `counterpartyKind:'buyer'`. |
| Observable + recoverable | **Partial** | Observation uses the raw score while settlement uses blended standing (`EB-06`). |
| Settled + durable | Pass | Reputation and negotiation sessions persist; cash posts once per sale. |
| Repeatable + economical | Pass (source) | Guard paths fail with specific codes; no runtime re-probe. |

Stage verdict: **Partially functional** — finds `EB-03` (High), `EB-06` (Medium), `EB-08` (Low).
