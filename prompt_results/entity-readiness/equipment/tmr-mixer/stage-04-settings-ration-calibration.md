# Stage 4 - Settings, ration formulation and calibration

## Stage question

Does a complete dairy TMR need hay, silage, grain and mineral-mix in the right proportions; do `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` and `applyCalibrationConsequences` give the wagon a live calibration seam; and is a ration-setting error validated and persisted rather than accepted as a caller label?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Four components required | `src/farmbench/tools/registry/inputs.ts:80-125` (`TMR_HAY_SPEC`, `TMR_SILAGE_SPEC`, `TMR_GRAIN_SPEC`, `TMR_MINERAL_SPEC`) | source-verified | Confirmed |
| Missing component refused | `inputs.ts:670-690` (`INSUFFICIENT_INVENTORY`, `missing`) | source-verified | Confirmed |
| Grain share 40-85% | `inputs.ts:735-745` | source-verified | Confirmed |
| Per-component share bounds | `inputs.ts:746-760` | source-verified | Confirmed |
| tmr_mixer is a calibration kind, 180 days | `src/farmbench/engine/calibration.ts:47-93` | source-verified | Confirmed |
| Overdue debit 10% persisted on the lot | `calibration.ts:354-358` (`tmrCalibrationDebitPct`); `inputs.ts` `calibrationDebitPct` | source-verified | Confirmed |
| Debit consumed by the ration evaluator | `src/farmbench/engine/livestock-husbandry.ts:300` (`rationOutputDebitPct`) | source-verified | Confirmed |
| Calibration consequences at Night | `src/farmbench/engine/machinery-system.ts:668`, `#applyCalibrationConsequences` (`:1166`) | source-verified | Confirmed |

## Full trace

1. **Public tools** - `mix_tmr`, `calibrate_equipment`.
2. **Schema** - component lot ids and kg; `kind: tmr_mixer`.
3. **Handler** - `mix_tmr` (`inputs.ts:606`).
4. **Engine mutation** - consumes feed lots, creates the ration lot with `tmrMix` metadata and `calibrationDebitPct`.
5. **Scheduler/Night** - calibration clock.
6. **Observation** - `tmrMixing` exposes grain share and calibration debit.
7. **Ledger/NAV** - feed value moves to the ration lot; fuel/wear posted.
8. **Invariants** - lot quantities and shares bounded.

## Source-verified specifics and gaps

- The "no-calibration-seam" prior finding is resolved: `tmr_mixer` is a calibration kind at 180 days and the debit is persisted and consumed.
- A caller cannot label an incomplete mix as complete: the handler checks every component lot, its product class, and the share bounds.
- Frozen silage or soaked hay must be overridden explicitly (stage 3).
