# Verification - npc-prairie

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 1,120 acres, NAV 780,000,000c, corn/soybean, crew 5, 9 machines, contractor 55%, aggressive (`src/farmbench/catalog/data/competitors/competitors.json`).
- Shared arena system, opening economics, summary exposure, booked-units share and elevator queue contention as verified in `npc-hansen`.

## Not verified

- How the `aggressive` behaviour changes arena actions (CP-N2).
- Any runtime outcome or economic magnitude (no probe).

## Enhancement pass

Re-read in this pass (read/grep only; no bash, no tests, no lat CLI):

- `src/farmbench/catalog/data/competitors/competitors.json:31-43`: `npc-prairie` row (1,120 acres, 780,000,000c, corn/soybean, crew 5, machines 9, 55%, aggressive) - exactly as reported.
- `src/farmbench/engine/competitor-arena.ts` (whole file): constant 26, `bookedUnitsForContractorPct` 28-31, `competitorBookedUnits` 34-38, `DAILY_RETURN_BPS` 41-47, `competitorOpeningEconomics` 57-79 (cash ratio 76), `elevatorSlots` 110-150 (owner rotation 135-136, aggregate cap 121-124), `createCompetitorArenaState` 153-169, `createCompetitorSystem` 172-178, `publicCompetitorRows` 181-185, `competitorArenaSummary` 193-256, `advanceCompetitorArenaState` 259-327 (behaviour bps 277-296).
- `src/farmbench/runner/competitors.ts:97-137` (`advanceCompetitorArena` volatility by behaviour), 165-310 (`clearSharedMarket`, `shareArenaCapacity`, `relativeNavRanking`).
- `src/farmbench/engine/facade.ts:197-205, 315-318` and `src/farmbench/runner/dispatcher.ts:418-422`: arena created at run open and tick system installed.
- `src/farmbench/engine/scoring.ts:987-1003, 1054-1079`: `npcCapacityNavAdjustmentCents` applied to opening and terminal NAV.
- `src/farmbench/tools/registry/advanced-systems.ts:2415-2520`: `get_competitors` (summary, shared capacity, clearing, relative NAV).
- `src/farmbench/tools/registry/logistics.ts:109-144, 289-327, 479, 570, 1290-1343`: receiving capacity, `competitorQueueBuForDay`, `withFarmSlotReservation`, booking gate.
- `src/farmbench/tools/registry/foundation.ts:965-984, 1186-1205`; `observe-views.ts:1418-1452`; `observe-alerts.ts:2872-2886`.
- `src/farmbench/engine/state/advanced-systems-state.ts:170-186` and `invariants-advanced-systems.ts:612-649`: slot shape and invariants.
- `lat.md/events-markets.md:33-39`, `lat.md/runner-internals.md:55-61`, `lat.md/marketing-channels.md:71-77`: documented deterministic arena, behaviour return table and per-buyer receiving bands.

Queries used: `grep npcCapacityNavAdjustmentCents|competitorQueueBuForDay|competitorArenaSummary|shareArenaCapacity|clearSharedMarket|relativeNavRanking|createCompetitorSystem|createCompetitorArenaState`; `grep withFarmSlotReservation|elevatorSlots`; `grep elevatorSlotReport|get_elevator_slots|get_shared_market`; `grep bookedUnits|ownerId|elevatorSlots|5000|saturat` over the report folders; `grep receivingCapacityBu|ELEVATOR_DAILY_CAPACITY|capacityUnits|daily_capacity`; `grep advanceNpcs|advanceCompetitorArena\(|createNpcArena|relativeNav\(|clearSharedArenaMarket`.

CP-N2 re-derived: `aggressive` gives `DAILY_RETURN_BPS = 5` vs 3/2 and 12% opening cash vs 22% (`competitor-arena.ts:41-47, 76, 278`), plus volatility 2 in the runner variant (`runner/competitors.ts:114-121`). Behaviour does not affect `contractorCapacityPct`, booked units or elevator slots, and `publicCompetitorRows` does not expose it.

Evidence classes: every material claim above is **source-verified** (file:line). Nothing was runtime-probed: no dispatcher probe was authorised, so the fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) was not exercised.

Dispositions: 7 confirmed / 3 corrected / 0 invalidated / 2 new (NEW-01 Medium, NEW-02 Low; CP-N2 corrected). See [README.md](README.md#new-findings-enhancement-pass).
