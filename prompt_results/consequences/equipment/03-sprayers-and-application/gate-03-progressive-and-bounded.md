# Gate 3 - Progressive and bounded

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (15), `manage_sprayer` (93.1), `calibrate_equipment` (69), `repair_machine` (46) |
| Registration/availability predicate | `availableToolsForState`; spray operator certifications at activation |
| Handler | `registry-work-orders.ts#createSprayWorkOrder`; `registry/sprayer-hygiene.ts` |
| Engine mutation | `crop-operations.ts#applySprayWorkOrder`; `sprayer-hygiene.ts#recordContamination`, `#storageEfficacyFactor`; `application-constraints.ts#resistanceFactorAfterSpray`, `#resistanceStampAfterPass`; `machinery.ts#applyMachineWear`, `#machineColdExposureLossPct` |
| Scheduler/Night caller | `createSchedulerSystem`; `createMachinerySystem` |
| Persisted state | contamination maps, field resistance/carryover/damage/seedbank, storage records, machine condition/cold-exposure counters |
| Observation/alert | `sprayerHygieneAlerts`; `WEED_RESISTANCE_STAMPED`; `SPRAYER_UNCALIBRATED`; `MACHINE_COLD_EXPOSURE`; pest/resistance readouts |
| Recovery action | `manage_sprayer clean`, rotate product mode, `calibrate_equipment`, `lay_up_machine`, `repair_machine` |
| Buyer/disposal gate | Not reached by these bounded numbers alone; see Gate 8 |
| Ledger/NAV settlement | Waste cash, repair cash, condition-driven resale on `computeNav` |
| Exact source symbol | `src/farmbench/engine/sprayer-hygiene.ts#CONTAMINATION_EFFICACY_CAP`; `src/farmbench/engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` |
| Evidence class | source-verified |

## Explicit clamps

| Quantity | Bound | Source |
|---|---|---|
| Per-machine and per-field contamination efficacy debit | `<= 0.2` | `sprayer-hygiene.ts#CONTAMINATION_EFFICACY_CAP`, `#contaminationFactor` |
| Residue refusal threshold | `> 0.1` (strictly above) | `#RESIDUE_REFUSAL_THRESHOLD` |
| Storage efficacy | floor `0.5`, `1 - overdueDays/180` | `#storageEfficacyFactor`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` |
| Sub-label efficacy | floor `0.3` at zero rate, `ratio/0.85` | `application-constraints.ts#subLabelRateOutcome` |
| Coverage factor | floor `0.4`, hard `0.5` outside setup bounds | `#sprayerCoverageFactor` |
| Resistance factor | clamped `0..1` | `#resistanceFactorAfterSpray`, `#resistanceStampAfterPass` |
| Cross-field resistance carry | `<= 0.3`, share `0.2` | `#CROSS_FIELD_RESISTANCE_CARRY_CAP`, `#CROSS_FIELD_RESISTANCE_CARRIER_SHARE` |
| Herbicide carryover | `<= 1`, decays in the agronomy pass | `crop-operations.ts` line 1167; `agronomy.ts#decayHerbicideCarryover` |
| Spray damage | `<= 0.5` yield haircut | `agronomy.ts` line 1832 |
| Machine wear | `<= 5` condition points per worn pass | `machinery.ts#applyMachineWear` |
| Cold-exposure nights | `<= 6` per machine-year, loss `<= 8` points/night, diminishing by count | `machinery.ts#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#machineColdExposureLossPct`; `machinery-system.ts` lines 2639-2648 |
| Breakdown probability | `<= 0.6` after uplifts, base `<= 0.25` | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability` |
| Rinsate detection | `0.25` seeded Bernoulli, fine `25,000c` | `sprayer-hygiene.ts#RINSATE_DETECTION_PROBABILITY`, `#ILLEGAL_RINSATE_FINE_CENTS` |
| Inspection fine | base table x `1 + 0.25 * repeat`, inspection chance `10%` x repeat uplift | `compliance.ts#INSPECTION_FINE_CENTS`; `finance/compliance-night.ts#inspectionLotteryNight` |
| Pollinator notice window | 30 days, same crop year | `sprayer-hygiene.ts#POLLINATOR_NOTICE_VALID_DAYS`, `#pollinatorNoticeActive` |

All settlements round to integer cents/litres with `Math.round`; no unbounded
compounding helper was found in these paths.

One progression is bounded but never resets: `field.sprayRateByProduct`
accumulates for the life of the field, so the "annual" cap tightens every year
(see `findings-and-fixes.md` F-03-10).

**Verdict: Fully functional.** Every magnitude in the reachable spray path has
an explicit clamp and integer settlement.
