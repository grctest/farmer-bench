# Findings and fixes - livestock heat load

Severity-ranked against the current tree. Evidence class: **source-verified** unless
stated. Runtime was **not re-probed**: no dispatcher probe, test suite or model provider
was used. Fixed setup for any future runtime check: seed 1, current ruleset, opening
scenario, 365 days.

Counts: **Critical 0, High 1, Medium 4, Low 3.**

| Id | Severity | Summary |
|---|---|---|
| HL-01 | High | Unmanaged layer flocks pay the heat-intake penalty twice |
| HL-02 | Medium | The heat intake cut never reduces feed demand or consumption |
| HL-03 | Medium | Three heat-fertility authorities disagree across reproduction paths |
| HL-04 | Medium | Husbandry notices are truncated to three, dropping heat warnings |
| HL-05 | Medium | Forecast heat alerts use a hardcoded seed and cover only layers/feedlots |
| HL-06 | Low | Ventilation relief has a setup fee but no operating cost or power gate |
| HL-07 | Low | The heat-loss notice points at predation control |
| HL-08 | Low | Heat danger is reported from the THI band while fertility falls from 27 C |

---

## HL-01 - Unmanaged layer flocks pay the heat-intake penalty twice

- **Severity:** High
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-tick.ts` (833-839 baseline heat,
  876-911 combined multipliers); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (215-286).
- **Why:** for a layer herd without a husbandry seam, `herdUnderManagement` is false, so
  `baselineHeatFactor = heatIntakeFactor(runWx.tMaxC)` is multiplied into the yield. The
  discipline path already starts its yield at `heatFactorForHerd(...)`, and `thermalFactor`
  is the same heat factor, so `(discipline.yield / thermalFactor) * baselineHeatFactor *
  thermalFactor` leaves `heatFactor * heatIntakeFactor` - two applications of the same
  heat loss. Managed layers get it once, so two flocks diverge for a reason unrelated to
  management.
- **Exact fix:** remove the `baselineHeatFactor` branch and rely on the single
  `heatFactorForHerd` authority (the discipline heat leg is already unconditional), or set
  `baselineHeatFactor = 1` whenever the discipline heat factor is in play.
- **Positive regression scenario:** an unmanaged layer flock at 35 C / 50% RH has the same
  yield multiplier as a managed flock with no other penalties (difference < 1e-9).
- **Negative regression scenario:** at 30 C every factor is 1 and egg units equal today's
  value; a flock with a husbandry seam is unchanged.

## HL-02 - The heat intake cut never reduces feed demand or consumption

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-tick.ts` (1320-1398 feed need; 262-289
  heat factor); `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`
  (234-360).
- **Why:** `heatIntakeFactor` scales output only; `feedNeedPerHead` comes from the catalog
  baseline, winter ration and cold uplift. A herd at 38 C eats and pays for the same
  kilograms while laying/milking less, so the model charges heat twice and gives the agent
  no way to economize feed during a heat event. The tool description calls this appetite
  loss, which never happens in the simulation.
- **Exact fix:** multiply `feedNeedPerHead` (bounded, never below the target-animal
  requirement) by the same heat factor used for output, so a hot herd consumes less
  reserve and pasture and the feed budget is honest.
- **Positive regression scenario:** at 38 C a 100-head layer flock draws ~30% less feed
  from reserves than at 25 C for the same head.
- **Negative regression scenario:** at 25 C feed need is bit-identical to today and the
  ration-completeness/hazard checks still run.

## HL-03 - Three heat-fertility authorities disagree across reproduction paths

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor` (890-902),
  `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` (348-359),
  `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (274-298),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (426-440, 519-528).
- **Why:** a service (AI or natural) at 30 C is cut by `heatFertilityFactor` (~0.86),
  while a pregnancy loss at the same 30 C gets zero from `thiConceptionPenalty` because
  THI is below the humidity-matched danger threshold. Timed AI adds protocol efficacy on
  top of the first curve. The same weather is priced three ways and none is visible in the
  observation before 32 C.
- **Exact fix:** publish one `heatFertilityCurve(tMaxC, rhPct)` in a dependency-free
  module and use it for service conception, timed AI, gestation loss and embryo transfer;
  expose its onset in the herd projection.
- **Positive regression scenario:** at 33 C / 70% RH the conception probability and the
  gestation-loss chance both derive from the same curve value, and the observation shows
  a fertility warning.
- **Negative regression scenario:** at 20 C every path returns the thermoneutral baseline
  (probability unchanged, loss 0).

## HL-04 - Husbandry notices are truncated to three, dropping heat warnings

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (617,
  `notices: notices.slice(0, 3)`).
- **Why:** the discipline collects heat, ration, phase, acidosis, parasite, fly, brooder,
  trough, ammonia, lameness, cold-wet and bedding notices and keeps only the first three.
  Heat is pushed first for managed herds, but a herd with brooder or parasite notices can
  lose them, and the ordering is incidental rather than severity-based. A dropped notice
  means the agent never sees the warning that would justify mitigation.
- **Exact fix:** sort by loss-bearing severity before truncating, and keep a
  `noticesDropped` count in the returned object so truncation is visible.
- **Positive regression scenario:** a herd with five simultaneous notices still reports
  the heat notice and a dropped count for the remainder.
- **Negative regression scenario:** a herd with one or two notices is unchanged.

## HL-05 - Forecast heat alerts use a hardcoded seed and cover only layers/feedlots

- **Severity:** Medium
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`
  (1603-1650).
- **Why:** the layer and feedlot heat-window alerts call
  `forecastWeatherWithConfidence('farmbench', targetDay, offset, clock.day)` with the
  literal seed `'farmbench'` instead of the run seed (the function signature has no seed
  argument). The forecast can therefore disagree with the run's actual weather, so an
  agent may prepare on the wrong day or miss a hot day. Only layers and feedlots get any
  forecast alert; dairy, beef, sheep and swine get none.
- **Exact fix:** thread the run seed (or `state.configId`/published weather seed) into
  `environmentalReadinessAlerts` and use it for the forecast; extend the alert to every
  herd species using the shared heat band.
- **Positive regression scenario:** on a run where the seeded forecast is 36 C tomorrow,
  every herd gets the alert the evening before, and the alert's tMax matches
  `weatherForStateRead` for that day and seed.
- **Negative regression scenario:** a mild next day adds no alert and the observation
  payload is otherwise unchanged.

## HL-06 - Ventilation relief has a setup fee but no operating cost or power gate

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` (969-973);
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (1225-1280).
- **Why:** `airflowHours` improves the intake factor by up to 0.12, and changing it costs a
  one-time 4,000 cents, but no Night pass charges electricity for those hours and a grid
  outage does not zero the relief. Sustained airflow is therefore strictly better than a
  paid shelter after the first change.
- **Exact fix:** charge a daily per-head electricity cost proportional to airflow hours in
  the Night pass and zero the relief when the power service fails.
- **Positive regression scenario:** a herd running 16 h of airflow pays a positive
  utilities cost and its net heat factor is still better than no airflow.
- **Negative regression scenario:** 0 airflow posts no cost and leaves the factor
  unchanged.

## HL-07 - The heat-loss notice points at predation control

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-tick.ts` (916-929).
- **Why:** `HERD_ATTRITION` reports predation, heat and parasite cents in one message but
  always sets `enablingTool: 'manage_predation action=install controlId=electric_fence'`
  and a drench hint in the text. An agent that follows the enabling tool for a heat loss
  buys the wrong mitigation.
- **Exact fix:** choose the enabling tool from the largest loss component (heat →
  `manage_livestock action=shelter`/`microclimate`, parasite → `manage_livestock
  action=drench`, predation → `manage_predation`), or emit one notice per component.
- **Positive regression scenario:** a heat-only loss notice names the shelter/microclimate
  tool, and a predation-only notice keeps the fence tool.
- **Negative regression scenario:** with zero realized loss no notice is posted.

## HL-08 - Heat danger is reported from the THI band while fertility falls from 27 C

- **Severity:** Low
- **Evidence:** source-verified.
- **Location:** `src/farmbench/engine/livestock-depth.ts#heatStressDanger` (295-297),
  `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor` (890-902),
  `src/farmbench/tools/registry/foundation.ts#herdStatus` thermal block (560-600).
- **Why:** the observation's `heatDanger` uses the THI danger threshold (~32 C at moderate
  humidity), while conception is already reduced at 27 C and falls linearly to 38 C. The
  agent sees "not dangerous" through the band where fertility is being lost, and no
  fertility-specific warning exists.
- **Exact fix:** add a fertility warning when `heatFertilityFactor(tMaxC) < 1`, with the
  factor value and an enabling hint for shade/ventilation/breeding timing, separate from
  the danger flag.
- **Positive regression scenario:** at 30 C the status shows a fertility warning with the
  factor while `heatDanger` stays false; at 35 C both are shown.
- **Negative regression scenario:** at 20 C no fertility warning appears and the thermal
  block is unchanged.

---

## Verified-correct (not re-reported)

- `thermalBandsForDay` is one shared implementation used by the tick and shelter relief.
- Shelter and microclimate actions mutate persisted herd fields and post ledger entries;
  fees are bounded and refused without cash.
- Timed-AI conception receives a real `tMaxC` (`advanceReproductionNight`), so the
  suspected dead reproduction path did not reproduce.
- `heatIntakeFactor` clamps all inputs and keeps the dry, humidity-free day bit-for-bit.
