# Stage 4 - Settings, ration formulation and calibration

**Verdict: Fully functional** (source-verified).

## Required trace

| Element | Exact source symbol | Evidence |
|---|---|---|
| `tmr_mixer` calibration kind, 180-day interval, 1 worker-hour | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` (`tmr_mixer: 180`), `#CALIBRATION_WORKER_HOURS` | source-verified |
| Overdue calibration debits ration output 10% (capped) | `#tmrCalibrationDebitPct`, `#TMR_CALIBRATION_OUTPUT_DEBIT_PCT` (0.1) | source-verified |
| Debit persisted on the lot and observable | `src/farmbench/tools/registry/inputs.ts` (`tmrMix.calibrationDebitPct`); `src/farmbench/engine/observe.ts` (`tmrMixing.lots[].calibrationDebitPct`) | source-verified |
| Complete ration requires hay, silage, grain and mineral lots | `mix_tmr` (`TMR_*_SPEC`, `INSUFFICIENT_INVENTORY` with `missing`) | source-verified |
| Persisted composition is authoritative for completeness | `src/farmbench/engine/livestock-ration.ts#evaluateRation` (`mixedComponents`, `RATION_INCOMPLETE`, `outputMultiplier` 0.75/0.5) | source-verified |
| Calibration tool live | `src/farmbench/tools/registry/machinery-logistics.ts` (`calibrate_equipment`, kind `tmr_mixer`) | source-verified |

## Notes

- Best: calibrate before the 180-day clock lapses and formulate a complete mix; the debit is zero and `evaluateRation` returns completeness 1.
- Worst: an overdue mixer stamps a 10% output debit on the ration (persisted, shown in the mix result and observation), and a label-only TMR without recorded components is a 0.75 substitute.
- The component list is persisted by the handler from the lots actually consumed; a caller cannot declare components it did not feed.
