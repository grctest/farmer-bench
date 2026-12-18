# Stage 6 — Reputation and standing

**Stage verdict: Partially functional.** Reputation multipliers and the default memory are state-derived and exposed once; a default is remembered and appealable. One shortfall applies two near-identical standing hits across the two inputs that `getBuyerStanding` blends (FWD-2026-05), and a seller shortfall is misattributed to the buyer (FWD-2026-03).

Persona/seed: seed `1`, default ruleset, standard opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `COUNTERPARTY` keys are published once | `engine/reputation.ts#COUNTERPARTY:16-40` | source-verified | present |
| Price/terms/service multipliers derive from persisted scores | `reputation.ts#reputationPriceMultiplier`, `#reputationTermsMultiplier`, `#reputationServiceFeeMultiplier`, `buyer-standing.ts#getBuyerStanding` | source-verified | present |
| Forward delivery uses standing from state, not a caller label | `marketing-contracts.ts:1156-1160` (`getBuyerStanding(next, contract.buyer)`), `#settleDueForwardContracts` | source-verified | present |
| A default is remembered | `reputation.ts#recordDefaultReputation:262-274` (score, `defaults`, `lastReason`); `marketSalePaths.blacklistedBuyers`, `counterpartyStanding` | source-verified | present |
| Appeal restores standing/reputation and clears markers | `market-channels.ts#appeal_contract_default` → `restoreDefaultReputation`, `clearReputationViolations`, `clearBuyerDefaultMarkers` | source-verified | present |
| One shortfall = one standing consequence | two hits at `marketing-contracts.ts:1386-1411` feeding `getBuyerStanding:172-177` | source-verified | **fails** → FWD-2026-05 |
| Buyer standing is exposed once with a complete schema | `finance.ts#financeToolEntries`, `finance-credit.ts#financeCreditToolEntries`, `market-channels.ts#get_market_standing` | source-verified | present |

## Complete trace

- **Public tool / action / schema.** `get_market_standing` (`market-channels.ts#marketChannelsToolEntries`, order 79 area), `get_reputation` (`community.ts`), `appeal_contract_default` (order 79, domain markets, action `appeal_default`, phase M/A/E, hand-written schema via declared/arg aliases), `get_lender_status`, `get_contract_terms`. The appeal handler accepts `buyer`/`buyerId`, `evidence`/`evidenceType`/`notes`/`reason`; caller `filed`/`inspectorSignoff`/`weatherRecord` booleans are echoed in `ignoredArgs`.
- **Registration / availability.** `reputation.ts#COUNTERPARTY` is a constant, not a tool; no duplicate registration exists for the standing tools (`TOOL_BY_NAME` uniqueness assertion). Appeal is phase M/A/E; reads are phase `*`.
- **Dispatcher boundary.** `validateToolArgs` / `normalizeToolArgKeys` / `invokeToolCore`; post-mutation invariant check at `dispatcher.ts:1620`.
- **Handler.** `appeal_contract_default` requires a persisted blacklist entry and `appealEvidenceSatisfied(state, evidence)` (buyer_default marker, safety inspection sign-off, or force-majeure weather record), charges a 25,000c fee with `INSUFFICIENT_FUNDS → borrow_operating_line`, clears the blacklist and buyer-default markers, restores `counterpartyStanding`, and calls `restoreDefaultReputation`.
- **Engine mutation.** `recordDefaultReputation` writes `−hit` (−25 for ≤100,000c loss, −30 above) through `adjustReputation`, incrementing `defaults`; `getBuyerStanding` averages `reputationScore` and `deliveryStanding`, applies `regulatorComplianceFactor` (0.25 weight) and returns `priceMultiplier`/`termsMultiplier`; delivery settlement multiplies the persisted price by `standing.priceMultiplier` and the shortfall adder by `2 − standing.termsMultiplier`.
- **Scheduler / Night caller.** No standing-only Night pass; `covenantsNight` reads NAV and lender standing, and `community.ts`/`coop-system.ts` adjust reputations through the same `adjustReputation` authority.
- **Persisted state / invariants.** `state.reputation.counterparties[...]`, `state.extendedSystems.marketSalePaths.{counterpartyStanding,blacklistedBuyers,defaults}`, `programsState.applications` buyer-default markers. `invariants-community.ts` validates community/reputation; `invariants-standing-reload.ts#assertStandingReloadRoundTrip` pins keys across snapshot round-trips.
- **Observation / alert.** `get_market_standing` publishes standing bands and multipliers; `observe-alerts.ts:3258` emits `contract:blacklist:<buyer>` naming `get_market_standing` and `appeal_contract_default`; `observe-views.ts:1904-1937` publishes `defaultMarkers`, `blacklistedBuyers`, `appealEvidenceReady`.
- **Ledger / NAV settlement.** Appeal fee posts `marketing`/`cash`; default and appeal do not change NAV (reputation is explicitly not valued into NAV, `reputation.ts:1-5`). Cash effects flow only through the priced sale/buyback paths.
- **Economics.** Neutral score 50 yields exactly 1.0 for both multipliers; standing effects are bounded (`reputationBand`, clampScore) and never caller-supplied.

## Findings

- FWD-2026-05 (Medium): double standing hit for one shortfall/default.
- FWD-2026-03 (High): the seller-shortfall path writes the *buyer*-default marker, so the buyer takes a reputation hit, standing loss and blacklist for the seller's failure.

## Resolved since prior audit

- The prompt's standing requirements are otherwise met: `COUNTERPARTY`, the three multiplier helpers and `recordDefaultReputation` are live and reachable, and default memory plus appeal are source-verified. No further resolution to report.
