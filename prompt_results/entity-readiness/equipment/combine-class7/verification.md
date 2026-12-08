# Verification - combine (used class 7)

## Method

Source-only audit of the current tree. I read the design docs and then re-derived every claim from source: catalog row, registry entries, handlers, engine mutations, the machinery Night pass, observations, ledger/NAV and invariants. Every symbol the prompt names was checked for existence and for a production caller.

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/catalog.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md` (design intent).
- `src/farmbench/catalog/data/equipment.json` (machines and starting fleet).
- `src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/grain-handling.ts`.
- `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/calibration.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/engine/harvest.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/scenario.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/engine/scheduler/machine-capability.ts`.

## Evidence classes used

- **source-verified**: the majority of claims.
- **committed-artifact**: catalog numbers (prices, tank sizes, burn rates).
- **runtime-probed**: none.
- **historical**: only used to re-check prior-audit items.

## Claims not verified

- Economic viability (profitability of a harvest year).
- That the dispatcher path succeeds end to end (only the wiring was traced).
- That a rejected harvest cannot crash the harness (source-derived, not executed).

## Runtime probes not performed

No `bun test`, full check chain, live model provider or dispatcher probe was run. Runtime behaviour is **not re-probed**. No seed was drawn because no run was executed.

## Prior-audit items checked

- Rotor-loss notice-only: resolved.
- F-EQ-02 odometer: resolved.
- COMMON-08 lay-up no-op: resolved.
- Grain-tank observability: not previously listed; recorded here as C7-F02.
- Grain-tank reconciliation: not previously listed; recorded here as C7-F01.

## Enhancement pass

Re-verified from current source (all **source-verified** unless noted):

- Catalog row `combine_class7` (`src/farmbench/catalog/data/equipment.json:196-221`): T1 combine, 350 bu tank, 32 L/h, 500 L, 14-day lead, 9,500,000 / 4,987,500 / 213,750 c - **committed-artifact**. Starting fleet (`:1021-1025`): condition 60, 4,100 h, 5,500,000 c resale.
- Used unit mints at condition 58 / 2,000 h (`src/farmbench/tools/registry/machinery.ts:1154-1156`, `src/farmbench/engine/machinery.ts:639`).
- `grainTankBu` writers: harvest increment `src/farmbench/engine/crop-completion-harvest.ts:1577-1592`, `unload_grain` decrement `src/farmbench/tools/registry/machinery-logistics.ts:716-725`, mint zero `src/farmbench/tools/registry/machinery.ts:1208-1211,1855-1858`. No sale/haul writer exists.
- Tank gate: `src/farmbench/engine/scheduler/machine-capability.ts:318-328`.
- `get_machinery_status` map: `src/farmbench/tools/registry/machinery.ts:685-811`; no grain-tank fields.
- `COLD_WEAR_MULTIPLIER = 4` (`src/farmbench/engine/machinery.ts:181`) used at `src/farmbench/engine/machinery-system.ts:450`, `src/farmbench/tools/registry/inputs.ts:1005`, `src/farmbench/tools/livestock/registry-livestock.ts:1804`.
- Cold exposure: `src/farmbench/engine/machinery-system.ts:2574-2592` (no six-exposure cap); 8% ceiling `src/farmbench/engine/machinery.ts:1537-1541`.
- `validateMachine` private at `src/farmbench/catalog/equipment.ts:227`, called at `:203`.
- `unload_grain` partial-request path: `src/farmbench/tools/registry/machinery-logistics.ts:638-654` reads `bushels`; `:702-708` moves whole lots; `:722-725` decrements `min(movedBu, requested)`. `bushels` is admitted by `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:928`). NEW-01.
- Auction economics: 3% + 15,000 c (`src/farmbench/engine/machinery.ts:1689-1691`), 4%/yr with 0.4 floor (`:1702-1705`), ±10% noise (`:1860-1875`), 7,500 c relist (`:1697`), net settlement (`:1973-1992`).

Not re-verifiable in this pass:

- Economic viability and repeatability: no fixed-seed 365-day run was executed; runtime not re-probed.
- Dispatcher end-to-end success and harness-crash safety: source-traced only.

Queries used: grep `grainTankBu|grainTankCapacityBu`, `COLD_WEAR_MULTIPLIER`, `validateMachine`, `coldExposureCount|applyMachineColdExposure`, `storageStructureId === undefined|storageStructureId !== undefined`, `haul_load|haulLoad`, `bushels_bu`, `duplicateEquipmentAcquisition`; reads of the catalog row, starting fleet, machinery tools, `machinery-system.ts`, `crop-completion-harvest.ts`, `market-system.ts` and `logistics.ts`.

Evidence-class summary: ~25 claims source-verified, catalog values committed-artifact, 0 runtime-probed, prior-audit items historical. One new finding (NEW-01, High) and five confirmed findings.
