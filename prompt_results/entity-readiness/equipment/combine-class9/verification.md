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
