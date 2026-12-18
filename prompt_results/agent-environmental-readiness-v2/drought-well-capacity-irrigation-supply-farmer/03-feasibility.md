# Stage 3 — Feasibility: can a valid-right farm still be refused for lack of water?

Lens question: *does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted
capacity, with a specific enabling tool?*

## Intended design

- `lat.md/land-water.md#Water rights`: `checkIrrigationFeasibility` gates watering;
  `wellCapacityMm` is the single transient drought discount shared by feasibility and settlement;
  `assertIrrigationOrderGates` is the single order-time feasibility/setback gate shared by
  `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`.
- `lat.md/weather.md#Field weather`: `checkIrrigationFeasibility` reads the single burst gate.
- `lat.md/crops.md#Soil`: soil-water gates (saturated / below wilting point) reject before any
  permit accounting.
- `lat.md/tool-plumbing.md`: a handler is invoked only via `ToolDefinition.invoke`, and handlers
  are validators around engine settlement so money and rights stay engine-owned.

## What works (source-verified)

1. **Real state mutation on success.** On `ok: true` the function returns the resolved `water`,
   `right`, `well`, `effectiveMm`, `remainingRightMm` and `capacityMm`
   (`water-rights.ts:850–858`); order-time the gate writes `water: feasibility.water` back into
   state (`field-work-irrigation-gates.ts:127–135`). It is not a notice-only result.
2. **Capacity refusal is real and specific.** `water-rights.ts:824–849` computes
   `capacityMm = wellCapacityMm(well, acres, severity, right.sourceType) − pumpedToday(...)`,
   compares `input.mm > capacityMm`, and returns `code: 'WELL_CAPACITY_EXCEEDED'` with
   `wellId`, `remainingCapacityMm`, `requestedMm`, `suggestedMm`, `enablingTool: 'irrigate_field'`,
   `remedies: ['reduce_mm','split_across_days','end_drought']` and a plain-language reason.
3. **Valid-right checks are live and ordered.** `ensureFieldWater` (257–293) lazily creates a
   right/well only when `parcelSupportsIrrigation` sees a pivot or the home-yard farmstead well;
   otherwise `NO_WATER_RIGHT` (756–762). Expired rights are refused (279–284). Order-time,
   `applyIrrigateCompletion` refuses with `NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED` plus
   `enablingTool: 'buy_water_right'` (`water-rights.ts:1770–1795`). Then come acreage
   (`WATER_RIGHT_ACREAGE_EXCEEDED`, 797–808), annual volume (`WATER_RIGHT_EXCEEDED`, 809–823),
   burst pipe, saturated soil and below-wilting gates (731–796).
4. **All irrigation booking routes share the gate.** `irrigate_field`
   (`field-work.ts:468–488`), `schedule_irrigation` (`crop-animal-expansion.ts:291–344`) and
   `schedule_fertigation` (346–387) all call `assertIrrigationOrderGates`; the gate also checks
   failed well/pump infrastructure assets (`IRRIGATION_ASSET_FAILED` with
   `repair_infrastructure_asset`, lines 40–60). This closes the bypass the earlier audit worried
   about.
5. **Settlement re-checks, clamps and discloses.** `applyIrrigateCompletion`
   (`water-rights.ts:1800–1854`) recomputes capacity with `droughtSeverityForState(state)` and
   applies `appliedMm = max(0, min(effectData.mm, remainingRightMm, remainingCapacityMm))`. A
   clamp posts `IRRIGATION_CAPACITY_CLAMPED` with requested vs deliverable mm; a zero-deliverable
   pass returns state with only that notice and the over-allocation violation (no silent water,
   no silent success). Over-allocation is recorded as an `irrigation_allocation` violation even
   when clamped.
6. **Rejection codes are translated for the agent.** `WATER_REJECTION_SENTENCES`
   (`observe-alerts.ts:3313–3330`) covers every feasibility code including
   `WELL_CAPACITY_EXCEEDED`; `waterRejectionEnablingTool` (3332–3345) maps right failures to
   `buy_water_right`, burst to `repair_burst_pipe`, everything else to `irrigate_field`. The field
   observation publishes `nextRejectionCode`, `nextRejectionReason` and `enablingTool`.
7. **Availability-zero purchase is refused.** `buy_water_right` returns `SOURCE_UNAVAILABLE_DROUGHT`
   with severity and availability factor when `waterSourceDailyCapacityLpm(source, severity) <= 0`
   (`water.ts:394–423`), so a surface right cannot be bought into a zero-supply drought.

## What is broken / missing for the agent

- **F5 (engine boundary):** `checkIrrigationFeasibility` trusts `input.droughtSeverity`
  (`water-rights.ts:828`); every in-tree caller passes the state-derived value, but the pure helper
  itself can be forked to severity `0`. No public tool exposes it, so this is hardening rather than
  a reachable agent exploit.
- **F2 (regime branch):** a climate-regime drought without an event produces severity `0`, so
  `capacityMm` is the undiscounted value and nothing is refused. The supply-side refusal the lens
  promises exists only for event-armed droughts.
- **F6 (readout divergence):** `get_water_status` and `fieldDecisionProjection` call
  `wellCapacityMm` with the default `sourceType = 'well'`, while feasibility and settlement use
  `right.sourceType`. For the domestic-well persona the numbers agree; for a surface/reclaimed
  right the readout can advertise capacity the gate will refuse.

**Stage verdict:** working and reachable for the persona. The pass is genuinely refused, the
refusal names an enabling tool and remedies, and clamped passes are disclosed and discharged.
Residual findings F2, F5, F6.
