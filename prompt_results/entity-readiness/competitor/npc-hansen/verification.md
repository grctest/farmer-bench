# Verification - npc-hansen

## Method

Source-first audit of the current tree. Verified in this session:

- Catalog row: 640 acres, NAV 420,000,000c, corn/soybean/winter_wheat, crew 3, 6 machines, contractor 35%, conservative (`src/farmbench/catalog/data/competitors/competitors.json`).
- `src/farmbench/engine/competitor-arena.ts`: `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` (26), `competitorBookedUnits` (34), `DAILY_RETURN_BPS` (41), `competitorJitter` (51), `competitorOpeningEconomics` (57), `createCompetitorArenaState` (153), `createCompetitorSystem` (172), `publicCompetitorRows` (181), `competitorArenaSummary` (193), `advanceCompetitorArenaState` (259).
- Assembly in `facade.ts` (317) and `dispatcher.ts` (421); `get_competitors` at `src/farmbench/tools/registry/advanced-systems.ts:2418` reads the arena summary and market clearing; `competitorQueueBuForDay` at `src/farmbench/tools/registry/logistics.ts:289` is used at 479 and 570.

## Not verified

- Any runtime outcome or economic magnitude (no probe).
- Whether NPC `starting_parcel_ids` overlap the farm's own parcels was not traced.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified from current source (no runtime probe; no `bun test`, harness, model provider or lat CLI was run). Fixed setup if runtime were mentioned: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - runtime not re-probed.

What was re-verified:

- Catalog row exact (`src/farmbench/catalog/data/competitors/competitors.json:5-17`): 640 acres, `starting_nav_cents` 420,000,000, corn/soybean/winter_wheat, crew 3, machines 6, contractor 35%, conservative.
- Every cited `competitor-arena.ts` line number is correct: 26, 34, 41, 51, 57, 153, 172, 181, 193, 259.
- Assembly: `src/farmbench/engine/facade.ts:315-318` and `src/farmbench/runner/dispatcher.ts:418-422` both install `createCompetitorSystem` when the catalog has competitors.
- `get_competitors` is `competitorsTool` (`src/farmbench/tools/registry/advanced-systems.ts:2415-2550`), included in `advancedSystemsToolEntries` (`:2554-2577`); `competitorArenaSummary` is spread at `:2462` and returned at `:2512`.
- `competitorQueueBuForDay` (`src/farmbench/tools/registry/logistics.ts:289-297`) is used at `:479` (haul ranking queue estimate), `:570` (unified receiving queue), `:685` (haul booking gate), `:1311` and `:1321` (schedule_delivery gate and next-day search) - the original verification listed only 479 and 570.
- `starting_parcel_ids` (the original open question): all four catalog competitors list the same `hill_quarter_160` (`competitors.json:10, 23, 36, 49`), which is a real farm parcel (`src/farmbench/catalog/data/parcels.json:30`) also offered in land auctions (`src/farmbench/catalog/data/land-auctions/auctions.json:6`). The field is only validated by the loader against the parcel catalog (`src/farmbench/catalog/loader.ts:719-722`) and is never read by the arena or engine - it is inert metadata, so the overlap has no modelled effect.
- Opening economics: `competitorOpeningEconomics` returns `noise`, `navCents`, `standing`, `cashCents` (`:57-79`); booked units are derived separately by `competitorBookedUnits` (`:34-38`). The stage-2 cell was corrected accordingly.
- Scoring: `npcCapacityNavAdjustmentCents` (`src/farmbench/engine/scoring.ts:987-1003`) returns 0 without an arena and is applied to opening and terminal bases (`:1054-1079`); `relativeNavRanking` (`src/farmbench/runner/competitors.ts:276-310`) is called by `get_competitors` (`advanced-systems.ts:2485-2488`).
- NEW-01: `src/farmbench/engine/competitor-arena.ts:22-31, 117-124`; `src/farmbench/catalog/data/grain-handling/receiving.json:11-14` (spot_elevator 5,000); booking gate `src/farmbench/tools/registry/logistics.ts:684-701`; read paths `:153-168, 486, 893-904, 920-925`; `sell_spot` scheduling `src/farmbench/tools/registry/markets-tool-sell-spot.ts:338-366`.
- NEW-02: slot owner rotation `src/farmbench/engine/competitor-arena.ts:129-148`; summary bases `:212-228, 246-253`.

What could not be verified:

- Any runtime outcome, NPC economic magnitude or queue wait (no probe).
- Whether the full-elevator occupancy is intended balance or an accident: source proves the arithmetic (120% of capacity capped at 100%) but not design intent; recorded as a product decision in the fix.

Search queries used (grep/read only): `competitorQueueBuForDay|competitorBookedUnits|elevatorSlots|farmBookedUnits`, `ELEVATOR_DAILY_CAPACITY_UNITS|bookedUnitsForContractorPct`, `npcCapacityNavAdjustmentCents|relativeNavRanking|shareArenaCapacity|clearSharedMarket`, `starting_parcel_ids|startingParcelIds`, `hill_quarter_160`, `remainingReceivingBu|receivingDestinationCapacities|npcBookedBu|elevatorBookedUnits`, `advancedSystemsToolEntries|competitorsTool`, plus direct reads of `engine/competitor-arena.ts`, `runner/competitors.ts`, `tools/registry/logistics.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/markets-tool-sell-spot.ts`, `engine/scoring.ts`, `engine/facade.ts`, `runner/dispatcher.ts`, `catalog/data/competitors/competitors.json`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`.

Evidence-class summary: all enhancement claims are **source-verified** (file:line above); none is runtime-probed or committed-artifact. Arithmetic (35+20+55+10 = 120% -> 6,000 bu -> capped 5,000) is exact integer arithmetic from the catalog and constants.

Note: this directory has no `findings-and-fixes.md` (the same two files exist in the pre-enhancement backup), and the brief forbids creating files, so dispositions are recorded here and in `README.md`.

Dispositions:

| Finding | Disposition | Evidence |
|---|---|---|
| CP-N1 absolute NAV in tool row | Confirmed (Low) | `competitor-arena.ts:181-185`; `advanced-systems.ts:2451-2452, 2513` |
| NEW-01 elevator saturation vs read paths | New (Medium) | `competitor-arena.ts:117-124`; `logistics.ts:289-297, 486, 684-701`; `receiving.json:11-14` |
| NEW-02 slot owner attribution | New (Low) | `competitor-arena.ts:129-148, 212-228, 246-253` |
