# Verification — The Milltown Food Bank

## Evidence classes

- **source-verified**: re-derived from a direct read of current `src/farmbench` file and symbol (line numbers recorded).
- **committed-artifact / historical**: dated prior reports/golden artifacts; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher call, seed run, `bun test`, or live model provider was executed.

## Symbols read and resolved

- src/farmbench/catalog/data/community/neighbours.json#neighbour-foodbank; catalog/community.ts#loadCommunityCatalog
- src/farmbench/engine/community.ts#DONATION_COUNTERPARTY_KINDS, counterpartyKindForNeighbour, deriveDonationTransferId, neighbourSaleBlock, resetFoodBankIntake
- src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS, FOOD_BANK_INTAKE_PHASES, FoodBankIntakeState
- src/farmbench/tools/registry/community.ts#donate, donationPreconditions, commitDonation, trade_with_neighbour
- src/farmbench/engine/food-safety.ts#lotConsumptionBlock; src/farmbench/engine/elevator.ts#buildSettlementTicket (absent from donate)
- src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake

## Stale, absent, or contradicted claims

- Prompt claim "no entity alias collapses the food bank into a sale channel" is false at the tool surface (FB-01).
- No runtime probe was run; no cash-mint success claimed from execution.

## Findings register

- FB-01 (High) — `trade_with_neighbour` has no kind gate: the food bank can be a cash sale outlet
- FB-02 (Medium) — Cash donations bypass the published intake capacity
- FB-03 (Low) — Donation authority defaults to owner when `actingAs` is omitted
- NB-01 (Medium) — Generic `trade_with_neighbour` accepts non-commercial neighbour kinds
- NB-03 (Low) — NAV prices neighbour standing but donations are neutralised without disclosure

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization). Source arithmetic can establish a defect or impossibility, not a dispatcher success. No economic viability is inferred from seed 1 or the scripted reference.
