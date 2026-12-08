# Verification

## Run identity

seed 42, `standard`, "standard diversified farm", 365 days (730 for infrastructure persistence), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Verified (source-verified)

- Catalog ids: `skid_loader:412`, `skid_loader_bucket:441`, `skid_loader_blade:470`, `skid_loader_forks:499`.
- `constructAttachmentGate` (`application-constraints.ts:2021`), `loaderOverloadWearUpliftPct` (`:2063`), `loaderTipHazardPct` (`:2081`), `loaderOperatorSafetyGate` (`labor.ts:650`).
- `repair_structure` construct-order precondition and bounded gain (`tools/registry/machinery-repair.ts:39`, `:430`, `:478`).
- `infrastructureToolEntries` (`tools/registry/infrastructure.ts:113`).

## Not verified

- No run; no probe. Fire/spill settlement, worker injury, 730-day persistence, replay idempotency.

## Queries

- `constructAttachmentGate|loaderOverloadWearUpliftPct|loaderTipHazardPct|ratedLoadT|suitableConstructTasks` over `src/farmbench`.
- Catalog id grep over `catalog/data/equipment.json`.

## Evidence summary

source-verified: catalog ids, loader constraint/safety helpers, infrastructure tools. runtime-probed: none. historical: none.

## Enhancement pass

Re-verified from current source (no bash, no runtime; read/grep/glob only):

- Catalog ids `skid_loader`/`_bucket`/`_blade`/`_forks` still at `catalog/data/equipment.json:412/441/470/499`; `ratedLoadT`/`suitableConstructTasks` rows at `:431-432`, `:460-461`, `:489-490`, `:518-519`.
- `constructAttachmentGate` `application-constraints.ts:2021`, `loaderOverloadWearUpliftPct` `:2063`, `loaderTipHazardPct` `:2081`, `loaderHazardFires` `:2100`; `loaderOperatorSafetyGate` `labor.ts:650`, consumed at `machine-capability.ts:480`.
- `infrastructureToolEntries` `tools/registry/infrastructure.ts:113`; register/inspect/repair entries `:117`, `:207`, `:247`; asset inspect/repair calls `:227`, `:341`; `get_drainage_status` entry `:878`; `repair_tile` entry `:966`.
- `tools/registry/machinery-repair.ts`: `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT = 25` at `:40` (report cited `:39`; one-line drift), `repair_structure` precondition at `:460-499` (report gate-02/gate-09 cited `:430`, which is now inside `repair_machine` data), full-condition repair basis at `:526`.
- `engine/infrastructure-assets.ts`: `infrastructureBlocksField` `:1216`, `applyStructureWeatherDamage` `:1233`; `engine/storage-logistics.ts:54-68` `StructureState` augmentation; `engine/machinery.ts`: `resaleValueAtCondition` `:488`, `auctionRealisedGrossCents` `:1822`, `recordMachineSpill` `:2210`, `cleanMachineSpill` `:2245`; `engine/scoring.ts:777` `computeNav`.
- `engine/machinery-system.ts`: `workingMachineId` `:201` (module-local), `rollMachineFireIgnition` `:1633`, `settleMachineSpills` `:1956`.

New evidence: `loaderHazardFires` (`application-constraints.ts:2100`) has no caller outside its definition, and `wearUpliftPct`/`tipHazardPct`/`misuseHoursUpliftPct` are only echoed in verdict/tool data (`machine-capability.ts:464-472`, `:500-511`; `machinery-configure.ts:705-711`), which is NEW-01.

Could not re-verify: fire/spill settlement end-to-end, seeded injury outcomes, 730-day persistence, replay idempotency - all require a run or probe (runtime not re-probed; no dispatcher probe authorized).

Evidence-class summary for this pass: source-verified 1 finding (F1 symbols) + 1 new finding (NEW-01); runtime-probed none; committed-artifact none; historical none. Stale line references recorded (not re-graded): `machinery-repair.ts:39 -> 40`, `machinery-repair.ts:430 -> 460-499`.
