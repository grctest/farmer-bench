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

## Enhancement pass

Re-verified against the current tree; runtime still **not re-probed** and no seed was drawn.

- **Re-verified:** T25-F01 (`machinery-system.ts:800-835`, `:837-846`; one-way table at
  `task-assignments.ts:282-296`), T25-F02 (`crop-haul.ts:405-416`, plus
  `registry-work-order-activation.ts:590-594`, `scheduler/index.ts:452`,
  `observe-views.ts:3006`, `elevator.ts:94-102`), T25-F03 (`storage-logistics.ts:745-751` vs
  `elevator.ts:173,561`), T25-F04 (`machinery.ts:181`, `machinery-system.ts:449-451`) and
  T25-F05 (`machinery-system.ts:2574-2593`).
- **Candidate rejected:** `haulLoadGate` returns OK when the equipment catalog is absent
  (`crop-haul.ts:391-393`; `registry-types.ts:46` makes the catalog optional), but
  `lat.md/crop-operations.md` line 33 documents this no-op as intentional legacy behaviour.
- **Not re-verified:** profitability, dispatcher end-to-end success, and harness-crash safety
  of every rejection - these still require a seeded run.
- **Queries used:** grep for `totalDistanceKm|haulDistanceKmForDest`,
  `publishedTestWeightBandForCrop|DEFAULT_BUSHEL_WEIGHT_LB`,
  `elevatorQueueWaitMinutes|elevatorQueueWaitHours|elevatorQueueCost`, `haulLoadGate\(`,
  `truckLoadsForBushels`; reads of `machinery-system.ts` 780-860, `crop-haul.ts` 380-440,
  `elevator.ts` 35-115, `storage-logistics.ts` 725-765, `logistics.ts` 700-760, 1040-1130.
- **Evidence classes:** all enhancement-pass claims source-verified; no committed artifact or
  runtime probe used.
