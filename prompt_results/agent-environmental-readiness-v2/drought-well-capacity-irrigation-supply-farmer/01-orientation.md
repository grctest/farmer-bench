# Stage 1 — Orientation: what the agent can see before planning a pass

Lens question: *does the water readout expose drought severity, discounted well capacity and
pumping energy before an order is planned?*

## Intended design

- `lat.md/land-water.md#Water rights` (lines 29–39): the observation projects one read-only
  `FieldWaterServiceObservation` block per field; `wellCapacityMm` is the single transient drought
  discount; `fieldWaterBudgetView` publishes rights, used ML, well capacity and window advice for
  status rows without opening a water tool.
- `lat.md/land-water.md#Irrigation timing` (67–73): `fieldWaterBudgetView` publishes each field's
  rights, used megalitres, well capacity and window advice; the visibility seam is advisory and
  never writes state.
- `lat.md/weather.md#Climate regimes` (62–68): agents read the active regime and catalog definition
  through `get_climate`.
- `lat.md/public-api.md#Tool envelopes`: every public tool response carries `ok`/`status`,
  `stateHash` and `navCents`, so a read is comparable to the settlement that follows.

## What works (source-verified)

1. **`get_water_status` is public and reachable.** `waterToolEntries`
   (`src/farmbench/tools/registry/water.ts:113`, order 103, `phase: '*'`) is spread into
   `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:104,204`).
2. **State-derived severity is published.** `get_water_status.invoke` computes
   `const severity = droughtSeverityForState(state)` at line 126 and echoes it on every catalog
   source row (`droughtSeverity: severity`, line 168) and on `buy_water_right` results (line 492).
3. **Discounted capacity is published per field.** Lines 236–240 compute
   `wellCapacityMm(well, field.acres, severity) * wells`, and line 299 publishes
   `wellCapacityMmAtAcres` rounded to 3 decimals. `pumpedTodayMm` (241–253, 301) lets the agent see
   how much of today's capacity is already consumed — the same subtraction feasibility uses.
4. **Next-refusal guidance is reachable without opening a tool.** `fieldDecisionProjection`
   (`src/farmbench/engine/observe-alerts.ts:3427`) publishes `waterService` with `flowPerHour`
   derived from the drought-cut capacity (3810–3818), `droughtSeverity` (3876), `status: 'blocked'`,
   `nextRejectionCode` + `nextRejectionReason` from `WATER_REJECTION_SENTENCES` (3836–3871), and
   `enablingTool` from `waterRejectionEnablingTool` (3881). The code comes from a real 1 mm
   `checkIrrigationFeasibility` probe (3821–3832), not a UI guess.
5. **A per-pass energy estimate now exists on the status tool.** Lines 261–307 publish
   `projectedEnergyCostCents` and `projectedEnergyAdvisory` for a caller `plannedMm`/`plannedAcres`.
   This partially closes the prior "no energy on the readout" finding.
6. **Regime context is public.** `get_climate` (`advanced-systems.ts:2884`, order 114, `phase: '*'`,
   `readOnly: true`) returns `regime`, bounded `history`, catalog `definition` and update stamps.

## What is broken / missing for the agent

- **The energy number is drought-blind.** `projectedEnergyCostCents` calls
  `irrigationEnergyCostCents({ mm, acres, well, tariff })` with no severity argument (263–272), and
  `settledCostCentsPerMl` (182–187) likewise uses the ideal catalog energy ÷ efficiency × tariff.
  An agent comparing a drought year with a normal year sees an identical projected bill. This is the
  orientation surface of finding **F1**: the readout cannot reveal the missing mechanic.
- **`fieldWaterBudgetView` still has no energy field.** Its interface
  (`water-rights.ts:2113–2129`) carries `droughtSeverity`, `droughtAdjustedWellCapacityLpm` and
  `windowAdvice`, but no kWh/cents; `waterService` in `fieldDecisionProjection` (3843–3882) also
  publishes flow, tariff and curtailment but no per-pass energy. Only the explicit
  `get_water_status` call exposes an energy estimate, so a field-status-only agent cannot cost a
  pass. (Residual of prior F4.)
- **Two different drought signals can disagree on one screen.** `get_climate` reports
  `regime.kind === 'drought'`, while `get_water_status` reports `droughtSeverity` from the *event*
  authority. `droughtActiveForState` (`events.ts:471`) treats either as drought, but
  `droughtSeverityForState` (`water-rights.ts:393`) treats only the event. In a climate-regime
  drought with no event armed, the agent sees "drought regime" + severity `0` + full well capacity.
  That is the advisory seam described in **F2** and makes the orientation contradictory.
- **Source-type basis in the status capacity.** `get_water_status` calls
  `wellCapacityMm(well, field.acres, severity)` with the default `sourceType = 'well'`
  (`water.ts:236–240`), and `fieldDecisionProjection` does the same (`observe-alerts.ts:3812`),
  even when the held right is `surface`/`reclaimed`. Feasibility and settlement pass
  `right.sourceType` (`water-rights.ts:829,1805`). For a surface right the displayed capacity can
  be ~75% of design while the real gate allows 0. Out of the domestic-well persona but a live
  readout/settlement disagreement (**F6**).

## Persona walk-through (static, not re-probed)

1. Call `get_climate` → note `regime` and whether `kind === 'drought'`.
2. Call `get_water_status` → read `droughtSeverity`, each source's `availabilityFactor`, the target
   field's `wellCapacityMmAtAcres`, `pumpedTodayMm`, `windowAdvice.weight`, and
   `projectedEnergyCostCents` for a candidate depth.
3. Call `get_field_status`/`observe` → read `waterService.status`, `nextRejectionCode`,
   `enablingTool`, `droughtAdjustedWellCapacityLpm` and `waterPriorityAdvisory`.
4. Only then plan `irrigate_field`. Steps 1–3 are read-only and settle nothing, as the docs promise.

**Stage verdict:** mostly functional; severity and discounted capacity are observable before an
order, but the energy projection is drought-invariant and the two drought authorities can
contradict each other. Findings F1, F2, F4, F6.
