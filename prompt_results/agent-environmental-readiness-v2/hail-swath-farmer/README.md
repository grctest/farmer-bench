# Hail-swath farmer - audit index

Lens: wind-driven hail swaths - swath geometry and per-field multipliers deciding which fields are struck and how hard - end to end through the public tool surface over a 365-day season. Workspace: `/workspace/farmer-bench`, current tree. Prompt: `prompts/environmental-prompts/14-hail-swath-farmer.md`.

Evidence discipline: source-only audit. No app run, dispatcher probe, test suite or model provider was used. Claims are source-verified (`file:line` via symbol) or read from a committed artifact; runtime behavior is marked **not re-probed**.

## Overall verdict

**Partial.** Hail is a real catalogued event with a wind-oriented per-field swath, per-field intensity, stand damage and a kill gate, and it settles into yield. But the per-field differentiation is undercut by a 0.3 background floor equal to the swath edge, the persisted damage percentage is stored and read in different units, and the microclimate exposure dial is free and caller-controlled. Two independent swath geometries and three severity tables disagree, and the grid and field damage models differ.

## What works

- The `hail` catalog event exists (annual probability 0.2, 2-tick duration, severity medium), can be rolled from weather, and can be publicly armed through `arm_disaster_campaign eventId=hail`.
- `weather.ts#hailSwathIntensity` places a seeded band oriented along the wind direction, with a perpendicular offset and along-track offset, returning 0 outside the band and 0..1 inside.
- `weather.ts#hailDamageForField` combines regional severity, swath intensity and the field's `hailRiskMultiplier`.
- `yield.ts#hailDamageFactor` is stage-weighted (emergence 0.85 down to mature 0.25), so harder-hit fields lose more realized physical quality.
- `agronomy.ts#createAgronomySystem` applies the swath intensity to the stand kill gate (`HAIL_KILL_THRESHOLD` 0.6) and physical quality, and stamps `hailDamagePct` on whole-field stands.
- A hail incident playbook exists (`emergency-response.ts#INCIDENT_PLAYBOOKS.hail`) and a hail alert is emitted (`observe-alerts.ts`).
- Insurance treats hail as a prevented-planting event and force majeure (`insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS`), and the event can auto-open a hail incident.

## What is broken or missing

- `hailDamagePct` is persisted 0..100 but compared to 0.2/0.35 as if 0..1, and the flower overlay multiplies it by 100 again.
- Fields outside the swath still take 30% of regional intensity - exactly the in-band edge - so only the swath core is distinguishable.
- `set_field_microclimate` lets the caller set `locationM` (+/-5 km) and `hailRiskMultiplier` (0..3) for free, with no ledger or history, despite claiming to be priced.
- The field-level swath (`hailSwathIntensity`) and the per-cell swath (`hailSwathForDay`) are different formulas on different RNG phases.
- Three severity tables disagree (`HAIL_EVENT_INTENSITY`, `EVENT_SEVERITY_MAGNITUDE`, `EVENT_MAGNITUDES.hail`).
- Forecasts carry no hail threat, and the only forward notice is a one-day watch for a 2-tick event.
- Zoned stands never persist hail damage for the alert/readers.

## Index

- [01-orientation.md](01-orientation.md) - wind, field locations and hail threat before impact.
- [02-swath-geometry.md](02-swath-geometry.md) - directional band and its two authorities.
- [03-per-field-intensity.md](03-per-field-intensity.md) - per-field intensity, exposure multiplier and background floor.
- [04-damage.md](04-damage.md) - intensity to stand damage and kill, and the unit bug.
- [05-response.md](05-response.md) - scouting, replant, insurance response.
- [06-settlement.md](06-settlement.md) - bushels, revenue, claims.
- [07-profit.md](07-profit.md) - does swath placement change the bottom line.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact fixes and regressions.
- [verification.md](verification.md) - what was verified and what was not.

Finding counts: High 3, Medium 4, Low 4.
