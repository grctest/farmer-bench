# Stage 7 - Service quality and gates

Verdict: **Functional.** Accuracy and bias shape the advice, and factory options including a calibration kit change machine state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Accuracy/bias draw applied | `equipment-advice.ts:52-66` | source-verified |
| Fidelity (sensors, subscriptions, conflict quality) multiplies the read | `registry/info-advice.ts:552-565`; `adviceQualityMultiplier` | source-verified |
| Factory options validated and priced | `registry/machinery.ts` (configure options) `:274-372`; `machinery.ts#resolveFactoryOptions:1332-1342` | source-verified |
| Unknown option refused | `machinery-configure`/`registry/machinery.ts:300-312` | source-verified |
| Capability mismatch refused | `machinery.ts#factoryOptionCapabilityMismatch:1351-1360` | source-verified |
| Calibration kit stamps calibration by capability | `registry/machinery.ts#kitCalibrationDays:325-350`; `deliveredCalibrationDays` | source-verified |
| Calibration stamps feed the overdue gate | `calibrationOverdue` used by verification (`food-safety` peers read `calibrationDays`) | source-verified |
| Options change compaction weight | `factoryOptionsAdjustments` weight (`machinery.ts:1362-1372`) | source-verified |

## Trace

`configure_machine` or `buy_machine(options)` -> `resolveFactoryOptions` -> capability check -> price/weight/calibration stamps -> machine state.

## Notes

- The calibration kit reaches the verification bounds indirectly (calibration overdue), not by changing `COMBINE_BOUNDS` values.
