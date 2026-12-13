# Verification - npc-orchard

## Method

Source-first audit of the current tree per the prompt contract:

1. Read the relevant non-test `lat.md/` sections (`events-markets.md`, `marketing-channels.md`, `enterprise-economics.md`, `runner-internals.md`, `tool-catalog.md`, `tool-domains.md`).
2. Traced `TOOL_REGISTRY` -> `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:2902-2912`) -> `availableToolsForState` (`src/farmbench/tools/registry.ts:955-979`) -> dispatch -> handler -> engine -> tick -> observation -> scoring -> invariants.
3. Read exact source: `src/farmbench/engine/competitor-arena.ts`, `src/farmbench/runner/competitors.ts`, `src/farmbench/validity/competitors.ts`, `advanced-systems.ts:2750-2912`, `src/farmbench/tools/registry/logistics.ts:100-330,390-600,640-800,1300-1410,1840-1990`, `src/farmbench/engine/contractor-capacity.ts:230-460`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:130-210,370-420`, `src/farmbench/engine/scoring.ts:1270-1370`, `src/farmbench/engine/systems.ts:55-215`, `src/farmbench/engine/facade.ts:190-210,300-320`, `src/farmbench/runner/dispatcher.ts:420-440`, `src/farmbench/catalog/loader.ts:720-750`, `src/farmbench/catalog/schemas.ts:1115-1148`, `src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/catalog/data/grain-handling/receiving.json`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` |
| Horizon | 365 days |
| Runtime probe | **not re-probed** |

## Evidence classes

All material claims are **source-verified**; occupancy and marginal-share statements are source-derived arithmetic.

## Query log (read/grep only)

`npc-orchard`, `competitorOpeningEconomics`, `createCompetitorArenaState`, `advanceCompetitorArenaState`, `elevatorSlots`, `competitorQueueBuForDay`, `receivingCapacityBu`, `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`, `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`, `npcCapacityNavAdjustmentCents`, `contractorAdjustedRemainingPct`, `hire_contractor`, `starting_parcel_ids`.

## Not verified

- Runtime behaviour, booking outcomes, profitability.
- Whether the saturated elevator is intended calibration.

## Counts

Critical 0, High 3, Medium 2, Low 3. Overall **Partially functional**; economics **not established**.
