# Prompt: The thermal-index-early-warning farmer

Audit of FarmBench under the thermal-index early-warning lens for
`prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-28.

## Verdict

**Verified** — the thermal-index loop is live, reachable, and consequential
end-to-end: THI and wind-chill are computed in the tick, the observation and
`get_herd_status`; both danger bands are reachable at seed 1; and the
warning-driven actions (`manage_livestock action:shelter|microclimate`,
`manage_water_ops`) mutate herd state that the tick actually prices.

All findings from this audit are now implemented and verified against current
`src/` (see the Implementation status table in
[findings-and-fixes.md](findings-and-fixes.md)):

1. Heat danger has one humidity-aware rule. `stressIsDangerous(thi, 'heat', rh)`
   uses the same `heatStressThresholdForHumidity(rh)` threshold as
   `heatStressDanger`; the legacy fixed `HEAT_DANGER_THI = 80` is documented as
   reference-only. Both the tick warning and the forecast warning use the
   unrounded index, so they cannot cross below the 32 °C band.
2. Danger booleans now name their enabling tool (`thermalEnablingTool` /
   `thermal.enablingTool` = `manage_livestock action:shelter`).
3. Heat forecast alerts cover every species, a cold forecast window alert is
   published on both alert surfaces, and the `COLD_STRESS_DANGER` notice names
   `manage_livestock action:shelter`.
4. Forecast rows (`get_weather_forecast` and `forecastOutlook`) publish `thi`,
   `windChillC`, `heatDanger`, `coldDanger` and `thermalEnablingTool`; the
   `get_weather_forecast` description documents them.
5. `lat.md/livestock-systems.md` has a `Thermal indices` section linked from
   `lat.md/weather.md`, covering formulas, thresholds and the alert contract.
6. Heat-window alerts are `high` severity so `selectPromptAlerts` keeps them.

The 365-day dispatcher NAV counterfactual remains unprobed (not a defect;
`07-profit.md` explains the runtime cost and the seeded weather census is the
substitute). The stored lens counterfactual (`thermal-index-early-warning-farmer`)
is now a true sheltered-vs-exposed heat-load lens rather than a herd-health proxy.

## Evidence classes

| Class | Used for |
|---|---|
| `source-verified` | Every code path, symbol, threshold and wiring claim in this report |
| `runtime-probed` | Fixed-seed (`seed: 1`) dispatcher day-1 probe of `get_observation` / `get_herd_status`, and a 365-day seeded weather census of THI, wind chill and both danger rules |
| Not probed | A full 1,460-phase 365-day dispatcher season and a NAV counterfactual (see `07-profit.md`) |

## Stage documents

- [01-orientation.md](01-orientation.md) — daily weather, THI, wind chill, thresholds and herd exposure
- [02-heat-index.md](02-heat-index.md) — `heatStressIndex`, heat band, threshold
- [03-cold-index.md](03-cold-index.md) — `coldStressIndex`, wind-chill band, threshold
- [04-danger-flags.md](04-danger-flags.md) — `stressIsDangerous`, crossings, warnings
- [05-delivery.md](05-delivery.md) — observation, tools and alerts before losses
- [06-response.md](06-response.md) — warning-driven actions and state mutation
- [07-profit.md](07-profit.md) — fixed-seed year and consequence
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [verification.md](verification.md) — anchor and evidence ledger

## Method

- Persona: an AI agent running a 365-day season through the public tool surface
  on a fixed seed (`seed: 1`), acting only on thermal warnings. No live model
  provider was invoked.
- Source anchors in the prompt's "current implementation notes" were resolved
  against the current tree: `buildObservation`, `thiConceptionPenalty`,
  `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`.
- Dispatcher probe (seed 1, day 1 morning):
  `get_observation` per-herd block returned `thi: 53`, `windChillC: -9`,
  `heatDanger: false`, `coldDanger: false`, `thermalThreshold: 86`, with
  top-level weather `tMaxC: 11.6`, `tMinC: -1.3`, `relativeHumidityPct: 80.9`,
  `windMs: 11.1`. `get_herd_status` returned the same `thermal` block
  (`heatThreshold: 86`, `coldThreshold: -12`, `shelterKind: open`).
- Seeded weather census (seed 1, year 0, using the run's persisted climate):
  33 dynamic heat-danger days, 48 cold-danger days, max THI 92 on day 150,
  min wind chill -19 °C on day 309, max wind 12.5 m/s.
- A full 365-day dispatcher sweep was not completed: each `end_phase` costs
  ~0.7 s, so 1,460 phases is ~17 min; the 365-day census was computed from the
  same seeded weather authority instead.
