# Verification - Grain header (20 ft)

## Method

Source-first audit: read the prompt, then the current catalog row and every named engine/tool symbol in the tree; follow each helper to a production caller before treating it as an implemented loop. No source, test, catalog, config or lat.md file was modified.

## Sources read

- `src/farmbench/catalog/data/equipment.json` (the entity row and starting fleet), the relevant `crop` catalog JSON, `src/farmbench/catalog/equipment.ts`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-completion.ts`, `crop-operations.ts`, `crop-quality.ts`, `harvest.ts`, `storage-logistics.ts`, `infrastructure-assets.ts`, `scheduler/machine-capability.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `registry-work-order-harvest.ts`, `registry.ts`, `input-schema-fallbacks.ts`.
- `src/farmbench/engine/state/invariants.ts`, `runner/dispatcher.ts`, `observe.ts`, `tick.ts`, `ledger.ts`, `scoring.ts`.
- lat.md design docs (machinery-labor, scheduler, crops, crop-operations, finance, events-markets, tool-catalog, tool-plumbing, land-water, weather, marketing-channels).

## Evidence classes used

- **source-verified** - read directly from the current tree.
- **committed-artifact** - catalog JSON / doc comment.
- **historical** - prior audit notes quoted as context only.
- **runtime-probed** - none: no runtime probe was performed.

## Claims not verified

- Any claim about dispatcher success, profitability or a full-season outcome: these need a seeded run.
- Economic viability for this entity: not established from one seed or the reference.
- GH-01 (Medium) remains open: Combine setting windows are a module constant, not persisted configuration.
- GH-02 (Medium) remains open: Header loss input is settings/order-derived, not a persisted stand condition.
- GH-03 (Medium) remains open: Storm damage does not reach stored machine implements. **[Invalidated in the enhancement pass - see below.]**

## Runtime probes not performed

No `bun test`, full check chain or live model provider was run; no fixed-seed public-dispatcher probe was authorised. Runtime behaviour is marked "not re-probed" throughout.

## Prior-audit items checked

| Item | Status | Current evidence |
|---|---|---|
| COMMON-06 (recommendationId absent from buy_machine schema) | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts` line 946 admits `recommendationId` with the snake_case alias. |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved | `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL and posts one 8,500 c line (`registry/machinery-logistics.ts` 1394-1470). |
| Invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| F-EQ-02 (odometer only in realism ruleset) | Resolved | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (every phase). |
| GH-01 / GH-02 | Still open (Medium) | Setting windows are a constant; loss input is not a persisted stand condition. (GH-03 was invalidated in the enhancement pass.) |
| Lodging-unobservable / 8 kph-inferred | Resolved | A pre-commit crop:lodging alert exists and both headers publish working_speed_kph: 8. |

## Uncertainty

Line numbers cite the current tree at audit time. Shared-engine findings (cold wear multiplier, six-night cap) apply to the whole fleet and are reported per entity with the same location.

## Enhancement pass

Re-verified against the current tree (no runtime re-probe; no seed was drawn).

- **Re-verified:** GH-01 (`machinery.ts:1615`, consumers `machinery.ts:1643-1659` and
  `registry-work-orders.ts:970`), GH-02 (`machinery-system.ts:1449-1540`,
  `harvest.ts:355-413`), GH-05 (`machinery.ts:181`, `machinery-system.ts:449-451`) and GH-06
  (`machinery-system.ts:2574-2593`, `machinery.ts:1525`).
- **Corrected:** GH-04's `repairStructureToolEntries` citation moved from 558 to 588
  (`machinery-repair.ts`, filtered structure-only slice; `repairToolEntries` at 44).
- **Invalidated:** GH-03. `applyMachineStormDamage` (`infrastructure-assets.ts:1373-1428`) is
  called from `events.ts:1190-1195` after `applyStructureWeatherDamage`; it reduces condition
  and resale on unlaid-up machines, notices `MACHINE_STORM_DAMAGE` with `repair_machine`, and
  skips laid-up units (`:1393`). The original report looked only at the structure helper.
- **Not re-verified:** dispatcher success, profitability, or any full-season outcome.
- **Queries used:** grep for `applyStructureWeatherDamage`, `applyCombineLoss|
  applyMachineColdExposure|machineColdExposureLossPct`, `COMBINE_SETTING_WINDOWS|
  COLD_WEAR_MULTIPLIER`; reads of `infrastructure-assets.ts` 1200-1450,
  `events.ts` 1160-1219, `machinery-system.ts` 420-490, 1430-1540, 2520-2611,
  `harvest.ts` 330-420, 440-500, 810-950, `machinery-repair.ts` 30-90, 520-590.
- **Evidence classes:** all enhancement-pass claims source-verified; no committed artifact or
  runtime probe used.
