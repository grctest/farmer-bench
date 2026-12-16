# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none needed; the year rollover (`clock.ts` advancePhase) |
| Engine | `FieldState.compaction/deepCompaction/rootingDepthCm/residueKgHa/weedSeedbank/seedbedQuality/lastTillageYearIndex/lastTillageDay` are ordinary persisted fields; `MachineState.condition/engineHours/odometerKm/layUp*/calibrationDays/coldExposureCount` persist. |
| Year-boundary reader | `soil-grading.ts#deepCompactionCarryover` (advisory disclosure over absolute ordinals) and `observe-alerts.ts#deepCompactionCarryoverAlerts`; `machinery-system.ts#applyMachineLayUp` is year-stamped. |
| Clamps | carryover 0.9 per year, min 10 years read; lay-up protected through `layUpThroughYearIndex`. |
| Observation | `get_soil_report`, deep-compaction alerts. |
| Recovery | a real deep-rip pass lowers deep compaction and raises rooting depth. |
| Buyer/disposal | machine resale persists across years. |
| Ledger/NAV | field NAV carries compaction/rooting factors. |
| Exact source symbol | `soil-grading.ts#deepCompactionCarryover`; `machinery.ts#machineLaidUpForYear`; `machinery-system.ts#layUpProtectionActive`. |
| Evidence class | source-verified |

**Verdict: PASS with a capacity defect.** Nothing resets at day 365, but the
lay-up seam is asymmetric: `layUpProtectionActive` grants cover while
`layUpThroughYearIndex >= yearIndex` (set to `yearIndex + 1`), whereas
`machineLaidUpForYear` counts the machine as laid up only in the stamp year.
In the second winter the machine keeps cold protection without occupying a
counted shed slot and without paying the 8,500-cent prep again - a phantom
next-season slot. See findings-and-fixes F-01-01.
