# Stage 7 — Service quality and gates

**Stage verdict:** Partially functional (source-verified; not runtime-probed).

The 0.65 accuracy / 0.20 bias draw is applied to the dealer read, and the
recommendation's quality is derived from it. Factory options and the calibration
kit change persisted machine state: options add price and implement weight, and
`calibration_kit` stamps `calibrationDays` for the machine's capabilities, which
`calibrationOverdue` and `applyCalibrationConsequences` consume to create real
spray over-application waste, planter population error and combine rotor-loss
outcomes. `COMBINE_BOUNDS` and `SPRAYER_BOUNDS` are enforced by
`configure_machine` and `verify_task`; the kit stamps the calibration that makes
those settings' consequences real, but does not itself read the bounds. The
fidelity input to the recommendation is inverted (EQD-02): better sensor,
subscription or knowledge fidelity lowers the recommendation quality.

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation / persisted state | Observation / alert | Ledger / NAV | Exact source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|
| Accuracy/bias applied | `get_advice` equipment read | Phase `*`; exact dealer id | `adviceQualityMultiplier` (0.405 for 0.65/0.20) × sensors/subscriptions/knowledge gives `fidelityMultiplier`; dealer quality = `0.65 × fidelity × 0.8`; per-day seeded draw | Recommendation persisted | `confidence`, `accuracy: 0.65`, `bias: 0.2`, `observationFidelity` | 0¢ | `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`, `#adviceObservation`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |
| Factory options change state | `buy_machine` `options`/`optionIds`/`option_ids` | `parseAcquisitionOptions` validates membership and capability; unknown/incapable → `VALIDATION_ERROR` / `IMPLEMENT_INCOMPATIBLE` | `factoryOptionsAdjustments` sums weight/price; machine `configure` stores `installedOptions` and `implementWeightKg` | Persisted `machine.configure`; weight feeds `machineWeightFuelUpliftPct` and compaction seams | `optionsApplied`, `optionsPriceCents` | Cost added to the purchase post | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`; `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS`, `#factoryOptionsAdjustments`, `#machineWeightFuelUpliftPct` | source-verified |
| Calibration kit stamps state | `buy_machine` `options: ['calibration_kit']` (35,000¢) | Any machine with a `plant`, `spray` or `harvest` capability; a kit with no mapped capability stamps nothing | `kitCalibrationDays` → `deliveredCalibrationDays` maps plant→planter, spray→sprayer, harvest→combine and stamps the current ordinal | `machine.calibrationDays` persisted; `calibrate_equipment` can also stamp | `get_machinery_status` projects per-kind due/overdue; `COMBINE_UNCALIBRATED` notice | +35,000¢ purchase price | `src/farmbench/tools/registry/machinery.ts#kitCalibrationDays`, `#deliveredCalibrationDays`; `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS`, `#calibrationOverdue` | source-verified |
| Missed kit changes real outcomes | Night machinery pass | `clock.phase === 'night'` for the wear/loss pass | `applyCalibrationConsequences`: overdue sprayer adds over-application cash waste and drift; overdue planter adds population error/emergence debit; overdue combine uses raw rotor loss instead of the reduced calibrated loss | Work-order effects/inventory lot writes once | `NOTICE-SPRAY-CALIBRATION-*`, `COMBINE_UNCALIBRATED`, `COMBINE_SETTINGS_LOSS`; `COMBINE_BOUNDS` / `SPRAYER_BOUNDS` used in `configure_machine` and `verify_task` | Waste posts cash; rotor loss shrinks the lot quantity/value | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`; `src/farmbench/tools/registry/machinery-configure.ts` (bounds); `src/farmbench/engine/verification.ts` (bounds) | source-verified |
| Bounds coverage | `configure_machine` combine/spray settings; `verify_task` verification | `verify_task` accepts a `verification` record | `configure_machine` rejects out-of-range `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph` with `VALIDATION_ERROR`; `verify_task` flags out-of-range observed effects | Bounds checks do not persist values; configure stores accepted settings | Rejection/reason includes min/max | n/a | `src/farmbench/tools/registry/machinery-configure.ts`; `src/farmbench/engine/verification.ts`; `src/farmbench/engine/calibration.ts#COMBINE_BOUNDS`, `#SPRAYER_BOUNDS` | source-verified |
| Inverted fidelity | `get_advice` passes `fidelityMultiplier` (noise scale, lower is better) into `dealerEquipmentRecommendation` | n/a | `quality = accuracy × fidelity × (1 - bias)` so sensors/subscriptions/knowledge reduce confidence | Recommendation changes | `confidence` drops with better information | n/a | `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`; `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`; `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | source-verified |

## Trace

1. The dealer read computes `fidelityMultiplier` from the source quality,
   sensors, subscriptions and knowledge flags (all lower-is-closer-to-truth
   terms) and passes it as `fidelity` to the recommendation helper.
2. The helper computes `quality`, draws a seeded coin for new-vs-used and picks
   a stock index. The chosen machine is persisted on the advice read.
3. The agent buys with `options`; `parseAcquisitionOptions` validates each
   id and its capability, adds weight and price, and `kitCalibrationDays`
   stamps the calibration dates for the purchased capabilities.
4. Night `applyCalibrationConsequences` inspects active/complete work orders
   and, when the stamps are missing/overdue, posts the spray waste / planter
   emergence / combine rotor-loss consequences. `configure_machine` bounds and
   `verify_task` observations keep the settings envelope consistent.

## Defects touching this stage

- **EQD-02 (Medium):** the noise/fidelity multiplier is inverted in the
  recommendation quality, so better information makes the dealer's advice look
  worse; the recommendation also ignores the farm's actual needs.
- No finding for the calibration/option mechanics: they change persisted state
  and real outcomes and are consumed by the Night pass and verification.

## Evidence class

`source-verified`. The existing ED-07/ED-10/ED-12 test for the calibration kit
and unknown-kit refusal is `committed-artifact`; not executed.

