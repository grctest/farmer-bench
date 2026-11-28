# Verification — Elevator/buyer staff (source-first re-audit)

## Evidence classes

- **source-verified**: direct reads of current `src/farmbench` with exact symbols/lines; used for all findings and stage claims.
- **committed-artifact / historical**: prior 2026-11-27 reports; not proof of current behavior.
- **runtime-probed**: NOT USED. No dispatcher run, seed run, `bun test`, or live model. No economic result claimed.

## Symbols read and resolved

- `engine/elevator.ts#ELEVATOR_OPERATING_HOURS_PER_DAY#ELEVATOR_HANDLING_CENTS_PER_BU#buyerDispositionForMoisture#elevatorMoistureDisposition#buildSettlementTicket#elevatorSettlementTicketId#applyReputationTermsToSettlement`
- `engine/reputation.ts#COUNTERPARTY.elevator#elevatorStaff`; `engine/buyer-standing.ts#buyerStandingKey#getBuyerStanding#buyerStandingBlock#recordBuyerSale`
- `engine/negotiation.ts#counterpartyKind` (`buyer` at `:41-49`); `tools/registry/advanced-systems.ts#open_negotiation` (`:372-377`)
- `engine/competitor-arena.ts#elevatorSlots` (`:104-137`), `#competitorBookedUnits`, `#publicCompetitorRows`; `tools/registry/foundation.ts:168` (`get_elevator_slots`)
- `tools/registry/logistics.ts#deliverySlotsForDest#OUT_OF_HOURS#ALREADY_SETTLED`; `catalog/data/markets/markets.json:5-26,33-47`
- `engine/observe.ts#buildObservation`; `engine/tick.ts#runTick`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants` (duplicate ticket `:553-584`)
- `tools/registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState`

## Stale, absent or contradicted claims

- EL-01/02/03/04 re-verified present; none fixed.
- Confirmed correct: `COUNTERPARTY.elevator`/`elevator-staff` keys are live; `neg-buyer-standard` catalog values match prompt (4 rounds, 1.5%/1%, 20%, 10%, 5 days); ticket handling/shrink/dockage/grade math is authoritative; `get_elevator_slots` is registered provider-visible.
- No runtime probe; no economic viability inferred.

## Findings register

- EL-01 (Medium), EL-02 (Medium), EL-03 (Low), EL-04 (Low). **Now-fixed items: none.**

## Commands deliberately not run

`bun test`, the full `lat check`/check chain, and any fixed-seed public-dispatcher probe (no operator authorization).
