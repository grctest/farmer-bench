# Findings and fixes

Ranked. Runtime was not re-probed.

## F109-01 — High — NPC contractor-capacity contention is published but not applied

- Severity: High (advertised capability materially misleading: the shared contractor pool does not actually shrink).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (`:226-260`); publication `src/farmbench/tools/registry/advanced-systems.ts:2457-2466`; booking `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:354-431`) and `#contractorAdjustedRemainingPct` (`:440-453`).
- Why: The arena computes the farm's contractor share against NPC-declared capacity and the status tool displays it, and the elevator path genuinely enforces NPC-booked units. But `bookContractor` builds its `bookedCrewDaysForWeek` only from agent bookings; it never consumes `npcContractorCapacityPct` or `farmContractorSharePct`. An agent's contractor availability is unchanged by NPC competitors, contradicting the "shared contractor capacity" description (`advanced-systems.ts:2424`).
- Exact fix: Persist the NPC-drawn contractor crew-days (or the aggregate NPC pct) into the capacity context and include it in `contractorAdjustedRemainingPct`'s `bookedCrewDays` (or scale `quote.poolCrewDays` by the farm's arena share) before `bookContractor` computes `availableCrewDays`. Prefer a single helper `sharedContractorDrawdown(state)` used by both the status view and `bookContractor`.
- Positive regression: with competitors defined, `bookContractor` returns fewer `availableCrewDays` (and possibly `CONTRACTOR_UNAVAILABLE`) than with an empty arena at the same seed/week.
- Negative regression: an empty competitor arena leaves contractor capacity identical to today's behavior.

## F109-03 — Low — Elevator slot `ownerId` attribution is round-robin, not state-derived

- Severity: Low (localized observability drift).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/competitor-arena.ts:110-149`.
- Why: `bookedUnits` is the capped sum over all competitors, but each slot's `ownerId` is assigned `ownerBookedUnits[index % ownerBookedUnits.length]`, i.e. by slot index rather than by which competitor actually booked those units. The per-slot owner label can therefore misattribute units.
- Exact fix: Attribute `ownerId` from a deterministic prefix allocation of each competitor's `bookedUnits` (e.g. walk sorted owners and assign the slot's units to the covering owner), or drop the per-slot `ownerId` and report owner totals only.
- Positive regression: for two competitors with different booked units, the sum of slot `ownerId` units matches each competitor's `competitorBookedUnits`.
- Negative regression: a single-competitor arena attributes every booked slot to that competitor.

## F109-02 — Resolved (not reported open)

`DAILY_RETURN_BPS` is now a single canonical table at `src/farmbench/engine/competitor-arena.ts:41-47`, re-exported by `src/farmbench/runner/competitors.ts:19-22` and imported once for use (`:14-17`). There is no second table to drift.
