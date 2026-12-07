# Stage 04 - Settings, temperature targets and calibration

**Stage question:** Do 3 C target / 4 C safe max / 9 C full dump drive `dairyTankTick`; does crossing 4 C affect quality while 9 C dumps; is there a live thermostat calibration seam; can an agent set temperature by caller label alone?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Thresholds 3/4/9 and graded dump share | `src/farmbench/engine/dairy-operations.ts#tankDumpShare` (lines 498-512) | source-verified | Confirmed |
| `thermostat` is a calibration kind, 180-day interval | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (lines 47-99) | source-verified | Confirmed |
| Lapsed thermostat applies 0.6 capacity factor | `src/farmbench/engine/dairy-operations.ts#bulkTankCoolerCapacityCPerTick` (lines 462-478, `THERMOSTAT_LAPSE_CAPACITY_FACTOR`) | source-verified | Confirmed |
| `bulk_tank` maps to the `thermostat` routine | `src/farmbench/tools/registry/machinery-logistics.ts#calibrationKindsForMachine` (lines 67-105) | source-verified | Confirmed |
| `calibrate_equipment` stamps the day and consumes worker hours | `src/farmbench/tools/registry/machinery-logistics.ts` lines 271-305 | source-verified | Confirmed |
| No guard against recalibrating a current interval | same handler (no `calibrationOverdue` pre-check) | source-verified | Gap |
| Temperature is state, not a caller label; `cool_tank` is a paid action | `src/farmbench/tools/registry/animal-care.ts` lines 2018-2047 | source-verified | Confirmed |
| Warm tank reduces sale value / dumps at 9 C | `src/farmbench/engine/dairy-operations.ts#milkSpoilageShare`; livestock tick full-dump ledger | source-verified | Confirmed |

## Trace

`calibrate_equipment {machineId, kind:'thermostat'}` -> `calibrationKindsForMachine` accepts `bulk_tank` -> lay-up/freeze gates -> worker hours -> `calibrationDays['thermostat'] = dayOrdinal`. Each tick: `bulkTankCoolerCapacityCPerTick` -> `calibrationOverdue('thermostat', stamp, now)` -> factor 0.6 -> `coolerForHerdWithTank` -> `dairyTankTick` -> dump share -> sale/ledger.

## Source-verified specifics and gaps

- The thermostat seam is genuinely live and is the exact mitigation the prompt describes (source-verified).
- `calibrate_equipment` does not check whether the interval is already current: repeated calls re-stamp and consume worker pay each time. There is no per-interval once-only guard (Low).
- The agent cannot set temperature by label; the only direct temperature write is the paid `cool_tank` action to the 3 C target (source-verified).
