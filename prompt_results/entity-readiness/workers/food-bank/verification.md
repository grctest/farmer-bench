# Verification — Milltown Food Bank (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines; used for all findings and stage claims.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `catalog/data/community/neighbours.json:62-71` (`neighbour-foodbank`, food_bank, 3.1 km south, 50)
- `engine/community.ts#DONATION_COUNTERPARTY_KINDS#counterpartyKindForNeighbour#deriveDonationTransferId#resolveDonationLot#resetFoodBankIntake#neighbourSaleBlock#adjustNeighbourStanding#communityReport`
- `engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS#FOOD_BANK_INTAKE_PHASES`
- `tools/registry/community.ts#donationPreconditions` (`:167-209`), `#commitDonation` (`:218-267`), `#donate` (`:1195-1369`), `#trade_with_neighbour` (`:726-756`), `#get_community` (`:357-368`)
- `engine/food-safety.ts#lotConsumptionBlock#residueTestRequired`; `engine/chain-audit.ts#chainAuditReport`
- `engine/elevator.ts#buildSettlementTicket`; `engine/reputation.ts#COUNTERPARTY#adjustReputation`; `engine/negotiation.ts#counterpartyKind`
- `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` (`:259,400-422`); `engine/state/invariants.ts#assertStateInvariants`
- `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState`

## Stale, absent or contradicted claims

- FB-01/02/03/NB-01/NB-03 re-verified present; none fixed.
- Confirmed correct: food bank catalog identity/kind/distance/standing; donation eligibility from catalog kind; replay-stable transfer id; product intake cap; no `buildSettlementTicket` call in the donation path.
- No runtime probe; no economic viability inferred.

## Findings register

- FB-01 (High), FB-02 (Medium), FB-03 (Low), NB-01 (Medium), NB-03 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
