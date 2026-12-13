# Stage 2 - Threshold

Stage question: does `siloHeatingRisk` apply the shared grain threshold and the lower oilseed threshold from state?

## What works

- Two published gates: grain at moisture > 20%, temperature > 20 C and hours > 24; oilseed at > 15%, > 15 C and > 12 h (`src/farmbench/engine/storage-logistics.ts:1029-1048`). The oilseed row is marked provisional (estimate/low).
- `siloHeatingRisk` selects the gate from the `oilseed` boolean and validates its inputs (finite moisture 0..100, finite temperature, non-negative hours) (`1050-1078`).
- `siloHeatingRiskLots` resolves `oilseed` from `storageQuality.handlingClass === 'oilseed'` (`1080-1109`), the same field the sale and Night paths persist at bin entry.
- The storage readout `grainStorageRiskReadout` resolves the same oilseed flag from the lot record and passes it to `siloHeatingRisk` (`src/farmbench/engine/drying.ts:1776`, `1800`).
- All three inputs are state-derived: moisture and hours are persisted lot fields, temperature is the recorded bin/grain reading with a documented provisional fallback.

## What is broken or missing for an AI agent

- **The oilseed gate needs a bin record that may not exist yet** (SH-1). `storageQuality.handlingClass` is stamped at `store_grain`/move (`src/farmbench/tools/registry/storage.ts:375-398`, `1918-1922`, `2515-2520`); a harvested wet canola or sunflower lot sitting in a wagon has a wet-holding clock (`src/farmbench/engine/drying.ts:1683-1716`) but no handling class, so both the Night predicate and the readout apply the grain gate and miss the lower oilseed threshold until it is binned.
- **The temperature term is a constant for most lots** (SH-3, SH-5): 25 C in the Night predicate and storage readouts, 20 C in the sale gate, with no weather coupling. The oilseed gate's 15 C threshold is therefore only meaningfully different from the grain gate when a reading exists.
- **The event proposal gate hardcodes 25 C** (`siloHeatingRiskLots(inventory, 25)`, `src/farmbench/engine/storage-logistics.ts:1134`), so if implemented as written it would not match the Night predicate for a lot with a recorded temperature (SH-4).

## Verdict

The threshold pair is published, shared and state-selected for stored lots; the seam is the handling-class dependency and the provisional temperature.
