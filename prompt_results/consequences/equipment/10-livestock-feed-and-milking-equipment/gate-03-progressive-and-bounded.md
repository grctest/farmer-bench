# Gate 3 — Progressive and bounded

## Scope

Health/SCC, spoilage, temperature, wear, breakdown hazard and debt must worsen
with elapsed time inside explicit clamps and integer settlement; no instant reset.

## Bounds and progression

Evidence class: **source-verified**.

### TMR mixer and ration

| Mechanism | Progression | Bound | Source symbol |
|---|---|---|---|
| Mixer wear per mix | `wearPoints = min(5, hours × wearFactor × 0.1 × weather × (1+overload))`; cold season `wearFactor=4`, otherwise `0.5`; weather multipliers 2.5 mud / 1.6 frozen / ×1.5 forced | ≤5 condition points per mix | `machinery.ts#applyMachineWear`, `weatherWearMultiplier` |
| Mixer grounding | `condition < 40` → `machineGrounded` → `mix_tmr` refuses until `repair_machine` | fixed floor | `machinery.ts#GROUNDED_CONDITION` |
| Mixer engine-hour service | `machineHoursUntilService` 100 h; overdue refuses `mix_tmr` (`NO_CAPABLE_EQUIPMENT`, `schedule_maintenance`); overdue increments breakdown uplift only in Night/work-order paths | 100 h interval | `machinery.ts#machineHoursUntilService`, `machineryNeglectUpliftPct` |
| Mixer calibration lapse | 180 days → `tmrCalibrationDebitPct = 0.1` persisted on the mixed lot → ration output ×0.9 | 10% output debit | `calibration.ts#CALIBRATION_INTERVAL_DAYS`, `tmrCalibrationDebitPct` |
| Incomplete TMR | completeness ×0.5–0.75; dairy health penalty `(1−outputMultiplier)×3` per Night | ≤3 health points/day | `livestock-husbandry.ts` (~283–315), `DAIRY_TMR_HEALTH_PENALTY_MAX` |
| Abrupt switch | 0.6 health/day for 7 days from `lastRationChange` | 7-day window, `RATION_TRANSITION_DAYS` | `livestock-ration.ts#rationSwitchPenalty` |
| Feed hazard | moldy −8 health and zeroes held milk; suspect −2; copper ×12; cross-use −1 | one feed call | `livestock-ration.ts#assessFeedHazard` |
| Bunk crowding | intake discount scales from `assessBunkSpace`; yield ×(1−discount/2) | model-bounded | `livestock-ration.ts#assessBunkSpace` |
| Sorting waste | `sortingWastePct(grainInclusionPct)`; `creditedKg = quantity × (1−waste)` | model-bounded | `livestock-ration.ts#sortingWastePct` |
| Feed reserve | Night feed consumption post; deficiency/hunger tier scales output | reserve floors at 0 | `livestock-reserves.ts` |

### Milking parlor, herd health and SCC

| Mechanism | Progression | Bound | Source symbol |
|---|---|---|---|
| Missed milking yield | Night `missedMilkings = min(3, milkings − sessionsDone)`; `missedMilkingFactor = max(0, 1 − 0.15×missed)` | 0–3 sessions, minimum 0.55 yield | `dairy-operations.ts#missedMilkingFactor` |
| Missed milking mastitis | `mastitisRiskFromMissedMilking`: 1 case at 2 missed (or 1 if health ≤50), subclinical +40 SCC/session, vulnerable ×1.5 | 1 case/Night; SCC uplift ≤600 | `dairy-operations.ts` constants `MISSED_MILKING_*`, `MASTITIS_RISK_SCC_UPLIFT_CAP` |
| Seeded mastitis | Night draw `(milkings===3 ? 0.008 : 0.004) × beddingPressure` | pressure ×1–2 from stale bedding | `dairy-operations.ts#mastitisRiskFromBedding` |
| SCC uplift | `mastitisSccUplift = current + cases×300` | linear | `dairy-operations.ts#mastitisSccUplift` |
| SCC decay | Night `scc = max(80, round(scc × (mastitis>0 ? 1 : 0.75)))` | floor 80, no instant reset while mastitis | `livestock-tick.ts` (~1055) |
| Milk SCC price band | `milkSettlementMultiplier`; `MILK_SCC_THRESHOLDS` {elevated 200, mastitis 250, limit 750}; discount clamp 0–1.25 | published ladder | `dairy-operations.ts` |
| Collect SCC dump | `milkAndBlock` at `sccLimit=400` dumps bucket | fixed 400 | `registry-livestock.ts` collect (~line 1690) |
| Parlor wear | per session `milkingSessionHours` (2.5 h / 40 cows) × 0.1 × wearFactor (×4 freezing) | ≤5/session | `machinery.ts#PARLOR_HOURS_PER_40_COWS`, `applyMachineWear` |
| Parlor breakdown | `breakdownHazard` = min(0.25, 0.01 + 0.15×(1−cond/100)×min(1,h/10)); `rollBreakdown` on collect | ≤25% per session; out for 2 days | `machinery.ts#breakdownHazard`, `rollBreakdown` |
| Parlor condition → yield | `productUnitsPerHead` × `machineWorkRateFactor(parlorCondition)`; 0 at condition <40 | 0–1 | `livestock-tick-helpers.ts` (~556) |
| Parlor calibration | 180 days → collect adds +120 SCC and ×0.9 component/net multiplier; notice | 10% price + 120 SCC | `registry-livestock.ts` (~line 1468, 1694–1710) |
| Mastitis treatment | one course per phase; `mastitis=0`, `scc≤80`; withdrawal ticks (`milkDiscardMaxHours/24×4`) blocks sale | once/phase | `animal-care.ts` `manage_dairy` |
| Bedding staleness | >7 days, saturates at 14; pressure multiplier ≤2 | bound | `dairy-operations.ts` |

### Bulk tank and cooling

| Mechanism | Progression | Bound | Source symbol |
|---|---|---|---|
| Passive heat leak | `passive = clamp((ambient − temp)×0.12, 0, 4)`; healthy cooler removes capacity | 4 °C/tick ceiling | `dairy-operations.ts#nextTankTempC` |
| Failure event | `coolerFailure` → +3 °C/tick, removal 0 for the 2-tick event | 3 °C/tick | `TANK_TEMP_RISE_PER_TICK_C`, `events.json` |
| Cooler capacity | `servicedCoolerCapacityCPerTick(ambient) = clamp(max(1.5, required), ≤5)`; required = `clamp((ambient−3)×0.12, 0, 4)` | 1.5–5 °C/tick | `dairy-operations.ts` |
| Thermostat lapse | 180 days → `THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6`; tank condition multiplies via `machineWorkRateFactor` | 0.6 × condition factor | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick` |
| Temperature clamp | `next = clamp(current + passive + failure − removal, ≥3, ≤ambient)`, rounded to 0.1 | [3, ambient] | `dairy-operations.ts#nextTankTempC` |
| Graded dump | `tankDumpShare = 0 ≤4 °C; 1 ≥9 °C; linear between` | 0–1 | `dairy-operations.ts#tankDumpShare` |
| Spoilage | `milkSpoilageShare = clamp(warmth × hours/12, 0, 1)` at sale, hours = days uncollected ×24 | 0–1 | `dairy-operations.ts#milkSpoilageShare` |
| Night spill loss | full dump posts `dumpedMilkLossCents` once per Night, half-dump scales `productUnits` by `(1−dumpShare)` | integer cents | `livestock-tick.ts` (~608–660) |
| Incident consumption | `severity × 0.75` residual per tick; health 0.2/pt; held milk 0.5 kg/pt; grade write-down min(0.5, severity/200) | 100 pts, history 8 | `dairy-operations.ts#consumeDairyIncidentTick`, `grazing.ts#consumeHerdIncidentTick` |

## Non-reset / snowball behaviour

- Missing a service or calibration is **not** self-healing for the mixer:
  `mix_tmr` refuses overdue service; a lapse above 180 days only clears via
  `calibrate_equipment`. (`runScheduledMaintenance` auto-services overdue
  machines at Night if cash is available — see F-08 caveat.)
- Missed milkings are clamped at 3; the yield floor is 0.55, and the SCC floor
  is 80 with a 25%/night geometric decay only when no active mastitis.
- Warm tank cuts production during the warming ticks, dumps at ≥9 °C, and the
  spoilage share at sale is monotone in warm hours; it is recomputed from
  persisted values, not cached.
- Snowballing worst case: unmixed/incomplete TMR → health −3/day + yield ×0.5
  → missed milking → 1 mastitis case + ~380 SCC → SCC >400 dumps at collect →
  warm tank dumping held milk → herd-wide loss of all saleable milk. This chain
  is live; only the compressor/breakdown leg is missing.

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — numeric clamps and progression are
  explicit and bounded; the tank has no wear/breakdown progression to bound.
