# Livestock heat-load farmer - agentic readiness audit (v2)

Lens: rising daily maximum temperature, heat intake, gains/milk/fertility loss, and
whether shade, cooling and shelter mitigate it over a 365-day season. Workspace:
`/workspace/farmer-bench`, current tree. Prompt:
`prompts/environmental-prompts/22-livestock-heat-load-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or live
model provider was used. Claims are source-verified (`file#symbol`) or
committed-artifact; runtime behaviour is **not re-probed**.

## Overall verdict

**Partial.** Heat is live in the Night tick: `thermalBandsForDay` sets heat health and
mortality bands from `tMaxC`, `heatIntakeFactor`/`heatFactorForHerd` cut yield and raise
mortality, `mitigateThermalLoad` and `shelterThermalRelief` apply real shelter relief, and
the paid `shelter`/`microclimate` actions mutate herd state with ledger entries. Heat also
reaches conception through `conceptionProbability` and gestation loss through
`gestationLossProbability`.

But the loop does not hang together:

- an unmanaged layer flock pays the heat-intake penalty twice (one High finding);
- the heat intake cut never reduces feed demand or consumption, so a hot herd eats the
  same and produces less;
- three heat-fertility authorities disagree (a 27 C intake-style curve, a THI danger curve
  and a timed-AI efficacy multiplier);
- husbandry notices are truncated to three, so heat warnings can be dropped;
- the forecast heat alerts use a hardcoded `'farmbench'` seed and only cover layers and
  feedlots.

- Technical result: mitigation actions are exposed and functional; heat loss settlement is
  real; information is inconsistent.
- Economic result: unmitigated heat reduces realized value, milk/eggs and fertility, and
  mitigation has a fee, so the trade-off exists - but the double count and the missing
  intake response distort it. Profitability is not established.
- Runtime result: **not re-probed**.

## Stage documents

| Stage | Document | Short result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | THI/wind-chill today readable; cooling capacity partly hidden |
| 2 Thermal band detection | [stage-2-thermal-bands.md](stage-2-thermal-bands.md) | Bands are temperature-driven and shared |
| 3 Intake and ration | [stage-3-intake-ration.md](stage-3-intake-ration.md) | Intake cuts output only; demand unchanged; double count |
| 4 Shelter mitigation | [stage-4-shelter.md](stage-4-shelter.md) | Real relief, paid actions, free airflow |
| 5 Fertility | [stage-5-fertility.md](stage-5-fertility.md) | Heat reaches conception but through divergent curves |
| 6 Hazards | [stage-6-hazards.md](stage-6-hazards.md) | Losses settle; warnings can be truncated or misrouted |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Real loss and cost; net payoff not demonstrated |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - Critical 0, High 1, Medium 4,
Low 3.

## Primary evidence

- `src/farmbench/engine/livestock-ration.ts` - `HEAT_BANDS`, `heatIntakeFactor`,
  `heatFactorForHerd`, `thermalBandsForDay`, `shelterThermalRelief`, `mitigateThermalLoad`,
  `heatFertilityFactor`, `conceptionProbability`, `SPECIES_HEAT_RECOVERY_SHARE`.
- `src/farmbench/engine/livestock-tick.ts` - `thermalReserveForHerd`, heat/yield/mortality
  wiring, realized-loss notice.
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` - heat leg and notice cap.
- `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`,
  `#gestationLossProbability`, `#advanceHerdGestation`.
- `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight`.
- `src/farmbench/engine/livestock-depth.ts#heatStressIndex`,
  `#heatStressThresholdForHumidity`, `#heatStressDanger`, `#HEAT_DANGER_THI`.
- `src/farmbench/tools/registry/foundation.ts#herdStatus`,
  `src/farmbench/tools/livestock/registry-livestock-followups.ts` (shelter),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (microclimate),
  `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`.
