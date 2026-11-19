# 08 — Smoke, lightning, and the consolidated work window

**Priority: P1** · Merged from: gaps_d/04 (minus snow/winter ops)

Weather gates work through wind ceilings, frost, trafficability, daylight, and heat stress
— but two recurring work-stopping conditions are absent: **smoke/air-quality days** and
**lightning cessation windows**. Separately, each gate is separate and reactive; there is
no single "window" concept for the agent to reason over stacked constraints. Snow is
explicitly *not* modeled: vehicles and people traverse it by assumption (combined-plan
exclusion 13).

## Why it matters

- **Announced uncertainty**: smoke plumes and lightning are forecastable-ish interruptions
  that force cancellation, preemption, and carry-over resume decisions — the long-horizon
  operational churn the benchmark wants to measure, distinct from instant shocks.
- **Safety-vs-deadline tradeoffs**: pushing outdoor work into a smoke or lightning window
  prices injury hazard, giving agents a recurring procedural check that today only heat
  provides.
- **Decision consolidation**: a spray deadline, a delivery window, and an air-quality day
  colliding is a prioritization problem; today the agent must hand-assemble it from
  separate gates.

## What exists today (do not rebuild)

- Daily weather + skill-limited forecasts; climate regimes; calibrated extremes including
  opt-in packs (`lat.md/weather.md` §Daily weather, §Forecasts, §Climate regimes).
- Wind/rain stop rules on spray tickets; frost gates; trafficability
  (`lat.md/compliance-trade.md` §Application label checks, `lat.md/crops.md` §Soil).
- Heat stress raising Night hazard; livestock thermal bands
  (`lat.md/environmental-systems.md` §Worker safety, `lat.md/livestock-systems.md`
  §Nutrition and growth).
- Road-closure decisions (`lat.md/engine-support.md` §Zones and spatial readers).
- Carry-over/resume machinery (`lat.md/scheduler.md` §Carry-over and resume).

## What to build

### Weather day flags

`smokeIndex` and `lightningWindow` derived from a new `weather.ops` RNG stream seeded by
day and climate regime, exposed in the daily weather record and the forecast horizon
(skill-limited like existing forecasts). Smoke episodes can reuse the staged/revealed event
lifecycle for multi-day plume arcs.

### Gates

- Spray activation and outdoor chore kinds check the flags and return existing-style
  rejection/result codes (`lat.md/error-model.md` §Tool result codes).
- A lightning cessation window pauses outdoor crew work with a seeded restart delay that
  feeds carry-over resume conditions.
- Working through a smoke window is *possible* but raises the injury hazard roll and
  demands PPE (the heat-stress precedent: hazard factor, not hard lock) — a priced
  safety-vs-deadline decision, not a wall.

### Consolidated work-window view

`get_work_window` (and a compact observation line): one bounded read combining per-day
wind ceiling, trafficability, frost risk, smoke index, lightning risk, daylight budget,
and forecast confidence into "spray window / harvest window / outdoor-chore window:
open | marginal | closed, why". This is an observability improvement over scattered gates,
respecting observability levels (`lat.md/providers.md` §Fidelity and perturbation) — it
summarizes *available* signals, never hidden truth.

### Alerts

Window-closing alerts flow through `buildObservation`; multi-day sleep wake rules stay
limited to critical alerts as already defined
(`lat.md/tools.md` §Observations).

### Catalog

Smoke threshold bands by AQI-equivalent tier, lightning restart-minute bands, hazard
uplift per tier — sourced or provisional-tagged.

## Out of scope here

Snow-clearing, snow-load blocking, winter-ops gates, and winter feed-access-under-snow
logistics (excluded — snow is traversable by assumption); storm-evasion of *forage* is
kept, but in doc 01 where the harvest chain lives.

## First slice

1. `smokeIndex` day flag with a two-tier gate on spray and outdoor chores.
2. Lightning cessation with restart delay feeding carry-over.
3. The `get_work_window` consolidated read over existing gates plus the new flags.
4. One persona: "a smoke week overlaps the spray deadline and a forward delivery window —
   sequence the legal windows."

## Agent test

"Three spray fields, a delivery contract due Friday, a smoke plume forecast for
Wednesday, thunderstorms possible Thursday afternoon. Use the window view to sequence
work, accept or refuse the risk, and keep the crew's hazard exposure priced."

## Acceptance criteria

- Absent flags: existing gates and hashes unchanged.
- Smoke and lightning draws are stream-isolated, seeded, and forecast-limited.
- Working a marginal window raises seeded injury hazard deterministically; refusal is
  always legal.
- The consolidated window view reconciles exactly with the individual gates (no new
  physics, a read-only projection).
- Resume conditions after a cessation window use the existing carry-over state machine.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/weather.md` (all sections) | Where day flags, forecasts, and regimes live |
| `lat.md/scheduler.md` §Carry-over and resume | Cancellation/resume semantics |
| `lat.md/environmental-systems.md` §Worker safety | Heat-hazard precedent and PPE path |
| `lat.md/events-markets.md` §Events | Staged/revealed lifecycle for smoke episodes |
| `lat.md/tools.md` §Observations | Alert volume caps |
| `lat.md/error-model.md` §Tool result codes | Rejection vocabulary for window gates |

**Absence check** (from gaps_d/04, snow items excluded): `rg '(smokeDay|airQuality|AQI|lightningCessation)' src` → no hits; re-run before implementation.
