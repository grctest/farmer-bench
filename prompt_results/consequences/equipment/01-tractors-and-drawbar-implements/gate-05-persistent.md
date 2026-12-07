# Gate 5 — Persistent

## Trace tuple

| Field | Value |
|---|---|
| Persisted state | condition, engineHours, odometerKm, calibrationDays, lastServiceEngineHours, layUpYearIndex/layUpThroughYearIndex, coldExposureCount, fuelGrade/fuelContaminationPct, lastRepairKey, spill |
| Year-boundary caller | `dayOrdinal`-based comparisons (`[[src/farmbench/engine/machinery.ts#dayOrdinal]]`), `machineLaidUpForYear` (`[[src/farmbench/engine/machinery.ts#machineLaidUpForYear]]`) |
| Evidence class | source-verified |

## Assessment

Passes structurally. Nothing in the Night pass resets condition/hours/calibration
on year rollover; lay-up is explicitly year-scoped (`layUpYearIndex`,
`layUpThroughYearIndex`, `machineLaidUpForYear`). Cold exposure keys on
`lastColdExposureYearIndex/Day` so it cannot double-charge a day but also does
not reset condition. Fuel grade/contamination persist on the machine
(`stampMachineFuelQuality`).

Not verified in this pass: the actual year-rollover simulation (no runtime
probe), and whether `calibrationDays` ordinals are re-based correctly at a
730-day horizon. Marked unverified.
