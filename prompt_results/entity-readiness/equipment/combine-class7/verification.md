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
