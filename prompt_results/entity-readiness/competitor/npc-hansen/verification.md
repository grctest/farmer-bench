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
