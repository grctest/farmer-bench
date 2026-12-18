# Stage 2 — Severity: is drought derived from active state, not a caller label?

Lens question: *does `droughtSeverityForState` derive severity from active event state, not a
caller label?*

## Intended design

- `lat.md/weather.md#Climate regimes`: regime selection is catalog-backed (`regimes.json` gives
  drought 0.12 of the annual draw), `createClimateSystem` is the single catalog-aware regime
  authority, and `get_climate` exposes the active regime.
- `lat.md/weather.md#Seed and rate authority`: severe drought has probability 0.10 in
  `events.json`; the run seed is published once on run config.
- `lat.md/land-water.md#Water rights`: `waterPriorityAdvisory` is an additive read-only readout of
  persisted `priorityYear` against `droughtSeverityForState`; it publishes seniority and
  curtailment risk and **never touches feasibility or settlement**.
- `lat.md/crops.md#Crop development`: drought also raises ET 1.5× under the regime path, driving
  the Ky water-stress factor.

## What works (source-verified)

1. **`droughtSeverityForState` is state-derived.**
   `src/farmbench/engine/water-rights.ts:393–402`:
   - returns `0` unless `isEventActive(state.events, 'drought', state.clock.ticks)`;
   - finds the active event by `eventId === 'drought'` and the half-open
     `[startTick, expiresAtTick)` window;
   - returns `clamp(eventSeverityMagnitude(active), 0, 1)`, falling back to `1` if the active
     record is somehow missing.
   `isEventActive` (`events.ts:457–468`) is a pure predicate over the persisted event list and
   clock tick. `eventSeverityMagnitude` (`events.ts:444–452`) maps the catalog band
   (`EVENT_SEVERITY_MAGNITUDE` low 0.4 / medium 0.7 / high 1) with compound amplification capped
   at 1. The shipped drought event is `high` (`events.ts:481–486`), so an active drought is
   severity `1` → the full 25% well cut.
2. **No tool can relabel severity.** `WATER_OUTLET_OVERRIDE_KEYS`
   (`water-rights.ts:410–419`) includes `droughtSeverity`; `resolveWaterCallerInput`
   (1568–1624) resolves moisture, VRI, permit, depth, grade/price, uniformity and stage against
   persisted truth. A grep of `src/farmbench/tools` shows no handler accepting a caller
   `droughtSeverity` for irrigation: `get_water_status`, `buy_water_right`, `get_climate`, the
   order gate and the observation probe all call `droughtSeverityForState(state)` themselves.
3. **Severity is actually consumed by the supply mechanics, not merely published.**
   - `wellCapacityMm` (366–384) receives it and applies `droughtAvailabilityForSource` (150–159),
     delegating to `catalog/water.ts#waterSourceDroughtAvailability:63` where wells are
     `1 - severity * 0.25` (line 74).
   - `checkIrrigationFeasibility` is fed state-derived severity at every real call site:
     `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:73`), the observation probe
     (`observe-alerts.ts:3831`), and settlement (`water-rights.ts:1804`).
   - `fieldWaterBudgetView` (2203–2234) and `waterPriorityAdvisory` (2152–2164) publish the same
     state-derived value.

## What is broken / missing for the agent

- **F2 — the climate-regime drought is a dead severity seam.** `droughtActiveForState`
  (`events.ts:470–479`) returns true for an active drought event **or**
  `state.climate?.regime?.kind === 'drought'`; `droughtSeverityForState` checks only the event.
  `createClimateSystem`/`climateRegimeForYear` (`weather.ts:1322,1025`) and `get_climate`
  (`advanced-systems.ts:2884`) publish the regime, and agronomy uses the regime to raise ET 1.5×
  (`agronomy.ts:1952`), so the agent sees and suffers a drought that leaves well capacity,
  feasibility and energy completely unchanged. There is no code path from a drought *regime* to a
  drought *event* (`events.ts` has no climate→event arming; `rollEvents` rolls `drought`
  independently at 0.10/year). This is exactly the "severity readout that never changes
  feasibility or price" seam the prompt warns about — it fires on drought-regime years without an
  event.
- **F5 — the pure function leaves a caller hole.** `IrrigationFeasibilityInput.droughtSeverity`
  (`water-rights.ts:680–690`) is documented as "Transient drought cut used at order time; defaults
  to no drought", and line 828 uses `clamp(input.droughtSeverity ?? 0, 0, 1)`. A direct engine
  caller (not a tool) can pass `0` and erase the discount. The tool layer is safe today, but the
  engine's own trust boundary is weaker than the published override list.
- **F7 — compound magnitude is capped and unexplained.** `eventSeverityMagnitude` caps at 1 and
  `droughtSeverityForState` clamps again; `waterPriorityAdvisory` rounds to 2 decimals and exposes
  `seniority`/`curtailmentRisk` but no `eventId`, no severity band and no basis label saying the
  source is the event rather than the climate regime. An agent cannot tell whether `1` came from a
  high-severity drought or a compounded medium one.

## Source-vs-intent conclusion

The *event* half is correct and live: severity is not a caller label, and it drives capacity and
refusal. The *regime* half is an advisory-only drought that never reaches the water authority, and
the feasibility interface still accepts a caller-supplied severity. Fixes F2, F5, F7 in
`findings-and-fixes.md`.
