# Verification - grain truck + trailer (25 short tons)

## Method

Source-only audit. I read the design docs, then re-derived each claim from the catalog row, registry entries, handlers, engine mutations, the machinery Night pass, observations, ledger/NAV and invariants, checking that every named symbol exists and has a production caller.

## Sources read

- `lat.md/machinery-labor.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`.
- `src/farmbench/catalog/data/equipment.json`.
- `src/farmbench/engine/machinery.ts`, `machinery-system.ts`, `equipment-acquisition.ts`, `calibration.ts`, `crop-haul.ts`, `elevator.ts`, `storage-logistics.ts`, `drying.ts`, `scoring.ts`, `scenario.ts`, `calibrated-livestock.ts`, `task-assignments.ts`.
- `src/farmbench/tools/registry/machinery.ts`, `machinery-logistics.ts`, `machinery-auction.ts`, `logistics.ts`, `storage.ts`, `registry-work-order-activation.ts`.

## Evidence classes used

- **source-verified**: most claims.
- **committed-artifact**: catalog numbers.
- **runtime-probed**: none.
- **historical**: prior-audit items only.

## Claims not verified

- Economic viability of a hauling year.
- End-to-end dispatcher success.
- Harness-crash safety of every rejection.

## Runtime probes not performed

No `bun test`, check chain, model provider or dispatcher probe. Runtime behaviour is **not re-probed**. No seed was drawn.

## Prior-audit items checked

- truck-tank: resolved.
- config-obs: resolved.
- odom-drift: resolved.
- dist-fuel: still open (T25-F01).
- payload-weight: still open (T25-F02).
