# Verification - npc-hansen

## Method

Source-first audit of the current tree per the prompt contract:

1. Read the relevant non-test `lat.md/` sections (`events-markets.md` supply shocks/competitors, `marketing-channels.md` elevator/freight, `enterprise-economics.md` ancillary income, `runner-internals.md` competitors, `tool-catalog.md`, `tool-domains.md`).
2. Traced `TOOL_REGISTRY` -> `advancedSystemsToolEntries` (`src/farmbench/tools/registry/advanced-systems.ts:2902-2912`) -> `availableToolsForState` (`src/farmbench/tools/registry.ts:955-979`) -> dispatch -> handler -> engine -> tick -> observation -> scoring -> invariants.
3. Read exact source: `src/farmbench/engine/competitor-arena.ts` (whole), `src/farmbench/runner/competitors.ts` (whole), `src/farmbench/validity/competitors.ts`, `src/farmbench/tools/registry/advanced-systems.ts:2750-2912`, `src/farmbench/tools/registry/logistics.ts:100-330,390-600,640-800,1300-1410,1840-1990,2120-2150`, `src/farmbench/engine/contractor-capacity.ts:230-460`, `src/farmbench/tools/registry/machinery/hire-contractor.ts:130-210,370-420,680-700`, `src/farmbench/engine/scoring.ts:1270-1370`, `src/farmbench/engine/elevator.ts:1350-1390`, `src/farmbench/engine/shop.ts:700-725`, `src/farmbench/engine/systems.ts:55-215`, `src/farmbench/engine/facade.ts:190-210,300-320`, `src/farmbench/runner/dispatcher.ts:420-440`, `src/farmbench/catalog/competitors.ts`, `src/farmbench/catalog/loader.ts:720-750`, `src/farmbench/catalog/schemas.ts:1115-1148`, `src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/catalog/data/grain-handling/receiving.json`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:67`) |
| Opening scenario | `standard` (`src/farmbench/runner/difficulty.ts:44`) |
| Horizon | 365 days |
| Runtime probe | **not re-probed** |

## Evidence classes

All material claims are **source-verified**; the saturation and marginal-share statements are source-derived arithmetic. No runtime-probed, committed-artifact or historical claim establishes current status.

## Query log (read/grep only)

`npc-hansen`, `competitorOpeningEconomics`, `createCompetitorArenaState`, `advanceCompetitorArenaState`, `createCompetitorSystem`, `publicCompetitorRows`, `competitorArenaSummary`, `elevatorSlots`, `competitorQueueBuForDay`, `remainingReceivingBu`, `receivingCapacityBu`, `withFarmSlotReservation`, `shareArenaCapacity`, `clearSharedMarket`, `relativeNavRanking`, `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY`, `npcCapacityNavAdjustmentCents`, `contractorAdjustedRemainingPct`, `hire_contractor`, `starting_parcel_ids`.

## Not verified

- Runtime behaviour, actual booking outcomes, and profitability.
- Whether the saturated elevator is intended calibration or an oversight - source cannot say; the arithmetic is unambiguous.

## Counts

Critical 0, High 3, Medium 2, Low 3. Overall **Partially functional**; economics **not established**.
