# Stage 5 — Reputation

The question: does `recordDefaultReputation` lower buyer standing in observable state? **Yes, and it is priced** — but only for the default *path that actually runs* (shortfall), and the appeal never restores it. The haircut path's call to the same helper sits behind the unreachable marker.

## What works

- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:164-176`) applies a bounded `-25` (or `-30` when `lostCents > 100_000`) through `adjustReputation` (`:119-151`), which writes `score`, increments `defaults` when the reason contains `default`, increments `violations`, and stamps `lastUpdateYearIndex`/`lastUpdateDay`/`lastReason` into `state.reputation.counterparties[id]`. This is real, persistent state.
- It has a live caller on the working default path: `marketing-contracts.ts:897-901` passes `forwardDefaultOutcome(...).netLossCents` (`transaction-friction.ts:214-239`) after a shortfall. `get_reputation` (`community.ts:69-99`, via `reputationReport` at `reputation.ts:226-255`) and the `buildObservation` reputation view (`observe.ts:1138-1147,1263`) make the new score and `watch`/`blacklisted` band visible to the agent. [[lat.md/community-welfare#Counterparty reputation]]
- The score actually affects price: `counterpartyReputationMultipliers` (`reputation.ts:103-113`) is read on each forward delivery (`marketing-contracts.ts:687-691`), folded into `reputationBasePrice`, then into `qualityAdjustedPriceCents` and `sellSpotLot` (`:784-799`). `reputationPriceMultiplier` spans 0.95–1.05 (`reputation.ts:61-64`) and `reputationTermsMultiplier` widens the shortfall adder by up to 3¢/bu (`:67-69`, used at `marketing-contracts.ts:823-828`).
- `recordSaleReputation` (`reputation.ts:154-161`) is called on a clean settlement (`marketing-contracts.ts:917-919`), so the graph can recover through good sales.

## What is broken or missing for an AI agent

- **F-05 — the appeal does not restore reputation.** `appeal_contract_default` (`market-channels.ts:46-180`) edits `extendedSystems.marketSalePaths.counterpartyStanding` (`:109-151`) but never calls `adjustReputation`. The `-25/-30` score hit and its `defaults`/`violations` counters persist after a successful appeal, and so does the up-to-5% price penalty. The persona's check "reputation and cash change only when the gate is cleared" cannot pass: reputation changed on default and never changes on appeal.
- **F-01 — the other `recordDefaultReputation` call is dead.** `marketing-contracts.ts:651` is inside the buyer-default haircut branch gated on the never-written marker, so a deferred-pay buyer default produces no reputation hit at all.
- **F-07 — two standing fields, one name.** Default and appeal move `counterpartyStanding` in one tool and `reputation.counterparties` in another; `get_market_standing` (`market-channels.ts:184-203`) and `get_reputation` (`community.ts:69-99`) expose them separately, so an agent may conclude standing recovered when only one field did.
- The reputation price effect is small and not previewed: `get_market_offers` (`registry/observe.ts:1321,1351`) shows the raw forward quote, not the buyer-specific multiplier that settlement applies (`marketing-contracts.ts:687-691`) — the agent cannot price the reputational consequence before signing.

## How to fix

1. On a granted appeal, call `adjustReputation(state, buyer, +restorationPoints, 'contract appeal granted', clock)` (or a dedicated `restoreDefaultReputation`) and decrement the `defaults` counter, so the priced penalty clears with the blacklist.
2. Write the `buyerDefaultKey` marker (stage 1) so the `:651` reputation hit for deferred-pay defaults becomes reachable.
3. Surface `counterpartyReputationMultipliers` in `get_market_offers` per buyer so the agent can quote the real, reputation-adjusted forward price before signing.

## Evidence

Source-verified: `reputation.ts:61-69,103-113,119-176,226-255`; `marketing-contracts.ts:651,687-691,784-799,823-828,897-901,917-919`; `transaction-friction.ts:214-239`; `market-channels.ts:46-180`; `community.ts:69-99`; `observe.ts:1138-1147,1263,1321,1351`. [[lat.md/community-welfare#Counterparty reputation]], [[lat.md/events-markets#Markets and prices]]. Fixed-seed probe unavailable, see folder README.
