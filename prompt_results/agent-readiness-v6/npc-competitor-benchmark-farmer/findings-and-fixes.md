# Findings and fixes

Ranked. Runtime was not re-probed.

## F109-01 — High — NPC contractor-capacity contention is published but not applied

- Severity: High (advertised capability materially misleading: the shared contractor pool does not actually shrink).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (`:226-260`); publication `src/farmbench/tools/registry/advanced-systems.ts:2457-2466`; booking `src/farmbench/engine/contractor-capacity.ts#bookContractor` (`:354-431`) and `#contractorAdjustedRemainingPct` (`:440-453`).
- Re-verified: `advanced-systems.ts:2457-2466` still computes and publishes `farmContractorSharePct`; `bookContractor` (`contractor-capacity.ts:354-431`) still builds its context only from agent rows. Agent bookings themselves do draw down through `bookedCrewDaysForWeek` (`tools/registry/machinery/hire-contractor.ts:545,708`), so the gap is specifically NPC capacity (source-verified).
- Why: The arena computes the farm's contractor share against NPC-declared capacity and the status tool displays it, and the elevator path genuinely enforces NPC-booked units. But `bookContractor` builds its `bookedCrewDaysForWeek` only from agent bookings; it never consumes `npcContractorCapacityPct` or `farmContractorSharePct`. An agent's contractor availability is unchanged by NPC competitors, contradicting the "shared contractor capacity" description (`advanced-systems.ts:2424`).
- Exact fix: Persist the NPC-drawn contractor crew-days (or the aggregate NPC pct) into the capacity context and include it in `contractorAdjustedRemainingPct`'s `bookedCrewDays` (or scale `quote.poolCrewDays` by the farm's arena share) before `bookContractor` computes `availableCrewDays`. Prefer a single helper `sharedContractorDrawdown(state)` used by both the status view and `bookContractor`.
- Positive regression: with competitors defined, `bookContractor` returns fewer `availableCrewDays` (and possibly `CONTRACTOR_UNAVAILABLE`) than with an empty arena at the same seed/week.
- Negative regression: an empty competitor arena leaves contractor capacity identical to today's behavior.

## F109-03 — Low — Elevator slot `ownerId` attribution is round-robin, not state-derived

- Severity: Low (localized observability drift).
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/competitor-arena.ts:110-149` (owner assignment at `:135-136`).
- Re-verified: `competitor-arena.ts:135-136` (source-verified) - `owner = ownerBookedUnits[index % max(1, ownerBookedUnits.length)]` still assigns by slot index.
- Why: `bookedUnits` is the capped sum over all competitors, but each slot's `ownerId` is assigned `ownerBookedUnits[index % ownerBookedUnits.length]`, i.e. by slot index rather than by which competitor actually booked those units. The per-slot owner label can therefore misattribute units.
- Exact fix: Attribute `ownerId` from a deterministic prefix allocation of each competitor's `bookedUnits` (e.g. walk sorted owners and assign the slot's units to the covering owner), or drop the per-slot `ownerId` and report owner totals only.
- Positive regression: for two competitors with different booked units, the sum of slot `ownerId` units matches each competitor's `competitorBookedUnits`.
- Negative regression: a single-competitor arena attributes every booked slot to that competitor.

## F109-02 — Resolved (not reported open)

`DAILY_RETURN_BPS` is now a single canonical table at `src/farmbench/engine/competitor-arena.ts:41-47`, re-exported by `src/farmbench/runner/competitors.ts:19-22` and imported once for use (`:14-17`). There is no second table to drift.

Re-verified: `competitor-arena.ts:41-47` (source-verified) - still one table, consumed at `:278` and `runner/competitors.ts:114`.

## New findings (enhancement pass)

## NEW-01 - Medium - a seven-day elevator capacity total is fed to a one-day market clearing

- Severity: **Medium** (materially misleads the agent about elevator queue and allocation in the arena status tool).
- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` (`:246-253`), `src/farmbench/tools/registry/advanced-systems.ts#get_competitors` (`:2479-2484`), `src/farmbench/runner/competitors.ts#clearSharedMarket` (`:165-208`).
- Why: `competitorArenaSummary` sums `capacityUnits` across all seven rolling elevator slots (7 × 5,000 = 35,000) and the status tool passes that total as `elevatorCapacityBu` to `clearSharedMarket`, which treats it as one day's capacity: it reports `elevatorQueueBu = max(0, totalSupplyBu - capacity)` and `farmAllocationBu = min(farmSupplyBu, capacity)`. The real delivery gate reads one day's slot (`tools/registry/logistics.ts:289-297`), so the status clearing understates the queue and overstates same-day allocation roughly sevenfold.
- Exact fix: pass the current day's slot capacity (or the per-day `ELEVATOR_DAILY_CAPACITY_UNITS`) to `clearSharedMarket`, and keep the seven-day sum only in a separately named weekly field; or make `clearSharedMarket` take a `days` argument and divide explicitly.
- Positive regression: with 30,000 bu of combined supply, the status queue equals `30,000 - 5,000` for the day, not `30,000 - 35,000`.
- Negative regression: with an empty arena or zero supply, queue and allocation stay zero, and the weekly capacity field still totals seven slots.

## Enhancement pass summary

- F109-01: **Confirmed** (High) - contractor contention still published but not applied at `bookContractor`.
- F109-03: **Confirmed** (Low) - round-robin `ownerId` at `competitor-arena.ts:135-136`.
- F109-02: **Resolved confirmed** - single `DAILY_RETURN_BPS` table.
- NEW-01: **New** (Medium) - weekly elevator capacity used as a daily clearing capacity.
- Corrected trace pointer: arena state is created at `engine/facade.ts:200`; `facade.ts:317` is the tick-system assembly (stage-opening updated).
- Invalidated: none.
