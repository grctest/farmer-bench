# Stages 7-9: repair/parts, lay-up/cold start, storage interaction

Entity `skid_loader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 7 - Repair and parts

`repair_machine` is provider-visible with dealer, express and yard paths
(`src/farmbench/tools/registry/machinery-repair.ts:43-405`). `repairDowntimeDays` is
2 days for <= 20 gain else 4, plus parts delay (0 stocked / 5 peak / 2 otherwise),
minus 1 express and 1 yard, floored at 1 (`src/farmbench/engine/machinery.ts:994-1022`).
`repairQuoteCents` applies the 1.5x express multiplier (`:1025-1037`); yard costs half
the dealer quote plus a stocked spare-parts lot and 4 crew-hours behind a skill >= 0.5
gate (`machinery-repair.ts:136-142`, `:205-243`, `:276-301`). `repairNetNavCents`
reports the NAV delta (`machinery.ts:1082-1090`).

| Claim | Evidence | Class |
|---|---|---|
| Downtime/parts/express/yard arithmetic | machinery.ts:994-1022 | source-verified |
| Express 1.5x | machinery.ts:977,1025-1037 | source-verified |
| Yard half cash + parts lot + 4 h + skill gate | machinery-repair.ts:136-142,205-243,276-301 | source-verified |
| Pending repair cannot be re-claimed | machinery-repair.ts:86-98 | source-verified |

Stage result: **fully functional**.

## Stage 8 - Winter lay-up and cold start

`lay_up_machine` is provider-visible, posts one 8,500c storage line and stamps
`laidUp`/`layUpYearIndex`/`layUpThroughYearIndex`, with explicit
`NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL` codes
(`src/farmbench/tools/registry/machinery-logistics.ts:1390-1559`;
`MACHINE_LAY_UP_COST_CENTS` at `src/farmbench/engine/machinery-system.ts:2318`).
The Night pass also lays machines up automatically when freezing (`machinery-system.ts:2404-2527`).
Cold-start risk is 0.25 for summer diesel below freezing (`machinery.ts:1491-1500`),
and overnight cold exposure is `min(8, severity x (4 + risk x 16))` (`:1525-1542`)
applied by `applyMachineColdExposure` (`machinery-system.ts:2534-2611`).

| Claim | Evidence | Class |
|---|---|---|
| Lay-up posts 8,500c once and stamps protection | machinery-logistics.ts:1513-1551 | source-verified |
| Non-destructive refusal codes | machinery-logistics.ts:1419-1499 | source-verified |
| Cold-start risk 0.25 | machinery.ts:1491-1500 | source-verified |
| 8% per-night cap | machinery.ts:1537-1541 | source-verified |
| Laid-up machine spared cold soak | machinery-system.ts:2563 | source-verified |

**Gaps.**
- **SL-03:** the prompt/design claims "6 exposures a year"; source attenuates loss by
  `1/(1 + count x 0.25)` with no cap on the count (`machinery-system.ts:2574-2582`).
- **SL-04:** `applyMachineLayUp` sets `automatic = true` unconditionally
  (`machinery-system.ts:2405`), so the tool's `layUpRequested` seam is not the authority:
  at first freeze the Night pass lays up (and charges) every idle machine with shed room.
Stage result: **mostly functional**, with SL-03/SL-04 recorded.

## Stage 9 - Interaction with storage and the enterprise it serves

The loader's output is fixed-asset resilience. `repair_structure` requires a completed
`construct_structure` order bound to the same machine that stamped the structure
(`src/farmbench/tools/registry/machinery-repair.ts:430-469`), restoring condition and
resale from the stable basis (`:494-519`). Completed construct orders call
`applyStructureConstruction` (`src/farmbench/engine/crop-operations.ts:1542-1550`;
`src/farmbench/engine/infrastructure-assets.ts:1439-1504`), gaining the published
10% per job (`infrastructure-assets.ts:110`). A failed bin/silo adds 0.25 spoilage,
capped at 2x (`infrastructure-assets.ts:1156-1200`). `storageCapacityAvailable`
bounds produce entering a structure (`src/farmbench/engine/storage-logistics.ts`) and
`hire_contractor` is the fallback (`src/farmbench/tools/registry/machinery.ts:1951`).

| Claim | Evidence | Class |
|---|---|---|
| Construct order restores structure condition/resale | infrastructure-assets.ts:1439-1504 | source-verified |
| Repair structure needs the loader's completed job | machinery-repair.ts:430-469 | source-verified |
| Failed bin/silo spoilage step 0.25, cap 2x | infrastructure-assets.ts:1156-1200 | source-verified |
| Storage capacity + contractor fallback exposed | storage-logistics.ts; registry/machinery.ts:1951 | source-verified |

Stage result: **fully functional** for the loader-to-structure loop.
