# Lines

## Scope

Are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life bands used by the engine and tools?

## What works

- `PROCESSING_LINES` is the single source of truth (`src/farmbench/engine/value-added-processing.ts:61-200`) and publishes eight profiles: cheese, butter, canning, freezing, curing, bouquet, wreath, dried_flowers. Each carries `capitalCents`, `capacityKgPerDay`, `labourMinutesPerKg`, `energyCentsPerKg`, `yieldRatio`, `shelfLifeDays`, `grade`, `inputProductId`, `inputAliases` and `salePriceCentsPerKg`.
- All eight profiles are loaded and used:
  - `buildProcessingLine` reads `capitalCents`, `capacityKgPerDay`, `label` (`value-added-processing.ts:785-900`).
  - `processValueAddedBatch` reads `yieldRatio`, `labourMinutesPerKg`, `energyCentsPerKg`, `shelfLifeDays`, `inputProductId`/`inputAliases` (`:945-1275`).
  - `effectiveShelfLifeDays` applies the storage-temperature multiplier (`finishedShelfLifeMultiplier` 0.75–1.5) to `batch.shelfLifeDays` (`:614-637`).
  - Invariants read `PROCESSING_LINES[line.kind].capacityKgPerDay` and `MAX_PROCESSING_LINES` (`src/farmbench/engine/state/invariants-extra.ts:1034,1112`).
  - `get_value_added_status` and `valueAddedObservation` publish the full profile table (`src/farmbench/tools/registry/value-added-processing.ts:253`, `src/farmbench/engine/observe-alerts.ts:2779-2795`).
- Probe `PROBE line-economics` confirms the register prices: cheese 8,500; butter 9,500; canning 1,200; freezing 1,500; curing 3,000; bouquet 4,200; wreath 3,600; dried_flowers 5,800 c/kg, matching what `finishedGoodPriceCentsPerKg` returns for each `processed_<kind>` product.
- On seed 1, `build_processing_line { kind: "cheese" }` succeeded with cash −9,000,000 c and one new structure; `process_value_added_batch` then applied yield 0.11 (100 kg → 11 kg), labour 18 min/kg × 25 c/min and energy 420 c/kg, total 87,000 c (`PROBE build-line`, `PROBE process-batch`).
- Storage-condition shelf-life scaling is real: `effectiveShelfLifeDays` is consumed by `finishedGoodSaleGate`, `advanceProcessingNight` and the status/shelf-life readouts (`value-added-processing.ts:633-637, 667-700, 1299-1410`).

## What is broken or missing

- **Butter is structurally unprofitable at the published numbers.** `PROCESSING_LINES.butter` has `salePriceCentsPerKg: 9500`, `yieldRatio: 0.045`, `labourMinutesPerKg: 9`, `energyCentsPerKg: 260`, and labour is 25 c/min. Revenue per input kg = `0.045 × 9500 = 427.5 c`; variable cost = `9 × 25 + 260 = 485 c`, a **−57.5 c per input kg loss before the raw milk**. Probe `PROBE line-economics` prints `marginBeforeRawInput: -57.5` for butter. Because the line's own price/cost pair is negative, no agent can make butter profitable at any raw-milk price; it is an economic dead end and contradicts the table's own comment ("calibrated to recover the raw input plus labour/energy ... leaving a modest margin").
- **Cheese margin is very thin.** Cheese yields `0.11 × 8500 = 935 c` per input kg against `18 × 25 + 420 = 870 c` variable cost, leaving 65 c for raw milk. At the catalog milk price of 19 c/lb (41.9 c/kg) that is ≈23 c/kg net before capital recovery; the 9,000,000 c line cannot repay itself in a 365-day season. This is a calibration/realism concern rather than a broken mechanic.
- **No `shelfLifeDays` band is published.** `PROCESSING_LINES` carries one `shelfLifeDays` per line; the only variation is the storage-temperature multiplier (`0.75/1.0/1.2/1.5`) in `finishedShelfLifeMultiplier`. The prompt's "shelf-life bands" are not a table band; they are a derived multiplier. The status readout shows `effectiveShelfLifeDays` (probe: 60 for cheese), so the agent can see the effective value.
- **Capital affordability is a hard prerequisite on seed 1.** Opening cash is 10,000,000 c; the cheese line costs 9,000,000 c (90% of cash) and the opening farm has only a layer flock (no dairy herd or parlor). The agent must buy livestock/parlor or choose a produce/meat line before it can supply raw input.

## Evidence

- Source: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (line 61), `#buildProcessingLine` (line 785), `#processValueAddedBatch` (line 945), `#effectiveShelfLifeDays` (line 633), `#finishedShelfLifeMultiplier` (line 614).
- Probe (`--seed 1`): `PROBE line-economics`, `PROBE build-line`, `PROBE process-batch` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partial** — the table is loaded and live, but the butter profile has a negative margin and cheese has thin raw-input headroom; a calibration test is missing.

