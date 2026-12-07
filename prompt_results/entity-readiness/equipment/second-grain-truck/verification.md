# Verification - second grain truck

## Method

Source-only audit. I read the design docs, then re-derived each claim from the catalog row, registry entries, handlers, engine mutations, the machinery Night pass, the scheduler capacity/slot math, observations, ledger/NAV and invariants.

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/scoring.md`.
- `src/farmbench/catalog/data/equipment.json`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-haul.ts`, `elevator.ts`, `storage-logistics.ts`, `drying.ts`, `scoring.ts`, `scenario.ts`.
- `src/farmbench/engine/scheduler/capacity.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `logistics.ts`, `storage.ts`.

## Evidence classes used

- **source-verified**: most claims.
- **committed-artifact**: catalog numbers.
- **runtime-probed**: none.
- **historical**: prior-audit items only.

## Claims not verified

- That the second truck is economically worth its capital (parallelisation payoff).
- End-to-end dispatcher success.
- Harness-crash safety of every rejection.

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. Runtime behaviour is **not re-probed**. No seed was drawn, so the parallelisation comparison was not executed.

## Prior-audit items checked

- truck-tank, config-obs, odom-drift: resolved.
- dist-fuel: still open (S2-F02).
- payload-weight: still open (S2-F03).
- Parallelisation: recorded as S2-F01 (economic, unproven).
