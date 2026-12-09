# Findings and fixes — yard-runoff ditch-contamination farmer

Counts: 0 Critical, 2 High, 3 Medium, 0 Low (F78-5 re-graded Low/Medium -> Medium; see below).
Enhancement pass: all five re-verified, one severity corrected, plus **1 new Medium** (NEW-01).

The prompt's central suspicion is confirmed: containment is hardcoded at the only live Night
caller, so yard routing never fires and never produces a complaint.

---

## F78-1 — High — Containment is never supplied at the live Night caller; routing is a permanent no-op

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/scheduler/index.ts:2100-2106` (`runNightAutomations`
  called with no containment) → `src/farmbench/engine/automation.ts#advanceDrainageNight`
  (`:284-313`) → `src/farmbench/engine/tile-drainage.ts#yardRunoffRouting` (`:686-708`).
- Why: `DrainageContainmentInput` is a function argument only. With no argument,
  `yardRunoffTowardDitch` defaults false and `contained` defaults true (`automation.ts:312-313`),
  so `yardRunoffRouting` returns `routedToDitch: false, contaminationRisk: 0` every night
  (`tile-drainage.ts:695-697`). A repo-wide grep finds no tool or persisted field that sets it.
- Exact fix: add a persisted yard containment state on the farm (e.g.
  `extendedSystems.yard = { contained: boolean, ditchProximityM: number }`), expose a tool
  (`manage_storage action=contain_yard` / `get_yard_status`) to set it, and pass it into
  `runNightAutomations(state, clock, seed, { yardRunoffTowardDitch: yard.ditchProximityM <= threshold,
  contained: yard.contained, useRunoffAuthority: true })`.
- Positive regression: uncontained yard within 30 m of the ditch + 20 mm rain → routing fires,
  `contaminationRisk > 0`, and a consequence posts.
- Negative regression: contained yard on the same day → no routing notice and no consequence.

Re-verified: `scheduler/index.ts:2100-2106` calls `runNightAutomations(state, clock, seed)` with no
fourth argument; `advanceDrainageNight` defaults `yardRunoffTowardDitch: false, contained: true`
(`automation.ts:312-313`); a repo-wide grep for `yardRunoffTowardDitch|useRunoffAuthority|
DrainageContainmentInput` finds only the type and the internal branches (source-verified).

---

## F78-2 — High — Routed yard runoff has no consequence: risk is discarded and only a notice is posted

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/automation.ts:321` (`routedFieldIds.push`), `:373-390`
  (`YARD_RUNOFF_TO_DITCH` notice); `contaminationRisk` from
  `tile-drainage.ts:699-702` is never read.
- Why: even if a future caller enabled routing, the computed contamination share is dropped.
  No `manure_runoff` compliance violation is written, no community runoff complaint can arise
  (`community.ts:1026-1037` reads only `manure_runoff` violations or field erosion), no cash
  is debited, and NAV is unchanged. The notice has no `enablingTool`.
- Exact fix: in `advanceDrainageNight`, when `effects.yardRunoff.routedToDitch`, append a
  compliance violation `{ kind: 'manure_runoff', severity: risk }` through the existing
  violation writer, post a containment/cleanup cost proportional to
  `contaminationRisk`, and set `enablingTool: 'manage_storage action=contain_yard'` on the
  notice. The existing complaint detector then raises a runoff complaint from the violation.
- Positive regression: routed event with risk 0.6 → one `manure_runoff` violation, a
  neighbour runoff complaint the next night, and a standing delta.
- Negative regression: risk 0 (contained) → no violation and no complaint.

Re-verified: `routedFieldIds` only feeds the `YARD_RUNOFF_TO_DITCH` notice
(`automation.ts:321,373-390`); `contaminationRisk` has no reader; the runoff complaint signal
reads only `manure_runoff` violations or field erosion (`community.ts:1017-1037`)
(source-verified).

---

## F78-3 — Medium — No orientation readout for yard containment, ditch proximity or last rain event

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/observe-views.ts#EnvironmentalDerivedReadout`
  (`:448-469`), `drainageRetentionReadout` (`:725-727`).
- Why: the agent cannot see the state it would need to manage. Only field drainage retention
  is published; there is no yard object.
- Exact fix: add `yardRunoff: { contained, ditchProximityM, lastRainMm, daysSinceRain,
  projectedRisk, enablingTool }` to the environmental derived readout once F78-1's state exists.
- Positive regression: `get_farm_status` shows containment and proximity; setting containment
  flips the readout.
- Negative regression: a farm with no yard returns an empty array rather than a zero-valued entry.

Re-verified: `EnvironmentalDerivedReadout` (`observe-views.ts:448`) and
`drainageRetentionReadout` (`:556,716-726`) still publish only field drainage retention; no
`yardRunoff` readout exists (`observe-views.ts:2491`) (source-verified).

---

## F78-4 — Medium — Nutrient-load authority (`useRunoffAuthority`) is never enabled, so the risk formula always sees zero nutrient load

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/automation.ts:297-304`.
- Why: `runoffForField` is only called when `containment?.useRunoffAuthority === true`, which no
  caller sets. `runoffNutrientLossKgHa` is therefore always `undefined` and the
  `nutrientLoad/100` term in `yardRunoffRouting` is always 0. The routing risk under-reacts to
  actual yard nutrient loss.
- Exact fix: enable the authority on the live path (pass `useRunoffAuthority: true` with the
  containment input from F78-1) and feed the yard's real nutrient loss.
- Positive regression: high nutrient loss raises `contaminationRisk`.
- Negative regression: zero loss leaves risk at the rain-only base.

Re-verified: `runoffForField` is only reached when `containment?.useRunoffAuthority === true`
(`automation.ts:297-304`), and no caller passes `DrainageContainmentInput`
(source-verified).

---

## F78-5 (Low/Medium -> Medium) — Yard routing is not carried into the waterway by the conveyance helpers

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/tile-drainage.ts#waterwayConveyanceShare` (`:361-365`),
  `waterwaySedimentLossKgHa` (`:618-636`), `yardRunoffRouting` (`:686-708`).
- Why: the yard helper returns a unitless risk and takes no waterway input; the conveyance
  helpers are used only for field erosion (`agronomy.ts:1462`). The documented "single
  conveyance share" does not actually connect the yard mass to the ditch.
- Exact fix: have `yardRunoffRouting` accept the field's `waterwayConveyanceShare` and return a
  routed mass; pass it into `waterwaySedimentLossKgHa` so the ditch receives a real load.
- Positive regression: a degraded waterway conveys less and routes more sediment.
- Negative regression: a sound waterway routes less.

Re-verified: `waterwaySedimentLossForField` (`tile-drainage.ts:643-658`) is consumed only by
field erosion (`agronomy.ts:1462`, `observability.ts:2437`); `yardRunoffRouting`
(`tile-drainage.ts:686-708`) still takes no waterway input (source-verified). Re-graded Medium
because the conveyance stage is central to this lens, not a localized helper drift.

---

## New findings (enhancement pass)

## NEW-01 - Drainage Night uses raw `dailyWeather`, ignoring the run's climate regime

- **Severity:** Medium
- **Evidence class:** source-verified
- **File / symbol:** `src/farmbench/engine/automation.ts:291`
- **Why:** `advanceDrainageNight` computes rain with `dailyWeather(seed, clock.day)`, whose
  regime defaults to `'normal'` (`weather.ts:369-373`), while every other live consumer resolves
  weather through `weatherForStateRead`/`weatherForRunDay` (`weather.ts:1927-2025`). In a wet,
  drought or heat-regime year the yard routing (and drainage maintenance/ponding) sees a
  different rain path than the weather the agent observes and agronomy applies - the same
  weather-source split that was fixed elsewhere (e.g. the worker-heat Night roll uses
  `weatherForStateRead`).
- **Exact fix:** replace with `weatherForStateRead({ seed, climate: state.climate, yearIndex:
  clock.yearIndex, day: clock.day })` (falling back to `dailyWeather` only when undefined), and
  pass `state.climate.regime` through.
- **Positive regression:** in a wet-regime seed the drainage rain equals `get_weather`'s
  precipitation for the same day.
- **Negative regression:** neutral-regime runs are byte-identical to today.

---

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| F78-1 | High | Confirmed | No caller supplies containment |
| F78-2 | High | Confirmed | Risk discarded; notice only |
| F78-3 | Medium | Confirmed | No yard readout |
| F78-4 | Medium | Confirmed | Authority never enabled |
| F78-5 | Low/Medium | Corrected (Medium) | Conveyance link absent; severity made definite |
| NEW-01 | - | New (Medium) | Drainage uses regime-blind `dailyWeather` |

Counts: confirmed 4, corrected 1, invalidated 0, new 1. Runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F78-1 | High | OPEN | `scheduler/index.ts:2100-2106` passes no containment; defaults are false/true at `automation.ts:312-313`. `lat.md/environmental-systems.md:67` documents a dormant opt-in, but no tool exposes the opt-in. |
| F78-2 | High | OPEN | `contaminationRisk` still has no consumer; routed ids only feed the `YARD_RUNOFF_TO_DITCH` notice (`automation.ts:321,373-390`). |
| F78-3 | Medium | OPEN | No yard readout in `EnvironmentalDerivedReadout`; only `drainageRetention` is published (`observe-views.ts:451,725-727,2491`). |
| F78-4 | Medium | DUPLICATE | `prompt_results/agent-environmental-readiness-v2/yard-runoff-ditch-contamination-farmer#F78-1` - `useRunoffAuthority` is a field of the same missing `DrainageContainmentInput` (`automation.ts:297-304`), and F78-1's fix passes it. |
| F78-5 | Medium | OPEN | `yardRunoffRouting` returns a unitless risk and takes no waterway input (`tile-drainage.ts:686-708`); the conveyance helpers serve field erosion only. |
| NEW-01 | Medium | OPEN | `advanceDrainageNight` uses `dailyWeather(seed, day)` with the default `'normal'` regime (`automation.ts:291`; `weather.ts:369-373`). |
<!-- closure-pass:end -->
