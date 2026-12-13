# Verification - NPC-competitor benchmark farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized; runtime behavior is **not re-probed**. No full test suite, check chain or live model provider was run. Claims are **source-verified**.

## Verified (source-verified)

- Arena creation and opening economics (`src/farmbench/engine/competitor-arena.ts#createCompetitorArenaState`, `#competitorOpeningEconomics`, `#competitorBookedUnits`).
- Once-per-day advance, bounded elevator slots and preserved farm reservations (`competitor-arena.ts#advanceCompetitorArenaState`, `#elevatorSlots`).
- Elevator contention at the delivery gates (`src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` and the `SLOT_FULL` checks).
- Contractor share readout and absence of a booking caller (`src/farmbench/runner/competitors.ts#shareArenaCapacity`; `src/farmbench/engine/contractor-capacity.ts#bookContractor`).
- Relative rank readout and validity evidence (`src/farmbench/runner/competitors.ts#relativeNavRanking`; `src/farmbench/validity/competitors.ts#relativeNavEvidence`).
- One canonical `DAILY_RETURN_BPS` table (`competitor-arena.ts:41`).

## Not verified

- Any runtime arena NAV path, slot refusal, contractor booking or rank.
- Whether a fixed-seed 365-day run reaches terminal state without harness faults.
- Economic viability of trying to beat NPC NAV.

## Queries used

- `grep "shareArenaCapacity|competitorQueueBuForDay|competitorArenaSummary|DAILY_RETURN_BPS"`.
- `grep "farmContractorSharePct|contractorCapacityPct"`.
- `grep "bookContractor("` and `grep "remainingReceivingBu"`.
- Direct reads of `competitor-arena.ts`, `runner/competitors.ts`, `validity/competitors.ts`, `logistics.ts` and `hire-contractor.ts`.

## Environment limitations

None. No Input/output error was encountered.
