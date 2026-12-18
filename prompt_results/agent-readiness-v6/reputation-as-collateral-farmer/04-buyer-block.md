# Stage 4 — Buyer block

**Stage claim:** `buyerStandingBlock` refuses a sale at a suspended buyer and returns the enabling alternative; a low score has a remediation path.

**Gate verdict:** **PARTIAL — REP-02 open.** The refusal is live across every selling outlet, and a *listed* blacklist is appealable with evidence. A *score-band* blacklist returns a read-only enabling tool and cannot be appealed, and the sale that would raise the score is itself blocked.

## Gate matrix

| Gate | Status | Decisive source evidence |
|---|---|---|
| Exposed | Pass | `sell_spot`, `settle_elevator`, `sell_direct`, `appeal_contract_default` (order 79), `get_market_standing` (order 80, phase `'*'`) in `markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts#marketChannelsToolEntries`. All provider-admitted. |
| Reachable | Pass | `buyerStandingBlock` is reached from `sell_spot` (`markets-tool-sell-spot.ts:203-217`), `settle_elevator` (`logistics.ts:1560-1572`), `markets.ts:176, 1429`, `community.ts:577` (co-op delivery), `advanced-systems.ts:767` (negotiation), `market-system.ts:1572`, `marketing-contracts.ts:1118`. |
| Executed | Pass | It returns `{code:'BUYER_SUSPENDED', enablingTool}` *before* cash/inventory movement; handlers return immediately with unchanged state. Listed appeals post a `marketing`/`cash` ledger pair and a `NOTICE-APPEAL-GRANTED` row (`market-channels.ts:339-412`). |
| Effective | Pass | A listed buyer's appeal clears `blacklistedBuyers`, raises `counterpartyStanding` by 10, clears `buyer_default:` markers and calls `restoreDefaultReputation` (+30) plus `clearReputationViolations` (`market-channels.ts:356-435`; `marketing-contracts.ts#restoreDefaultReputation`, 195-219). |
| Observable and recoverable | **Partial** | Band cause points at `get_market_standing`, which returns only `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` (`market-channels.ts:442-461`) — no score, band, multiplier or `blacklistCause`, and no `buyer` filter. `appeal_contract_default` refuses when the buyer is not on `blacklistedBuyers` (`market-channels.ts:286-295`). This is **REP-02**. |
| Settled and durable | Pass | `blacklistedBuyers`, `counterpartyStanding`, `defaults`, `reputation.counterparties` and `buyer_default:` markers are persisted and covered by the standing reload invariant (`invariants-standing-reload.ts#22-97`). |
| Repeatable and economical | Pass | Appeal costs 25,000c once per granted case; evidence must be corroborated (`appealEvidenceSatisfied`); standing can be rebuilt by later sales once unblocked (`recordBuyerSale`). |

## Evidence matrix

| Claim | Source symbol | Evidence class | Note |
|---|---|---|---|
| One block authority, many outlets | `buyer-standing.ts#buyerStandingBlock` (222-235), call sites listed above | source-verified | Live; resolved item confirmed at current symbol owner. |
| Cause decides the enabling tool | `buyer-standing.ts:193-197, 229-234` | source-verified | `list` → `appeal_contract_default`; `band` → `get_market_standing`. |
| Listed blacklist is appealable | `market-channels.ts#appeal_contract_default` (269-437) | source-verified | Evidence + 25,000c fee + granted=true; restores reputation and standing. |
| Band blacklist has no recovery | `buyer-standing.ts:215-234` (doc comment), `market-channels.ts:286-295`, `reputation.ts#recordSaleReputation` | source-verified | **REP-02.** Only positive elevator writer is a sale, which the block refuses. |
| Enabling tool cannot explain the block | `market-channels.ts#get_market_standing` (442-461), `input-schema-fallbacks.json` `get_market_standing` key set | source-verified / committed-artifact | No score/band/cause; part of REP-02's observability facet. |
| Buyer keys are folded before the block | `buyer-standing.ts#standingKeyForBuyer` (62-79), `#buyerStandingAliases` (54-56) | source-verified | `spot_elevator`/`elevator-staff`/`elevator` share one standing. |
| Alert names the standing read | `observe-alerts.ts:3259-3260` | source-verified | `get_market_standing` also named here. |

## Complete trace

1. **Public tool/action + schema.** `sell_spot` (`markets-tool-sell-spot.ts`), `settle_elevator` (`logistics.ts#1406-1412`), `sell_direct` (`market-channels.ts:463-472`), `appeal_contract_default` (`market-channels.ts#269-274`, optional `buyer`/`buyerId`, `evidence`/`evidenceType`/`notes`/`reason`), `get_market_standing` (`market-channels.ts#442-447`, no buyer key in the generated schema).
2. **Registration and availability.** `marketChannelsToolEntries` and `logisticsToolEntries` are merged into `TOOL_REGISTRY` (`registry.ts#TOOL_REGISTRY`, 844-905); `providerVisibleTools` (968-970) and `availableToolsForState` (1054-1088) admit them; `get_market_standing` is phase `'*'`.
3. **Handler.** `buyerStandingBlock(state, buyerId)` → `getBuyerStanding` → `standing.blacklistCause` (`list` from persisted `blacklistedBuyers` across aliases; `band` from `reputationBand(score) === 'blacklisted'`, i.e. score < 15) → immediate refusal or appeal path.
4. **Engine mutation.** None on refusal (state identical, hash witness emitted by `invokeToolInternal`). On a granted appeal: ledger + cash, `blacklistedBuyers` filter, `counterpartyStanding[buyer] + 10`, applications marker removal, `NOTICE-APPEAL-GRANTED`, `restoreDefaultReputation`, `clearReputationViolations`.
5. **Scheduler/Night caller.** No Night caller is required for the block itself; it is evaluated in the sale handler. Default/collection settlement (`marketing-contracts.ts#settleDueForwardContracts`) checks `buyerStandingBlock` at line 1118. The regulator standing that feeds the score is settled at Night via `compliance.ts#sweepComplianceFilings`.
6. **Persisted state and invariants.** `reputation.counterparties`, `extendedSystems.marketSalePaths.{blacklistedBuyers, counterpartyStanding}`, `programsState.applications` `buyer_default:` markers; `assertStandingReloadRoundTrip` and `assertStandingDutiesState` (`state/invariants.ts:156, 195`).
7. **Observation or alert.** `get_reputation('elevator')` reveals score/band; `get_market_standing` reveals only the blacklist array; `observe-alerts.ts:3259-3260` and `buyerStandingBlock.enablingTool` are the disclosed next steps. For a band block, the disclosed step is a read-only tool that cannot act.
8. **Ledger/NAV settlement.** Refusal posts nothing; a granted appeal posts 25,000c `marketing`/`cash` and restores priced standing used by stages 2–3. No NAV bucket is posted for reputation itself beyond the holding overlay.
9. **Exact source symbols.** `buyer-standing.ts#{getBuyerStanding, buyerStandingBlock, standingKeyForBuyer, regulatorComplianceFactor, recordBuyerSale}`; `market-channels.ts#{appeal_contract_default, get_market_standing}`; `marketing-contracts.ts#{restoreDefaultReputation, appealEvidenceSatisfied}`; `reputation.ts#{reputationBand, REPUTATION_TRUSTED_MIN_SCORE, recordSaleReputation}`; `markets-tool-sell-spot.ts:203`; `logistics.ts:1560`.

## Finding attached to this stage

**REP-02 [Medium]** — A score-band buyer blacklist has no remediation path. Exact fix, positive and negative regressions in [findings-and-fixes.md](findings-and-fixes.md#rep-02-medium-score-band-blacklist-has-no-remediation-path).

**Secondary observation (not re-ranked):** `rankHaulDestinations` (`logistics.ts#432-526`) and `get_elevator_matrix` (`logistics.ts:789-798`) do not call `buyerStandingBlock`, so a blacklisted destination can be ranked/visited before `settle_elevator` refuses it. Tracked in `verification.md#Secondary source-verified observations`.

**Evidence class:** source-verified; no runtime probe.
