# Verification — Prairie Growers Co-op representative (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines. All findings and stage claims use this class.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `catalog/data/community/neighbours.json:73-82` (`neighbour-coop`, 4.2 km north, standing 50); `catalog/data/competitors/competitors.json:32` (`npc-prairie` distinct)
- `engine/coop.ts#PATRONAGE_CASH_PCT#COOP_EQUITY_HAIRCUT_PCT#COOP_DELIVERY_BUYER_ID#COOP_NEIGHBOUR_ID#capitalCallCents#coopEquityValueCents#coopEquityFromState`
- `engine/coop-system.ts#COOP_CAPITAL_CALL_KIND#coopCapitalCallTerms#applyCoopCallDefault#settleDueCoopCapitalCalls#writeDownCoopFailure`
- `engine/buyer-standing.ts#buyerStandingKey#getBuyerStanding#buyerStandingBlock#recordBuyerSale`
- `engine/community.ts#createNeighbourState#DONATION_COUNTERPARTY_KINDS#adjustNeighbourStanding#communityReport#neighbourSaleBlock`
- `engine/negotiation.ts#counterpartyKind` (`coop_buyer` at `:31-38`); `engine/reputation.ts#COUNTERPARTY.coop#coopContract`
- `tools/registry/community.ts#get_community#get_reputation#deliver_to_coop` (`:534-542` premium, `:680-685` mirror), `#trade_with_neighbour` (`:726-756`), `#donationPreconditions` (`:184-191`), `#donate`
- `engine/elevator.ts#buildSettlementTicket`; `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState`

## Stale, absent or contradicted claims

- CR-01/CR-02/NB-01/NB-03 re-verified present; none fixed.
- Confirmed correct: `neighbour-coop` catalog identity/kind/distance/standing; `npc-prairie` is a separate competitor; co-op equity/call/patronage helpers have live callers and persist to NAV; `counterpartyKind` keeps co-op distinct from NPC farms.
- No runtime probe; no economic viability inferred.

## Findings register

- CR-01 (Medium), CR-02 (Medium), NB-01 (Medium), NB-03 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
