# Stage 7 - Service quality and gates

Fixed evidence parameters: seed `farmbench-audit-equipment-dealer-01`, ruleset `realism_v1` (difficulty `standard`, observability `full`), opening `buildStartingState`, horizon 365 days / 1,460 ticks. Source-only; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Scope

Is the 0.65 accuracy / 0.20 bias draw actually applied? Do factory options and calibration kits change machine state, and does a calibration-kit purchase reach `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` where relevant? Does a poor draw or a missed kit change a real outcome rather than a label?

## Evidence matrix

| Seam | Public tool/action and exact schema | Registration and availability predicate | Handler and engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Accuracy/bias on the read | `get_advice` | phase `*` | noise `= (draw*2-1) * fidelity * staleness`; `adviceObservation` pulls the value by `bias` and scales noise by `1 - accuracy`; fidelity includes `(accuracy - bias) x 0.9` floored at 0.15 | none | read value/errorBand persisted | `observation`, `accuracy`, `bias`, `confidence` | none | `src/farmbench/engine/info-network.ts#adviceObservation` (429-468), `#adviceQualityMultiplier` (490-498), `src/farmbench/tools/registry/info-advice.ts` (560-603) | source-verified |
| Poor draw degrades the recommendation | `get_advice` | as above | quality `= accuracy * fidelity * (1 - bias)`; lower quality lowers `confidence` and changes `preferredNew = draw < bias * quality` | none | read | confidence | none | `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` (47-53, 61, 81) | source-verified (committed-artifact: ED-02 low-vs-high) |
| Factory options change state | `buy_machine { options }` | declared via `DEALER_HANDLER_ARG_KEYS` (`options`, `optionIds`, `option_ids`) | validated ids; price added; weight stamps `configure.implementWeightKg`; ids stamp `configure.installedOptions` | planting compaction and fuel draw read the weight | machine `configure`; invariants validate weight bounds | `optionsApplied`, `optionsPriceCents`, `optionsWeightKg` | option price posted in the purchase entry | `src/farmbench/tools/registry/machinery.ts#parseAcquisitionOptions` (548-591), `#buy_machine` (886-892, 1211-1222); `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1228-1268), `#factoryOptionsAdjustments` (1302-1311) | source-verified |
| Calibration at purchase | `buy_machine` | phase `M/A/E` | `kitCalibrationDays(...) ?? deliveredCalibrationDays(...)` stamps `calibrationDays['planter'/'sprayer'/'combine']` from the machine's capabilities | Night machinery pass reads it for fuel uplift and verification | `MachineState.calibrationDays`; `assertMachineSeams` does not validate it (invariants-sensing-marketing-water does not cover machines) | `get_machinery_status.calibrationDays` | fuel uplift priced on overdue calibrations | `src/farmbench/tools/registry/machinery.ts#kitCalibrationDays` (315-322), `#deliveredCalibrationDays` (324-339), `#buy_machine` (1238-1248); `src/farmbench/engine/machinery-system.ts#regimeFuelUplift` (978-1018) | source-verified (EQD-05) |
| Calibration reaches combine/sprayer bounds | work-order verification | `verify_task`/verification path | `verificationResourcesForOrder` reads `machine.calibrationDays[calibrationKind]` and computes `calibrationOverdue`; `evaluateVerificationCheck` compares spray settings to `SPRAYER_BOUNDS` and combine settings to `COMBINE_BOUNDS`, adding an overdue finding | scheduler work-order lifecycle | work-order settings (`effectData.combineSettings` etc.) bounded by invariants-foundation | findings with reasons | consequence owned by the verification path | `src/farmbench/engine/verification.ts#verificationResourcesForOrder` (166-210), `#evaluateVerificationCheck` (320-472), `src/farmbench/engine/state/foundation-seams.ts#COMBINE_BOUNDS` (128), `#SPRAYER_BOUNDS` (138) | source-verified |
| Post-purchase calibration | `calibrate_equipment` | phase `M/A/E`; requires `kind`; refuses laid-up/frozen, validates applicability | stamps `calibrationDays[kind] = dayOrdinal(now)` and consumes worker hours through the labour path | Night reads the stamp | machine `calibrationDays` | `calibratedDay`, `nextDueDay` | worker pay accrual only (no separate cash/repairs line) | `src/farmbench/tools/registry/machinery-logistics.ts#calibrate_equipment` (109-314) | source-verified |
| Other calibration consumers | work orders / mixes | n/a | planter calibration in crop completion (937), combine in zone commit (367-372), baler in forage (1363), thermostat in dairy (607), TMR in inputs (954) | Night and scheduler | machine stamps | status | indirect | see file list | source-verified |

## Full trace

1. A dealer read folds accuracy and bias into both the reported value/band and the recommendation's confidence. A lower-accuracy, higher-bias source yields a lower confidence and a different new/used tendency - the draw is not cosmetic.
2. Options bought with a machine post their price, stamp weight and installed ids. Weight feeds planting compaction and fuel burn; installed ids are persisted.
3. At purchase every machine with a plant/spray/harvest capability is stamped calibrated - with or without the `calibration_kit` - so the kit's advertised calibration effect is not marginal (EQD-05). Through `configure_machine` the kit is charged but never stamps calibration; the real post-purchase route is `calibrate_equipment`.
4. The calibration stamps are consumed: an overdue sprayer/combine/planter adds a verification finding, and overdue calibration raises fuel uplift on the operation. `verify_task` audit checks compare spray settings against `SPRAYER_BOUNDS` and combine settings against `COMBINE_BOUNDS`.
5. A poor dealer draw therefore changes a real read (confidence, new/used tendency) and a missed calibration changes a real priced outcome; the kit itself is the weak link, not the consumption chain.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | **Pass** | Options and calibration kinds are declared. |
| Reachable | **Pass** | No gate beyond cash/hours. |
| Executed | **Pass (source-verified)** | Real stamps and postings. |
| Effective | **Partial** | Calibration stamps are effective, but the purchase-time kit is redundant and the configure-time kit is inert. |
| Observable/recoverable | **Pass** | `calibrationDays`, `nextDueDay`, `calibrationEnablingTool` are published. |
| Settled/durable | **Pass (source-verified)** | Stamps persist on the machine. |
| Repeatable/economical | **Partial** | Recalibration works; kit economics do not. |

## Findings touched

- EQD-05 (Medium): calibration kit redundant at purchase, inert at configure.
- EQD-07 (Medium): recommendation not farm-contextual.
- EQD-09 (Low): accuracy/bias double-counted in the recommendation quality.

## Verdict

**Partial** (source-verified). The accuracy/bias draw and the calibration consequences are real, and the combine/sprayer bounds are reached through verification; the calibration-kit purchase path is not coherent. No runtime claim is made.
