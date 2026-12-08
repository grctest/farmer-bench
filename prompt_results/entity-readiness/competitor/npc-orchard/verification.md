# Verification - npc-orchard

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 180 acres, NAV 165,000,000c, pumpkin/corn_early, crew 2, 3 machines, contractor 20%, balanced (`src/farmbench/catalog/data/competitors/competitors.json`).
- Shared arena system, opening economics, summary exposure and elevator queue contention as verified in `npc-hansen` (`src/farmbench/engine/competitor-arena.ts`, `facade.ts`, `dispatcher.ts`, `advanced-systems.ts:2418`, `logistics.ts:289/479/570`).

## Not verified

- Any runtime outcome or economic magnitude (no probe).
- Session filesystem I/O errors were intermittent; retries succeeded where results are cited.

## Enhancement pass

Re-read in this pass (read/grep only; no bash, no tests, no lat CLI):

- `src/farmbench/catalog/data/competitors/competitors.json:19-30`: `npc-orchard` row (180 acres, 165,000,000c, pumpkin/corn_early, crew 2, machines 3, 20%, balanced) - exactly as reported.
- `src/farmbench/engine/competitor-arena.ts` (whole file): constant 26, `bookedUnitsForContractorPct` 28-31, `competitorBookedUnits` 34-38, `DAILY_RETURN_BPS` 41-47, `competitorOpeningEconomics` 57-79, `elevatorSlots` 110-150 (owner rotation 135-136, aggregate cap 121-124), `createCompetitorArenaState` 153-169, `createCompetitorSystem` 172-178, `publicCompetitorRows` 181-185, `competitorArenaSummary` 193-256, `advanceCompetitorArenaState` 259-327.
- `src/farmbench/engine/facade.ts:197-205, 315-318` and `src/farmbench/runner/dispatcher.ts:418-422`: arena created at run open and the competitor tick system installed.
- `src/farmbench/runner/competitors.ts:165-310`: `clearSharedMarket`, `shareArenaCapacity`, `relativeNavRanking`.
- `src/farmbench/engine/scoring.ts:987-1003, 1054-1079`: `npcCapacityNavAdjustmentCents` and its application in `scoreFarmRun`.
- `src/farmbench/tools/registry/advanced-systems.ts:2415-2520`: `get_competitors` spreads the arena summary, shared capacity, shared-market clearing and relative-NAV rows.
- `src/farmbench/tools/registry/logistics.ts:109-144, 289-327, 479, 570, 1290-1343`: receiving capacity, `competitorQueueBuForDay`, `withFarmSlotReservation`, booking gate.
- `src/farmbench/tools/registry/foundation.ts:965-984, 1186-1205`: `get_elevator_slots` report.
- `src/farmbench/engine/observe-views.ts:1418-1452` and `observe-alerts.ts:2872-2886`: elevator observation slice and fully-booked alerts.
- `src/farmbench/engine/state/advanced-systems-state.ts:170-186`: `SharedElevatorSlotState` (`ownerId` is the booking owner).
- `src/farmbench/engine/state/invariants-advanced-systems.ts:612-649`: slot invariants (booked <= capacity; ownerId only non-empty).
- `lat.md/events-markets.md:33-39` (supply shocks and competitors) and `lat.md/runner-internals.md:55-61` (scripted competitors) confirm the documented deterministic arena; `lat.md/marketing-channels.md:71-77` confirms per-buyer receiving bands.

Queries used: `grep npcCapacityNavAdjustmentCents|competitorQueueBuForDay|competitorArenaSummary|shareArenaCapacity|clearSharedMarket|relativeNavRanking|createCompetitorSystem|createCompetitorArenaState` over `src/farmbench`; `grep withFarmSlotReservation|elevatorSlots`; `grep elevatorSlotReport|get_elevator_slots|get_shared_market`; `grep bookedUnits|ownerId|elevatorSlots|5000|saturat` over the competitor report folders; `grep receivingCapacityBu|ELEVATOR_DAILY_CAPACITY|capacityUnits|daily_capacity`.

Evidence classes: every material claim above is **source-verified** (file:line). Nothing was runtime-probed: no dispatcher probe was authorised, so the fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) was not exercised; the economic magnitude of NPC contention remains not established.

Dispositions: 7 confirmed / 2 corrected / 0 invalidated / 2 new (NEW-01 Medium, NEW-02 Low). See [README.md](README.md#new-findings-enhancement-pass).
