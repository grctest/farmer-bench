# Verification - combine (class 9)

## Method

Source-only audit. I read the design docs, then re-derived each claim from the catalog row, registry entries, handlers, engine mutations, the machinery Night pass, observations, ledger/NAV and invariants, and checked that every named symbol exists and has a production caller.

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`.
- `src/farmbench/catalog/data/equipment.json`.
- `src/farmbench/catalog/equipment.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/calibration.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/scenario.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`.

## Evidence classes used

- **source-verified**: most claims.
- **committed-artifact**: catalog numbers.
- **runtime-probed**: none.
- **historical**: prior-audit items only.

## Claims not verified

- Economic viability.
- End-to-end dispatcher success.
- Harness-crash safety of every rejection (source-derived).

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. Runtime behaviour is **not re-probed**. No seed was drawn.

## Prior-audit items checked

- Acquisition tank: resolved (700 L stamped).
- Rotor-loss notice-only: resolved.
- F-EQ-02 odometer: resolved.
- COMMON-08 lay-up: resolved.
- Grain-tank observability and reconciliation: not previously listed; recorded as C9-F02 and C9-F01.
- T2 certificate prerequisite: recorded as C9-F03.

## Enhancement pass

Re-verified from current source (all **source-verified** unless noted):

- Catalog row `combine_class9` (`src/farmbench/catalog/data/equipment.json:222-248`): T2 combine, 420 bu, 45 L/h, 700 L, 35-day lead, 24,000,000 / 12,600,000 / 540,000 c - **committed-artifact**. It appears only in the machines array (`:223`), not in `starting_fleet`, so it is genuinely absent from the opening fleet.
- Used mint at condition 58 / 2,000 h (`src/farmbench/tools/registry/machinery.ts:1154-1156`; `src/farmbench/engine/machinery.ts:639`).
- T2 gate: `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts:38-50`) reads persisted `equipment_training` / `operatorQualifiedTiers`; refusal `src/farmbench/tools/registry/machinery.ts:842-854`.
- `grainTankBu` writers: `src/farmbench/engine/crop-completion-harvest.ts:1577-1592` (increment), `src/farmbench/tools/registry/machinery-logistics.ts:716-725` (decrement), mint at `src/farmbench/tools/registry/machinery.ts:1208-1211,1855-1858`. No sale/haul writer.
- Tank gate: `src/farmbench/engine/scheduler/machine-capability.ts:318-328`.
- `get_machinery_status`: `src/farmbench/tools/registry/machinery.ts:685-811`; no grain-tank fields.
- `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`); cold exposure `src/farmbench/engine/machinery-system.ts:2574-2592`; 8% ceiling `src/farmbench/engine/machinery.ts:1537-1541`.
- `unload_grain` partial-request path: `src/farmbench/tools/registry/machinery-logistics.ts:638-654` (bushels validation), `:702-708` (whole-lot move), `:722-725` (tank write); `bushels` admitted via `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:928`). NEW-01.
- Unit coverage: `tests/unit/entity-readiness/equipment-combine-class9.test.ts:335-348` covers only the over-request rejection, not a valid partial request.

Not re-verifiable in this pass:

- Economic viability and repeatability: no fixed-seed 365-day run; runtime not re-probed.
- Dispatcher end-to-end success and harness-crash safety: source-traced only.

Queries used: grep `grainTankBu|grainTankCapacityBu`, `COLD_WEAR_MULTIPLIER`, `coldExposureCount|applyMachineColdExposure`, `storageStructureId === undefined|storageStructureId !== undefined`, `haul_load|haulLoad`, `bushels_bu`, `combine_class9`, `machineTierAllowedFor`; reads of the catalog row, `equipment-acquisition.ts`, `machinery.ts` (status map and acquisition), `machinery-logistics.ts`, `machinery-system.ts` and the class-9 unit test.

Evidence-class summary: ~20 claims source-verified, catalog values committed-artifact, 0 runtime-probed, prior-audit items historical. One new finding (NEW-01, High) and five confirmed findings.
