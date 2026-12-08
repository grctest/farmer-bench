# Verification - Corn header (8-row)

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
- CH-01 (Medium) remains open: Combine setting windows are a module constant, not persisted configuration.
- CH-02 (Medium) remains open: Header loss input is settings/order-derived, not a persisted stand condition.
- CH-03 (Medium) remains open: Storm damage does not reach stored machine implements.

## Runtime probes not performed

No `bun test`, full check chain or live model provider was run; no fixed-seed public-dispatcher probe was authorised. Runtime behaviour is marked "not re-probed" throughout.

## Prior-audit items checked

| Item | Status | Current evidence |
|---|---|---|
| COMMON-06 (recommendationId absent from buy_machine schema) | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts` line 946 admits `recommendationId` with the snake_case alias. |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved | `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL and posts one 8,500 c line (`registry/machinery-logistics.ts` 1394-1470). |
| Invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| F-EQ-02 (odometer only in realism ruleset) | Resolved | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (every phase). |
| GH-01 / GH-03 | Still open (Medium) | Setting windows are a constant; loss input is not a persisted stand condition. |
| Lodging-unobservable / 8 kph-inferred | Resolved | A pre-commit crop:lodging alert exists and both headers publish working_speed_kph: 8. |

## Enhancement pass

Re-verified from current source (all **source-verified** unless noted):

- Catalog row `corn_header_8row` (`src/farmbench/catalog/data/equipment.json:809-835`): T1, combine mount, 6.1 m, 8 kph, scope corn/corn_early/sorghum/sunflower, 2,200,000 / 1,155,000 / 49,500 c, 7-day lead - **committed-artifact**. Starting fleet condition 60 with 700,000 c resale.
- CH-01: `COMBINE_SETTING_WINDOWS` at `src/farmbench/engine/machinery.ts:1615-1621`, consumed by `combineRotorLossPct` `:1636-1662` and `crackedGrainDockPct` `:1665-1681`.
- CH-02: `applyCombineLoss` `src/farmbench/engine/machinery-system.ts:1449-1548`; `combineLossFromSettings` `src/farmbench/engine/harvest.ts:355-413` (lodging only from `input.lodgingPct`, `:397-404`).
- CH-03: `applyStructureWeatherDamage` `src/farmbench/engine/infrastructure-assets.ts:1233-1289+` - structures and infrastructure assets, no machinery branch.
- CH-04: `repairToolEntries` at `src/farmbench/tools/registry/machinery-repair.ts:44`; `repairStructureToolEntries` at `:588` (the report's 558 was inside the structure handler).
- CH-05: `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`), used at `src/farmbench/engine/machinery-system.ts:450`.
- CH-06: `src/farmbench/engine/machinery-system.ts:2574-2592` (no six-night cap); 8% ceiling `src/farmbench/engine/machinery.ts:1537-1541`.

Not re-verifiable in this pass:

- Economic viability and repeatability: no fixed-seed run; runtime not re-probed.
- Dispatcher end-to-end success and harness-crash safety: source-traced only.

Queries used: grep `COLD_WEAR_MULTIPLIER`, `COMBINE_SETTING_WINDOWS`, `applyCombineLoss`, `repairStructureToolEntries|repairToolEntries`, `coldExposureCount|applyMachineColdExposure`, `cultivator_depth`, `unload_grain`; reads of the catalog row, `machinery.ts`, `machinery-system.ts`, `harvest.ts`, `infrastructure-assets.ts` and `machinery-repair.ts`.

Evidence-class summary: ~18 claims source-verified, catalog values committed-artifact, 0 runtime-probed, prior-audit items historical. Six findings: 5 confirmed, 1 corrected (CH-04 citation), 0 invalidated, 0 new.
