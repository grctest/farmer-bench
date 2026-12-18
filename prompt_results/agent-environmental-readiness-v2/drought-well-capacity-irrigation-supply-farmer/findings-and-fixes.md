# Findings and fixes — drought well-capacity irrigation supply (re-audit)

Method: source-first audit of the current checkout. No tests, no dispatcher probe, no live model
provider; every item below is **source-verified** (or **committed-artifact** where marked). Prior
report in this folder was read only as a historical lead.

**Verdict: READY-WITH-GAPS.** The event-driven supply side is live; the price side and the
regime-side authority are broken, and there is no paired evidence of the profit effect.

## Severity summary

| ID | Severity | Finding |
|---|---|---|
| F1 | **High** | Drought never raises pumping energy per delivered litre |
| F2 | **High** | Climate-regime drought never reaches water severity (dead advisory seam) |
| F3 | **Medium** | No paired well-drought/normal counterfactual; profit effect unevidenced |
| F4 | **Medium** | Energy readout is drought-blind and absent from field-level water views |
| F5 | **Low** | `checkIrrigationFeasibility` still accepts a caller-supplied severity |
| F6 | **Low** | Status/observation capacity ignores the right's source type |
| F7 | **Low** | Severity clamp hides event band/id and authority basis |

---

## F1 [High] Drought never raises pumping energy per delivered litre

- **Where:** `src/farmbench/engine/water-rights.ts#irrigationEnergyKwh:873–889`,
  `#irrigationEnergyCostCents:892–908`, settlement call at `#applyIrrigateCompletion:1911–1932`;
  fixed input set in `#defaultWell:240` and `#acquireWaterRight:339`.
- **Why:** `energyPerMl = well.energyKwhPerMl` is fixed at well creation from the catalog.
  Neither energy function takes `droughtSeverity`; there is no lift/water-table multiplier anywhere
  in `src/farmbench`. The same delivered litre costs the same cents in a high-severity drought as
  in a normal year. Because `wellCapacityMm` *does* cut volume 25%, a full requested pass actually
  costs **less** in total during drought. This is the operator's stated "remaining high-priority
  caveat" (historically tagged Medium; ranked High here because it is the core mechanic of this
  lens and is entirely absent, not merely mis-tuned).
- **Impact:** the "raises pumping energy" half of the lens fails; severity never reaches price, the
  suspected dead/advisory seam is confirmed; the cash penalty is directionally ambiguous.
- **Fix:** add a single authority beside `droughtAvailabilityForSource` in `water-rights.ts`, e.g.
  `droughtPumpingLiftFactor(sourceType, severity)` (bounded ≥1). Add optional
  `droughtSeverity`/`sourceType` args to `irrigationEnergyKwh` and `irrigationEnergyCostCents` and
  multiply `energyPerMl` by that factor exactly once. Thread
  `droughtSeverityForState(state)` into the completion call at lines 1913–1932 and into the status
  projection (`tools/registry/water.ts:263–272,182–187`). Register the factor in
  `catalog/provisional.ts`/`catalog/source-register.ts` if it is an estimate. Do not change the
  existing constants to fake a pass.
- **Evidence:** source-verified.

## F2 [High] Climate-regime drought never reaches water severity

- **Where:** `src/farmbench/engine/water-rights.ts#droughtSeverityForState:393–402` (event only)
  versus `src/farmbench/engine/events.ts#droughtActiveForState:470–479` (event **or**
  `state.climate?.regime?.kind === 'drought'`); regime producers
  `weather.ts#climateRegimeForYear:1025`, `#createClimateSystem:1322`, tool
  `advanced-systems.ts#get_climate:2884`; ET consequence `agronomy.ts:1952`.
- **Why:** two drought authorities disagree. A regime-only drought (drought is 0.12 of the annual
  climate draw per `lat.md/weather.md#Climate regimes`) is visible in `get_climate`, raises ET 1.5×
  and hurts yield/forage, but yields severity `0` for `wellCapacityMm`, `checkIrrigationFeasibility`
  and settlement. There is no climate→event arming path in `events.ts`; `rollEvents` rolls a
  drought event independently at 0.10/year. An agent can therefore see a drought, take the yield
  hit, and still pump at full capacity with an unchanged price.
- **Impact:** the supply-side refusal the lens promises is unobservable in a whole class of drought
  years; orientation is self-contradictory (regime "drought", severity 0).
- **Fix:** make one severity authority the source for both. In `droughtSeverityForState`, combine
  the active event magnitude with a bounded, published regime magnitude when
  `state.climate?.regime?.kind === 'drought'` (or call `droughtActiveForState` and derive magnitude
  from whichever source is active), and publish `basis: 'event'|'climate-regime'|'compound'` and
  `eventId`/`band` on `WaterPriorityAdvisory` and `waterService`. Because `wellCapacityMm`,
  `checkIrrigationFeasibility`, `applyIrrigateCompletion`, `fieldDecisionProjection` and both
  tool entry points already call this one function, a single change makes capacity, refusal and
  energy agree. Keep the 1.5× ET factor as the physics authority, but align its drought predicate.
- **Evidence:** source-verified.

## F3 [Medium] No paired well-drought/normal counterfactual

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES:1613`
  and `#COUNTERFACTUAL_SPECS:775`; committed artifact
  `docs/reference/scripted-year-baseline.json` (only `drought-pasture-failure-livestock-farmer`
  at line 629 and `drought-heat-at-bloom-farmer` at line 899).
- **Why:** drought prompts cover yield and pasture, not supply. No `well_drought`/`well_normal`
  lens arms a well right and an irrigated stand under an active drought, so no committed NAV/cash/
  yield delta demonstrates that a refused pass hurts profit. The cash sign is ambiguous once F1 is
  considered (less pumping vs lower yield).
- **Fix:** add two lenses using `LensCounterfactualSpec` with a domestic-well right and irrigated
  stand, arm a drought event in the careful arm, use `metric: 'nav'` plus published cash/yield
  deltas, and require a strictly positive careful-minus-control delta. Regenerate the artifact with
  `scripts/check-reference-year.ts` on the committed seed set (`['2','3','1']`, fallback `'3'`).
- **Evidence:** source-verified + committed-artifact.

## F4 [Medium] Energy readout is drought-blind and missing from field-level views

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries:113` (`get_water_status`
  `projectedEnergyCostCents` 261–307; `settledCostCentsPerMl` 182–187);
  `water-rights.ts#FieldWaterBudgetView:2113–2129`;
  `observe-alerts.ts#fieldDecisionProjection:3843–3882`.
- **Why:** a per-pass energy estimate was added to `get_water_status`, which partially resolves the
  prior "no energy estimate" finding, but it uses the drought-blind energy helper and is absent
  from the field budget view and the `waterService` readout. An agent reading field status only
  cannot cost a pass, and an agent comparing drought/normal sees the same number.
- **Fix:** apply F1's factor to the projection, and add `projectedEnergyKwh`,
  `projectedEnergyCostCents`, `droughtPumpLiftFactor` and `basis: 'advisory-projection'` to
  `FieldWaterBudgetView` (built in `#fieldWaterBudgetView:2173`) and to `waterService`
  (`observe-alerts.ts:3843`), reusing the same helpers so readout and settlement reconcile.
- **Evidence:** source-verified.

## F5 [Low] `checkIrrigationFeasibility` still accepts a caller-supplied severity

- **Where:** `water-rights.ts#IrrigationFeasibilityInput.droughtSeverity:689` and its use at
  line 828 (`clamp(input.droughtSeverity ?? 0, 0, 1)`).
- **Why:** every in-tree caller passes `droughtSeverityForState(state)`
  (`field-work-irrigation-gates.ts:73`, `observe-alerts.ts:3831`, `water-rights.ts:1804`), and no
  tool accepts a caller severity (`WATER_OUTLET_OVERRIDE_KEYS:410–419` includes it), so this is not
  an agent-reachable exploit. But the engine helper can be forked to severity `0` by a direct
  caller, which is weaker than the published override contract.
- **Fix:** resolve severity internally from `state` inside the function (add `state: FarmState` to
  the input and drop the caller field), or brand the argument as `stateDerivedDroughtSeverity`
  and stamp the resolved value onto the returned data so a forged input cannot be hidden. Update
  the three call sites above and the `IrrigationFeasibilityInput` type.
- **Evidence:** source-verified.

## F6 [Low] Status/observation capacity ignores the right's source type

- **Where:** `tools/registry/water.ts:236–240`, `observe-alerts.ts:3810–3818` call
  `wellCapacityMm(well, field.acres, severity)` with the default `sourceType = 'well'`; compare
  `water-rights.ts:829` and `:1805` which pass `right.sourceType`, and
  `water-rights.ts#fieldWaterBudgetView:2208–2223` which uses the right's source type correctly.
- **Why:** for a `surface` or `reclaimed` right the readout publishes the well-style 25%/10% cut
  while the gate applies the surface reliability cutoff (to 0). Out of the domestic-well persona
  but a genuine readout/settlement disagreement.
- **Fix:** pass the held right's `sourceType` in both places (resolve via `ensureFieldWater` or the
  `WR-${field.id}` right already looked up), and add a parity assertion in the existing water
  observation tests that status capacity matches a 1 mm feasibility probe.
- **Evidence:** source-verified.

## F7 [Low] Severity clamp hides event band/id and authority basis

- **Where:** `events.ts#eventSeverityMagnitude:444–452` (cap 1),
  `water-rights.ts#droughtSeverityForState:401` (clamp again),
  `#waterPriorityAdvisory:2140–2165` (rounded severity, seniority, curtailment risk, basis only
  `persisted-right`/`no-right`).
- **Why:** compound magnitude above 1 and the event's declared band/id are not published, so an
  agent cannot explain why severity is 1 or whether the basis was an event or a climate regime
  (see F2).
- **Fix:** add `eventId`, `severityBand`, `compoundFactor`, `authority` and `basis` fields to
  `WaterPriorityAdvisory` and `waterService`, populated from the active event/regime; document the
  cap in `lat.md/land-water.md#Water rights`. No scoring constant needs to change.
- **Evidence:** source-verified.

---

## Resolved since prior audit

Verified live in the current checkout (these were the remediation targets; they are not re-listed
as findings):

- **Severity → feasibility wiring is live.** The order gate passes
  `droughtSeverity: droughtSeverityForState(state)` (`field-work-irrigation-gates.ts:73`), the
  observation probe passes state-derived severity (`observe-alerts.ts:3831`), and settlement
  recomputes it (`water-rights.ts:1804`). Readouts `get_water_status` (126), `fieldWaterBudgetView`
  (2203) and `waterPriorityAdvisory` (2152) all call the same authority.
- **Valid-right and capacity checks are live.** `NO_WATER_RIGHT`/`WATER_RIGHT_EXPIRED` with
  `enablingTool: 'buy_water_right'` (`water-rights.ts:1770–1795`), plus acreage, volume, burst,
  saturated and wilting gates (`756–823`), and the failed well/pump asset gate in
  `field-work-irrigation-gates.ts:40–60`. `buy_water_right` refuses a zero-availability source with
  `SOURCE_UNAVAILABLE_DROUGHT` (`water.ts:410–423`).
- **Discharge of clamped passes is live.** `applyIrrigateCompletion` clamps to
  `min(requested, remainingRightMm, remainingCapacityMm)`, posts `IRRIGATION_CAPACITY_CLAMPED` with
  requested vs deliverable mm, charges energy only on `appliedMm`, and returns a noticed,
  non-settling state when deliverability is zero (`water-rights.ts:1814–1854,2072`); over-allocation
  is recorded as a violation rather than silently dropped.
- **New/renamed symbols verified.** `weather.ts#dailyWeather:419`, `weather.ts#weatherYearFor:1707`,
  `agronomy.ts#waterStressKyDiagnostics:205` all exist and are used on the live path.
- **Prior F4 is now partial, not open-as-stated.** `get_water_status` publishes
  `wellCapacityMmAtAcres`, `pumpedTodayMm` and `projectedEnergyCostCents` (advisory); the residual
  is F4 above (drought-blind and missing from field-level views).
- **Prior F3 (caller severity) is mitigated at the tool layer** but not closed in the engine helper
  (F5 above).
- **Prior F5 (severity clamp) remains** (F7 above).

## Verified working (no finding)

- `wellCapacityMm` applies the drought discount through `droughtAvailabilityForSource` →
  `catalog/water.ts#waterSourceDroughtAvailability` (well 25% cut at severity 1) and a condition
  derate (`water-rights.ts:366–384`).
- `checkIrrigationFeasibility` refuses an over-capacity pass with `WELL_CAPACITY_EXCEEDED`,
  `suggestedMm`, `enablingTool: 'irrigate_field'` and three remedies (`824–849`).
- One shared order gate covers `irrigate_field`, `schedule_irrigation` and `schedule_fertigation`.
- Pumping energy is charged once per **delivered** litre, tariff is state-derived, and the bill
  debits `utilities`/`cash` and lowers NAV (`scoring.ts:839,1032`).
- Drought reaches yield through the live ET-deficit/Ky path and the 1.5× ET uplift, with a live
  agent-facing Ky readout (`waterStressKyDiagnostics`).

Runtime note: no tests, CI checks, or fixed-seed dispatcher probe were run per operator
constraint; findings are static source/artifact evidence only.
