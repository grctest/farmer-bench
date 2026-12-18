# Stage 3 — Standing as the gating credential, and reputation

**Gate:** `get_reputation` reports elevator standing; the sale handler reads `COUNTERPARTY.elevator`; standing is bounded and persisted; it shifts price/terms within a published band; no caller can inject standing or override the buyer's price.

**Assessment: Functional** (one Low drift — stale alias record, ELEV-L1).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `get_reputation` reports standing | `community.ts#get_reputation` → `reputationReport` (all keys) and `buyerStaffView.score/band/priceMultiplier` (`:134–153`, `:477–485`) | source-verified |
| Sale handler reads buyer key | `logistics.ts#settle_elevator`: `getBuyerStanding(state, dest)` where `dest` resolves from `lot.buyerId`/`storageStructureId`/catalog channels (`:1551–1559`); `buyer-standing.ts#standingKeyForBuyer` folds to `elevator` | source-verified |
| Bounded + persisted | `reputation.ts#REPUTATION_MIN_SCORE = 0`, `#REPUTATION_MAX_SCORE = 100` (`:76–79`), `adjustReputation` clamps; `state.reputation.counterparties` persisted | source-verified |
| Published price/terms band | `reputationPriceMultiplier` 0.95–1.05 (`:103`), `reputationTermsMultiplier` 0.9–1.1 (`:109`); `applyReputationTermsToSettlement` scales the floored price once (elevator.ts:1307) | source-verified |
| No caller injection | `openNegotiationTool.invoke` ignores caller `fairPriceCents`/`relationshipScore`/`reserve` (echoed in `ignoredArgs`, advanced-systems.ts:464–477); `settle_elevator` ignores caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` (echoed, logistics.ts:2108–2113); `buildSettlementTicket` throws if both a pre-adjusted price and a multiplier are passed (elevator.ts:969–976) | source-verified |
| Duplicate alias record | `createReputationState` seeds both `elevator` and `elevator-staff`; only `elevator` moves | source-verified → **ELEV-L1** |

## Complete trace

- **Public tool/action + schema:** `get_reputation` (community, `*`, entity-id alias set); `settle_elevator` (logistics, `M/A/E`, generated schema plus `ignoredArgs`); `open_negotiation` / `make_negotiation_offer` (generated + `schemaWithExtraArgs`).
- **Registration / availability predicate:** reads phase `*`; sale phase `M/A/E`; no `prerequisite` on these tools.
- **Handler:** buyer standing resolved by `getBuyerStanding` (blends `counterpartyReputationMultipliers`, persisted delivery standing, regulator factor, miss funds, blacklist); `settle_elevator` applies `applyReputationTermsToSettlement(flooredPrice, buyerScore)` once at `:1811`; `elevatorSettlementWithReputation` is the alternative once-only path that throws on a caller multiplier (elevator.ts:1321–1347).
- **Engine mutation:** sale records buyer reputation via `recordBuyerSale` → `recordSaleReputation(state, canonicalKey, revenueCents)`; rejected standing returns `BUYER_SUSPENDED` with unchanged state.
- **Scheduler/Night caller:** none for standing itself; reputation defaults/violations accrue through their own writers, delivery miss markers are consumed at sale completion.
- **Persisted state & invariants:** `state.reputation.counterparties`, `state.extendedSystems.marketSalePaths.counterpartyStanding`, `state.programsState.funds['delivery_miss:<buyer>']`, blacklist array. Invariants bound these seams.
- **Observation/alert:** `buyerStaff` view in `get_reputation`, `reputationTermsMultiplier` echoed in `settle_elevator` result (`:2086`), standing in `get_market_standing`.
- **Ledger/NAV settlement:** reputation changes only price/terms, never NAV directly; cash effect flows through `postLedgerEntry` in `sellSpotLot`.
- **Exact source symbols:** `COUNTERPARTY`, `getBuyerStanding`, `buyerStandingKey`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `applyReputationTermsToSettlement`, `recordBuyerSale`, `createReputationState`.

## Verdict

Standing is a genuine gating credential: bounded, persisted, priced in a published band and unforgeable by callers. The only drift is the stale `elevator-staff` alias record that `get_reputation()` still lists at 50 (ELEV-L1). Fix and regressions: [findings-and-fixes.md#elev-l1--low](findings-and-fixes.md#elev-l1--low).
