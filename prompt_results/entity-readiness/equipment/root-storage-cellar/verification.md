# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | yes (all claims) | current tree read on 2026-12-29 |
| committed-artifact | no | no committed probe output was consulted for current status |
| runtime-probed | no | no fixed-seed dispatcher probe was executed (not authorized) |
| historical | prompt notes only | treated as leads, re-derived from source |

## What was executed (read-only introspection, not a dispatcher probe)

- `bun -e` import of `exportToolSchemas()` to confirm the provider-visible argument surface of `store_root_crop`, `configure_root_store`, `build_root_storage`, `hold_produce`.
- `availableToolsForState(buildStartingState(loadCatalogBundle()), phase)` for `morning`, `afternoon`, `evening`, `night`: confirmed `build_root_storage`, `store_root_crop`, `configure_root_store`, `manage_storage`, `sell_structure`, `repair_structure` are provider-visible and M/A/E (night no); `get_storage_status` all phases; `protect_clamp` is a `manage_storage` action, not a standalone tool.
- No dispatcher `invokeTool`, `runTick`, or fixed-seed run was executed. No `bun test` run.

## Source symbol anchors (current tree)

| Anchor | Present | Export | Note |
|---|---|---|---|
| `operations.ts#operationsToolEntries` | yes | export | contains `build_root_storage` at :621 |
| `storage.ts#storageToolEntries` | yes | export | contains `store_root_crop` :3056, `configure_root_store` :3487 |
| `storage-logistics.ts#storageCapacityAvailable` | yes | export | not on root path; root uses `rootOccupancyCwt` |
| `storage-logistics.ts#advanceWetHoldingClocks` | yes | export | grain wet clock; not root |
| `storage-logistics.ts#rootQuantityCwt` | yes | export | :294 |
| `storage-logistics.ts#rootOccupancyCwt` | yes | export | :410, live callers in storage/observe |
| `storage-logistics.ts#storageOverflowBu` | yes | export | :1144 |
| `storage-logistics.ts#rootStructureConditionFactor` | yes | export | :368, live in `advanceStoredCropQuality` |
| `crop-quality.ts#advanceStoredCropQuality` | yes | export | :1319, Night caller `agronomy.ts:2401` |
| `crop-quality.ts#grainGradeAfterStorageDays` | yes | export | non-root grade path |
| `crop-quality.ts#rootCellarConditionMultiplier` | yes | export | :1245 |
| `crop-quality.ts#rootHoldingDays` | yes | export | :383 |
| `crop-quality.ts#applyRootFrostExposure` | yes | export | :505, Night caller `agronomy.ts:2409` |
| `crop-quality.ts#potatoCureOutcome` | yes | export | :161, metadata only |
| `infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | export | :1387, does not match root structures |
| `infrastructure-assets.ts#applyStructureWeatherDamage` | yes | export | :1495 |
| `infrastructure-assets.ts#protectAssetsFromFlood` | yes | export | :1865 |
| `drying.ts#safeStorageMoisture` | yes | export | grain-only |
| `drying.ts#aerationEquilibriumMoisturePct` | yes | export | grain-only; not root |
| `machinery-repair.ts#repairStructureToolEntries` | yes | export | :742, single `repair_structure` entry |
| `machinery.ts#resaleValueAtCondition` | yes | export | :493 |
| `machinery.ts#auctionRealisedGrossCents` | yes | export | :2058; machine-auction path only |
| `scenario.ts#STRUCTURES` | yes | internal | not a type authority; `StructureState` is |
| `state/storage-state.ts#StructureState` | yes | export | |
| `observe.ts#buildObservation` | yes | export | root lot quality + alerts |
| `tick.ts#runTick` | yes | export | |
| `ledger.ts#postLedgerEntry` | yes | export | |
| `scoring.ts#scoreFarmRun` | yes | export | |
| `state/invariants.ts#assertStateInvariants` | yes | export | runs post-invoke `dispatcher.ts:1660` |

## Prompt-cited paths that differ from reality

- Prompt cites `src/farmbench/engine/storage-logistics.ts#failedStorageSpoilageFactor`; the symbol lives in `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor`.
- Prompt cites `src/farmbench/engine/storage-logistics.ts#storageOverflowBu` — present there (`:1144`); not in `registry/storage.ts`.
- The 13–16 °C cure band does not appear anywhere in the current catalog root profile; the shipped potato note says "Cure wounds at 10-15 C and 95% RH for 10-14 days" (`catalog/data/grain-handling.json`).

## lat.md references resolved (2026-12-29)

`lat.md/crop-operations.md#Hauling and storage`, `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/land-water.md#Farm utilities`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — all present/resolved.

## Prompt "resolved" notes re-checked

| Prompt-note claim | Current source |
|---|---|
| COMMON-06 `recommendationId` in `fallbackArgKeysFor` | confirmed present in `handlers`/fallbacks (not re-audited) |
| COMMON-08 `lay_up_machine` explicit codes | present (`machinery-logistics.ts`) |
| invariants on post-invoke state | confirmed `runner/dispatcher.ts:1660` |
| `applyMachineOdometer` unconditional | confirmed by call site count (not re-audited) |
| rootQuantityCwt/rootOccupancyCwt/storageOverflowBu live callers | confirmed (`storage.ts` / `observe-views-slices.ts`) |
| RC-05 caller-reported cellar temperature/humidity | confirmed still open (High) |
| RC-03 cure timers are lot-day arithmetic | confirmed still open (High here: no cure phase at all) |
| RC-04 failed-structure spoilage skips root stores | root path uses `rootStructureConditionFactor`; `failedStorageSpoilageFactor` never matches root stores, and the failed-intake/observation gate is still missing (High) |

## Summary

- Anchors checked: 26; all files/symbols present; 1 internal (`STRUCTURES`).
- Unexported/zero-caller surprises: none material for the root path.
- Runtime behaviour: **runtime-probed** for the implementation fixes below (targeted bun tests), not for an end-to-end fixed-seed run.

## Implementation verification (2027-01-02)

All 12 findings were re-verified against the current tree and fixed where open.

| Finding | Evidence | Result |
|---|---|---|
| RC-01 | `deriveRootCellarClimate` / `derivedRootCellarClimateForLot` exported; Night path and observation read the derived climate | pass |
| RC-02 | `potatoCureBand()` + curing branch of `rootCellarConditionMultiplier` | pass |
| RC-03 | `store_root_crop` `STRUCTURE_FAILED`; observation `failed` status + `STORAGE_STRUCTURE_FAILED` alert | pass |
| RC-04 | `rootHoldingWindowStatus` max-bound comparison | pass |
| RC-05 | `store_root_crop` restamps `storedDay` at cellaring | pass |
| RC-06 | `repair_structure` condition-basis path without construct work order | pass |
| RC-07 | `costBasisCents` / `fullResaleValueCents` stamped; fresh sale gain 0 | pass |
| RC-08 | root loading labour charge + owner hours, idempotent | pass |
| RC-09 | `protect_clamp` unstored-lot refusal | pass |
| RC-10 | integer-safe tonne → cwt | pass |
| RC-11 | sub-zero night frost exposure without frost event (existing test) | pass |
| RC-12 | direct-sale quote authority documented | source-only |

Commands run:

- `bun test tests/unit/entity-readiness/equipment-root-storage-cellar-impl.test.ts` — 13 pass, 0 fail.
- `bun test tests/unit/entity-readiness/equipment-root-storage-cellar.test.ts` — 21 pass, 0 fail.
- `bun test tests/unit/runner/root-storage-tools.test.ts` — 2 pass, 0 fail.
- `bun test tests/unit/engine/root-cellar-frost.test.ts` — 5 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-05.test.ts -t protect_clamp` — 1 pass, 0 fail.
- `bun test tests/unit/engine/enh-slice-05b.test.ts` — 15 pass, 3 failures in unrelated pre-existing aeration cases.

Not probed / environment-limited: no full fixed-seed run, full test suite, whole-repo `tsc` or `lat check` (per task speed rules).

