# Verification - npc-willow

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 60 acres, NAV 52,000,000c, alfalfa/canola, crew 1, 2 machines, contractor 10%, conservative (`src/farmbench/catalog/data/competitors/competitors.json`).
- Shared arena system, opening economics, summary exposure, booked-units share and elevator queue contention as verified in `npc-hansen`.

## Not verified

- Any runtime outcome or economic magnitude (no probe).

## Enhancement pass

Re-read in this pass (read/grep only; no bash, no tests, no lat CLI):

- `src/farmbench/catalog/data/competitors/competitors.json:44-56`: `npc-willow` row (60 acres, 52,000,000c, alfalfa/canola, crew 1, machines 2, 10%, conservative) - exactly as reported.
- `src/farmbench/engine/competitor-arena.ts` (whole file): constant 26, `bookedUnitsForContractorPct` 28-31, `competitorBookedUnits` 34-38, `DAILY_RETURN_BPS` 41-47, `competitorOpeningEconomics` 57-79, `elevatorSlots` 110-150 (owner rotation 135-136, aggregate cap 121-124), `createCompetitorArenaState` 153-169, `createCompetitorSystem` 172-178, `publicCompetitorRows` 181-185, `competitorArenaSummary` 193-256, `advanceCompetitorArenaState` 259-327.
- `src/farmbench/runner/competitors.ts:165-310`: `clearSharedMarket`, `shareArenaCapacity`, `relativeNavRanking`.
- `src/farmbench/engine/facade.ts:197-205, 315-318` and `src/farmbench/runner/dispatcher.ts:418-422`: arena created at run open and tick system installed.
- `src/farmbench/engine/scoring.ts:987-1003, 1054-1079`: `npcCapacityNavAdjustmentCents` applied to opening and terminal NAV.
- `src/farmbench/tools/registry/advanced-systems.ts:2415-2520`: `get_competitors`.
- `src/farmbench/tools/registry/logistics.ts:109-144, 289-327, 479, 570, 1290-1343`: receiving capacity, `competitorQueueBuForDay`, `withFarmSlotReservation`, booking gate.
- `src/farmbench/tools/registry/foundation.ts:965-984, 1186-1205`; `observe-views.ts:1418-1452`; `observe-alerts.ts:2872-2886`.
- `src/farmbench/engine/state/advanced-systems-state.ts:170-186` and `invariants-advanced-systems.ts:612-649`.
- `lat.md/events-markets.md:33-39`, `lat.md/runner-internals.md:55-61`, `lat.md/enterprise-economics.md:19-25` (apiary quality), `lat.md/marketing-channels.md:71-77`: the apiary/pollination economy is real, but NPC willow participates only through the shared acreage-based market clearing (`clearSharedMarket` uses `npcAcres * 0.12` bu/day, 7.2 bu for willow) and the contractor/labour pool - there is no NPC pollination contention.

Queries used: `grep npcCapacityNavAdjustmentCents|competitorQueueBuForDay|competitorArenaSummary|shareArenaCapacity|clearSharedMarket|relativeNavRanking|createCompetitorSystem|createCompetitorArenaState`; `grep withFarmSlotReservation|elevatorSlots`; `grep elevatorSlotReport|get_elevator_slots|get_shared_market`; `grep bookedUnits|ownerId|elevatorSlots|5000|saturat` over the report folders; `grep receivingCapacityBu|ELEVATOR_DAILY_CAPACITY|capacityUnits|daily_capacity`.

Evidence classes: every material claim above is **source-verified** (file:line). Nothing was runtime-probed: no dispatcher probe was authorised, so the fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days) was not exercised.

Dispositions: 7 confirmed / 2 corrected / 0 invalidated / 2 new (NEW-01 Medium, NEW-02 Low). See [README.md](README.md#new-findings-enhancement-pass).
