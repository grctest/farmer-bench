# Findings and fixes — hive-water-stress-forage-dearth-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (4)

### High — Refill is free and non-idempotent [source-verified]
The water refill action does not charge colonyWaterHaulCostCents (:149) and can be repeated under a fresh id for the same tick, so an agent can restore the reserve without paying WATER_HAUL_CENTS_PER_L (:80) or without a unique-id guard.

**Fix:** Charge colonyWaterHaulCostCents through the shared cash path and require a unique action id (idempotency key) per colony/day in tools/livestock/registry-livestock-bees-actions.ts.

**Positive regression:** A watered colony pays the haul cost and gains reserve once per id.

**Negative regression:** A repeated id posts no second cost or refill; an unpaid refill leaves reserve unchanged.

### Medium — Consolidated readout omits waterStressed flag [source-verified]
colonyWaterObservation (:131-138) computes waterStressed and it is used internally (bees.ts:766), but the consolidated apiary readout does not surface it, so an agent relying on the main observation cannot see the stress state or its enabling refill tool.

**Fix:** Mirror waterStressed, reserve litres and the refill enabling tool from colonyWaterObservation into the consolidated apiary rows in observe-views.ts.

**Positive regression:** A dry colony shows waterStressed=true in status before the next draw.

**Negative regression:** A full colony shows false; a forged label cannot set the flag.

### Medium — Dearth predicate is bloom-calendar-based [source-verified]
DROUGHT_DEARTH_SEVERITY (:79) is applied against a bloom-calendar dearth floor rather than the seeded drought severity from weather, so a drought outside the bloom calendar does not cut nectar gain as documented.

**Fix:** Derive the dearth floor from weather.ts#drought severity/dailyWeather alongside DROUGHT_DEARTH_SEVERITY (:79), keeping the bloom floor as a lower bound.

**Positive regression:** A seeded drought period lowers nectar gain even outside the bloom calendar.

**Negative regression:** A normal-rain period keeps the bloom-only floor; a forged dearth flag is ignored.

### Medium — No paired watered counterfactual lens [source-verified]
No hive-water-stress-forage-dearth-farmer lens exists in the runner drivers/baseline artifact, so the honey/colony-health advantage of watering is unproven at season level.

**Fix:** Add a paired cropLens comparing watered vs unwatered colonies in the same hot dry seed, asserting honey grade, colony health and NAV delta.

**Positive regression:** The watered arm keeps more honey and health than the dry arm.

**Negative regression:** The dry arm takes the stress once; lens id drift fails loudly.

## Resolved since the prior audit

- **Reserve consumption / stress factor / enabling water action / observation helper — RESOLVED.** bees.ts#consumeColonyWater (:118) debits COLONY_WATER_L_PER_TICK (:72) on the Night tick; stress factors (:76/:78) reach honey via apiary-quality.ts; colonyWaterObservation (:131) is published; the refill action is exposed in the livestock bees action registry. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- bees.ts#consumeColonyWater (:118), #COLONY_WATER_L_PER_TICK=1 (:72), #COLONY_WATER_STRESS_HEALTH_PER_TICK=0.5 (:76), #COLONY_WATER_STRESS_NECTAR_FACTOR=0.5 (:78), #colonyWaterObservation (:131) **[source-verified]**
- bees.ts#colonyWaterHaulCostCents (:149), #WATER_HAUL_CENTS_PER_L=2 (:80), #DROUGHT_DEARTH_SEVERITY=0.6 (:79) **[source-verified]**
- apiary-quality.ts; tools/livestock/registry-livestock-bees-actions.ts; observe-views.ts; scoring.ts#computeNav **[source-verified]**

