# Stages 1-4: identity/acquisition, capability, conditions, settings

Evidence classes: **source-verified** (read in current source), **committed-artifact**,
**runtime-probed** (none here), **historical**.

## Evidence matrix

| Stage | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | `buy`/`build_structure` (structures domain) | `storageToolEntries` order 25-26 in storage domain; build via `structures.ts` | `structures.ts` invoke | appends structure + linked asset | none | `StructureState` persisted in `state.structures` | structure readout | `structures` debit / `cash` credit | `infrastructure-assets.ts#buildGrainBinStructure` (811) | source-verified |
| 1 Opening bin | none (opening scenario) | always present | n/a | seed data | n/a | `grain_bin_hopper` 1000 bu, cond 70, 800000c | n/a | NAV via scoring | `scenario.ts#STRUCTURES` (136-143) | source-verified |
| 1 Silo | none | n/a | n/a | seed data | n/a | infra asset `silo` only; **no silo structure** | n/a | n/a | `scenario.ts` (195-201) | source-verified |
| 2 Capability | `store_grain` / `manage_storage move` | storage domain | `storage.ts` invoke | assigns lot to structure | Night reads structure | `storageStructureId`; capacity via `storageCapacityAvailable` (753) | `STRUCTURE_FAILED` refusal (1894) | none | `storage.ts` (1875-1939) | source-verified |
| 2 Entry safety | `manage_storage enter_bin` | storage domain | `storage.ts#enterBin` (712) | `performBinEntry` | none | `binEntrySafety` observer id | `binEntryAllowed` reasons | none | `drying.ts#binEntryAllowed` (1437); `bin-entry.ts` (207) | source-verified |
| 3 Conditions | Night shrink | every ruleset | market Night pass | quantity/value/grade shrink | `market-system.ts` (436-621) | lot quantity, grade | `SILO_HEATING` notice (591) | `postMarketRealizedLoss` (630) | `drying.ts#grainNightShrinkLoss` (388) | source-verified |
| 4 Settings | `manage_storage prep_bin` / `bait` / `bin_prep_status` | storage domain | `storage.ts#prepBin` (514) | stamps `lastBinPrepYearIndex/Day`, `binBaited` | Night reads | stamp + 180-day window | `bin_prep_status` | 2500c + 2 owner hours | `storage-logistics.ts#binPrepSpoilageMultiplier` (666) | source-verified |

## Trace notes

**Stage 1 - identity and acquisition (partial).** The hopper exists as a `StructureState`
with capacity 1000 bu, condition 70 and resale 800000c (`scenario.ts:136-143`,
source-verified). A grain bin can be built through `structures.ts` ->
`buildGrainBinStructure`, which posts one capital entry and adds a linked `grain_bin`
asset (`infrastructure-assets.ts:811-873`). However the **opening** `grain_bin_hopper`
carries no `infrastructureAssetId`, and `OPENING_INFRASTRUCTURE` adds separate `grain_bin`
and `silo` assets (`scenario.ts:195-201`). Because `failedStorageSpoilageFactor` resolves
`structure.infrastructureAssetId ?? structure.id` (`infrastructure-assets.ts:1185`), a
failure of the `grain_bin` asset is invisible to lots stored in `grain_bin_hopper`. There is
also no `silo` structure, so the `silo` asset provides no bushel capacity.

**Stage 2 - capability (partial).** `store_grain` refuses a lot into a structure whose
scoped `failedStorageSpoilageFactor` is > 1 with code `STRUCTURE_FAILED`
(`storage.ts:1894-1905`, source-verified) and enforces capacity via
`storageCapacityAvailable` (`storage-logistics.ts:753-759`). Bin entry is gated:
`enterBin` -> `performBinEntry`, which calls `binEntryAllowed`
(`bin-entry.ts:207`; `drying.ts:1437-1451` requires O2 >= 19.5%, no crusting, harness and
standby observer). This is a live safety gate.

**Stage 3 - best/worst conditions (partial).** The Night pass prices stored grain with
`binPrepSpoilageMultiplier * failedStorageSpoilageFactor`, the moisture-spread mixing
share, and `grainNightShrinkLoss` (`market-system.ts:518-567`, source-verified). Wet
holding advances via `advanceWetHoldingClocks` (`market-system.ts:415`). Silo heating is
priced as a real bushel loss via `siloHeatingLossBu` (`market-system.ts:571-596`). The
heating predicate always uses `PROVISIONAL_WARM_GRAIN_TEMP_C = 25`
(`market-system.ts:458,553-557`) even though `withAerationMetadata` persists
`grainTemperatureC` (`storage-logistics.ts:91-112`) - the probe is ignored.

**Stage 4 - settings (functional).** `BIN_PREP_FRESH_DAYS = 180`, multipliers
0.6/0.45/1.0, cost 2500c and 2 owner hours are real constants
(`storage-logistics.ts:333-343`) and are consumed at Night (`market-system.ts:518-525`).
An empty-ish bin (<= 2% of capacity) is treated as unprepped
(`storage-logistics.ts:679-689`).
