# Findings and fixes — yard-runoff ditch-contamination farmer

Counts: 0 Critical, 2 High, 3 Medium, 1 Low.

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

---

## F78-5 — Low/Medium — Yard routing is not carried into the waterway by the conveyance helpers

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
