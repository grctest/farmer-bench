# Verification - Potato harvester (2-row trailed)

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
- PH2-01 (Medium) remains open: No potato-lift contractor service.
- PH2-02 (Medium) remains open: Full-store preflight covers bushel lots only, not root crops.

## Runtime probes not performed

No `bun test`, full check chain or live model provider was run; no fixed-seed public-dispatcher probe was authorised. Runtime behaviour is marked "not re-probed" throughout.

## Prior-audit items checked

| Item | Status | Current evidence |
|---|---|---|
| COMMON-06 (recommendationId absent from buy_machine schema) | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts` line 946 admits `recommendationId` with the snake_case alias. |
| COMMON-08 (lay-up is a silent Night no-op) | Resolved | `lay_up_machine` returns NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL and posts one 8,500 c line (`registry/machinery-logistics.ts` 1394-1470). |
| Invariants only at effect/tick boundaries | Resolved | `assertStateInvariants` runs on post-invoke state from `src/farmbench/runner/dispatcher.ts`. |
| F-EQ-02 (odometer only in realism ruleset) | Resolved | `applyMachineOdometer` runs unconditionally in `createMachinerySystem` (every phase). |
| COMMON-03 alias / lead-window refusal / [crop] scope gate | Resolved | `latePlantingWindowVerdict`, `liftingWindowRefusal`, CROP_SCOPE_MISMATCH are live in `registry/machinery.ts` and `scheduler/machine-capability.ts`. |
| HARV-01 / HARV-02 | Still open (Medium) | No potato-lift contractor service; full-store preflight is bushel-only. |

## Uncertainty

Line numbers cite the current tree at audit time. Shared-engine findings (cold wear multiplier, six-night cap) apply to the whole fleet and are reported per entity with the same location.

## Enhancement pass

Re-verified against the current tree (read/grep only, no runtime):

- Catalog row: T2 specialist, 150 hp, 1.8 m, 2 ac/h, 6,800,000 / 3,570,000 / 153,000¢, lead 35, `crop_scope: ['potato']`, `working_speed_kph: null`.
- PH2-01: `CONTRACTOR_SERVICES` (`registry/machinery.ts:409-419`) still has no potato/beet lift service - confirmed.
- PH2-02: `BIN_FULL` preflight still requires `expectedLotBushels !== null` and a bushel structure (`crop-completion-harvest.ts:448-509`); root lots stay on the legacy path - confirmed.
- PH2-03: `working_speed_kph` null; `FALLBACK_TRAVEL_SPEED_KMH = 8` (`machinery.ts:782`) - confirmed.
- PH2-04: `COLD_WEAR_MULTIPLIER = 4` - confirmed.
- PH2-05: `applyMachineColdExposure` (`machinery-system.ts:2534-2611`) has an 8% per-night cap and attenuating count, no six-night stop - confirmed.
- New: a bought harvester is stamped `combine` (`registry/machinery.ts:332-347`, `:1223-1233`) but `calibrationKindsForMachine` returns `[]` for kind `specialist` (`machinery-logistics.ts:86-105`), and the unconditional tyre branch (`machinery-system.ts:1401-1411`) then emits an unclearable `TYRES_UNCALIBRATED` (NEW-01).

grep/read queries used: `CONTRACTOR_SERVICES`, `BIN_FULL`, `working_speed_kph|FALLBACK_TRAVEL_SPEED_KMH`, `COLD_WEAR_MULTIPLIER`, `machineColdExposureLossPct|coldStartFailureRisk`, `calibrationKindsForMachine|deliveredCalibrationDays|TYRES_UNCALIBRATED`, plus reads of `crop-completion-harvest.ts:420-509`, `machinery-system.ts:1390-1412,2530-2611`, `machinery-logistics.ts:60-307`, `registry/machinery.ts:300-359,409-432`.

Evidence-class summary: every enhancement-pass disposition is **source-verified**; nothing was runtime-probed (fixed setup for any future probe: seed 42, current ruleset, "standard diversified farm", 365 days).
