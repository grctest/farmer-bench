# Findings and fixes - domestic well

Re-derived from current source at snapshot `4c62961e3`. Historical IDs `DW-01` and `DW-02` are preserved; all other IDs are new in this pass. No finding below relies on an earlier report for its status.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 4 |
| Medium | 7 |
| Low | 9 |

**Evidence classes:** source-verified unless stated. Committed artifacts (`water.json`, `parcels.json`, `equipment.json`, `modes.json`) are read as data. Nothing is runtime-probed.

---

## DW-01

**High - free implicit 25 ML well bypasses the priced domestic well** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#ensureFieldWater`, `#defaultRight`, `#defaultWell`, `#defaultWellCapacityLpm`, `#parcelSupportsIrrigation`; persisted by `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`; opening field from `src/farmbench/engine/scenario.ts#buildStartingState` and `src/farmbench/catalog/data/parcels.json` (`home_place_40` has `home_yard`).
- **Why:** a successful `irrigate_field` (or `schedule_irrigation`) call on `F-001` with no purchase persists a right `WR-F-001` (25 ML, `sourceType: 'well'`, no `expiresYearIndex`) and a well `WELL-F-001` with `capacityLpm = min(3_000, 25_000_000 / (365 x 1_440)) = 47.5647`, efficiency 0.65, 1.8 kWh/ML and condition 100. It also adds 40,000 cents of NAV through `scoring.ts#waterRightCapitalCents`. The historical report claimed a 3,000 LPM well; current source right-derives the capacity, so "outclasses" is true on price, perpetuity and low-flow needs but not on peak flow: the free well moves ~10.27 ML (63 mm on 40 ac) over a 150-day season, while the paid well persists 138 LPM and can move the full 25 ML (154 mm on 40 ac) in ~126 days.
- **Fix:** stop creating rights in the irrigation order path (`ensureFieldWater` should only *read* a persisted right and return `undefined` otherwise, or the gate should require a purchased/catalog right). If a legacy farmstead well is intended, model it explicitly as a small, expiring, non-NAV-bearing entitlement with a status notice, not as a full 25 ML right silently minted by the first order.
- **Positive regression:** on a fresh `home_place_40` with no purchase, `irrigate_field` returns `NO_WATER_RIGHT` and `state.water` stays empty (no right, no well, NAV unchanged).
- **Negative regression:** after `buy_water_right {sourceId: 'domestic_well'}`, the same call persists `WR-F-001` (25 ML) and `WELL-F-001` (138 LPM) and the completed pass settles water and energy.

## DW-02

**Medium - capacity downgrade allowed by default and its switch is hidden** [source-verified]

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (`buy_water_right` branch: `capacityRegression && input['allowCapacityRegression'] === false`), `#parityWellCapacityLpm`; `src/farmbench/tools/registry.ts#mutationToolArgKeys`.
- **Why:** an absent `allowCapacityRegression` permits a lower-capacity purchase (warning only); only an explicit `false` refuses. Since the provider schema does not include `allowCapacityRegression`, a provider-driven agent can neither discover the switch nor reliably pass it: the guard is effectively default-open and undiscoverable. `parityWellCapacityLpm` also treats the existing well as the baseline, so replacing a 420 LPM surface well with the 138 LPM domestic well passes by default.
- **Fix:** make the guard opt-in (`capacityRegression && input['allowCapacityRegression'] !== true` refuses), and expose `allowCapacityRegression` on the provider surface (hand-written schema or a `REQUIRED_TOOL_ARGS`-style addition) with the prior/capacity values in the refusal.
- **Positive regression:** with a 420 LPM well, buying `domestic_well` without the flag returns `VALIDATION_ERROR` naming `priorCapacityLpm: 420`, `capacityLpm: 138` and `enablingArg: 'allowCapacityRegression'`.
- **Negative regression:** with `allowCapacityRegression: true` the purchase succeeds, persists 138 LPM, and returns the regression warning.

## DW-03

**High - generated provider schemas strip the functional arguments of four water tools** [source-verified]

- **Where:** `src/farmbench/tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`, `#readToolArgKeys`, `#withRequiredArgs`; tool definitions in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`set_variable_irrigation` order 146, `schedule_irrigation` 146.5, `schedule_fertigation` 147) and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`inspect_pivot` 15.16).
- **Why:** a generated schema keeps only arguments whose words appear in the tool's description/name/action (mutations) or in the read allowlist/described ids (reads). The descriptions do not name the handler keys, and `inspect_pivot` is classified as a read by its `inspect_` prefix:
  - `schedule_irrigation` -> provider properties `{action}` only (`field_id`/`fieldId` and `mm` stripped; `mm` can never survive `argWords` because it is two characters).
  - `set_variable_irrigation` -> `{action}` only (`rates`, `field_id`, `vri` stripped).
  - `schedule_fertigation` -> `{action, field_id}` only (`mm`, `productId`, `rateLbPerAcre` stripped).
  - `inspect_pivot` -> `{cursor, from_day, limit, to_day, year_index}` only (`field_id`, `uniformity_pct`, `service` stripped).
  The handlers read these keys (`registry-work-orders.ts#createIrrigateWorkOrder`, `variable-irrigation.ts#setVariableIrrigation`, `field-work.ts` inspect branch), and dispatch validation uses the same narrowed schema for reads / the broad domain schema for mutations. The read case rejects the useful args outright; the mutation case accepts them only if a model emits keys the schema never showed it.
- **Fix:** give these four tools hand-written closed schemas through `schemaWithExtraArgs` (as `irrigate_field` and `manage_water_ops` already do), or name the arguments in their descriptions and add them to `REQUIRED_TOOL_ARGS` so `withRequiredArgs` re-adds them. For `inspect_pivot`, declare a hand-written schema rather than relying on the read-tool narrowing.
- **Positive regression:** `exportToolSchemas()` for `schedule_irrigation` includes `field_id` and `mm`; a dispatch of `{field_id, mm}` reaches `sensorIrrigationAdvice` and books an order. Same for `set_variable_irrigation {field_id, rates}` and `inspect_pivot {field_id}`.
- **Negative regression:** an unknown key on those tools is still rejected; `get_water_status`'s narrowed read schema is unchanged.

## DW-04

**High - irrigation work needs the $120,000 pivot machine; without one the order is queued, not refused** [source-verified]

- **Where:** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (queue fallback `if (machineIds.length > 0)`), `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (`irrigate_run`/`winterise_irrigation` branch), `src/farmbench/catalog/data/equipment.json` (`irrigation_pivot`: 12,000,000 cents, T2, lead 28 days, the only row with `irrigate_run`), `src/farmbench/engine/scenario.ts#buildStartingState` (starting fleet has no pivot).
- **Why:** `irrigate_field` calls `maybeActivateCropWorkOrder(..., {requireRunnable: true})`. With no machine or operator supplied, `bindRunnableCropWorkOrder` tries every owned machine; each tractor is refused by `machineCapabilityVerdict` with `IMPLEMENT_INCOMPATIBLE`; because at least one machine exists, the order is then queued with `queuedReason: 'phase_capacity'`. The scheduler's `capableMachineIds(order)` is empty forever, so the order never dispatches and the agent is told a false reason. The real enabling action (buy an `irrigation_pivot`, which costs more than the opening cash and is T2-gated) is never named.
- **Fix:** in `bindRunnableCropWorkOrder`, when no free machine is capable of the operation, return `NO_CAPABLE_EQUIPMENT` with `enablingTool: 'buy_machine'` (and the required capability) instead of falling into the phase-capacity queue. Keep the queue only when a capable machine exists but is busy.
- **Positive regression:** on day 1 with the opening fleet, `irrigate_field` returns `NO_CAPABLE_EQUIPMENT` naming `irrigation_pivot`/`buy_machine`; after buying a pivot it dispatches.
- **Negative regression:** a busy but capable pivot still queues with `phase_capacity`.

## DW-05

**High - a water-round chore suppresses the annual right reset** [source-verified]

- **Where:** `src/farmbench/engine/water-operations.ts#recordWateringRound` (writes `lastIrrigationYearIndex`/`lastIrrigationDay`), `src/farmbench/engine/water-rights.ts#normalizeWater` (reset gated on `lastIrrigationYearIndex === yearIndex && lastIrrigationDay !== undefined`), `src/farmbench/tools/registry/labor.ts#applyChoreEffect` (`water_round`/`water_rounds`).
- **Why:** after a year-0 exhaustion, a year-1 `water_round` chore stamps the marker without resetting `usedMl`. Every later `normalizeWater` in year 1 returns early, so the right stays exhausted; even `buy_water_right` carries `min(priorRight.usedMl, annualLimitMl)` forward and cannot clear it. The field is silently locked out for the rest of the year. `assertWater` does not fail because `usedMl` equals the limit.
- **Fix:** `recordWateringRound` must not write the annual-reset marker. Either drop those two fields from its event write, or run the same annual reset that `normalizeWater` performs before stamping (and share one helper). A year-boundary tick reset would remove the laziness entirely.
- **Positive regression:** exhaust 25 ML in year 0, run a water-round chore on year 1 day 5, then irrigate: the right resets and the pass succeeds.
- **Negative regression:** a water round in the same year does not reset `usedMl` mid-year.

## DW-06

**Medium - a paid term lasts one crop year longer than purchased** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#acquireWaterRight` (`expiresYearIndex: yearIndex + Math.max(1, years)`), `#ensureFieldWater` (`expiresYearIndex < yearIndex`), `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (`rightExpired` uses `<`), `src/farmbench/engine/scoring.ts#waterRightCapitalCents` (same `<`).
- **Why:** all readers treat `expiresYearIndex` as the last valid year, not the first invalid one. A `years = 1` right bought in year 0 has `expiresYearIndex = 1` and remains usable and NAV-valued through all of year 1; `years = 10` spans 11 seasons. The purchase is priced linearly per `years`, so the extra season is free. All readers agree with each other, so this is a term-semantics defect rather than an internal inconsistency.
- **Fix:** pick one meaning and apply it everywhere. To match "years paid", keep the field as an exclusive expiry and change the comparison to `expiresYearIndex <= yearIndex` (or rename it `lastValidYearIndex` and write `yearIndex + years - 1`). Update `ensureFieldWater`, `fieldDecisionProjection` and `waterRightCapitalCents` together.
- **Positive regression:** buy 1 year in year 0, advance the clock to year 1: the right is expired (`WATER_RIGHT_EXPIRED`) and excluded from NAV.
- **Negative regression:** a 2-year right remains valid through year 1.

## DW-07

**Medium - stage weight (and VRI) inflate infiltrated depth beyond pumped volume** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (`deliveryFactor = stageWeight x uniformityFactor x setback.efficacyFactor`; `effectiveMm` added to `soil.waterMm`), `#irrigationStageWeight`, `#IRRIGATION_STAGE_WEIGHTS`; `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`.
- **Why:** permit use (`usedMl`), energy and the meter are computed from `appliedMm`, but the soil receives `appliedMm x stageWeight x ...`. At corn flowering (1.5) 10 mm pumped becomes 15 mm infiltrated; a 1.5 VRI zone factor compounds to 22.5 mm. In a deficit soil the extra water is retained; the `IRRIGATION_OVERAPPLICATION` notice fires only when field capacity rejects it. This is a physical-water mint even though the cash meter is honest.
- **Fix:** stop using the stage weight as a volume multiplier. Apply it to the stage-specific yield/quality valuation (or the ET-deficit target), or clamp `effectiveMm` to `appliedMm`. Keep VRI as a distribution (weighted mean <= applied) rather than an amplifier.
- **Positive regression:** 10 mm pumped at corn flowering raises soil water by at most 10 mm and still earns the stage-specific yield response.
- **Negative regression:** a 0.5 seedling weight still reduces the retained depth (or the valuation) as documented.

## DW-08

**Medium - an unmetered pivot reads as perfect uniformity; the meter write is unreachable** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#pivotUniformityFactor` (`undefined -> factor 1`), `src/farmbench/tools/registry/field-work.ts` (`inspect_pivot`), `src/farmbench/engine/machinery-system.ts` (calibration-driven uniformity reduction).
- **Why:** with no tracked uniformity, delivered depth is full - an optimistic unknown presented as a measurement. The only manual way to record a metered reading is `inspect_pivot`, whose arguments are stripped by the provider schema (DW-03), so uniformity can only fall through machinery wear after real passes. An agent cannot walk the pivot and report 70%.
- **Fix:** return an explicit `unmetered` marker with a conservative default (or require a meter for factor 1), and make `inspect_pivot` callable. Do not let a caller-supplied number silently become the persisted settlement authority without a meter/service prerequisite.
- **Positive regression:** a fresh pivot with no meter publishes `unmetered` and a documented baseline factor; an inspected pivot can record a real 70% reading.
- **Negative regression:** a serviced 95% pivot keeps factor 1.

## DW-09

**Medium - `test_well` charges $250 for no durable improvement** [source-verified]

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (`test_well`), `src/farmbench/engine/state/water-state.ts#WellCapacityState.lastTestYearIndex/lastTestDay`; no writer lowers `water.wells[].condition`.
- **Why:** condition starts at 100, is capped at 100, and nothing in the engine ever decreases it for `water.wells` (the pivot machine's condition is a different record). `test_well` still takes 25,000 cents and writes `condition = min(100, condition + 5)`, which is a no-op at 100, plus a test date that no reader consumes. It is a pure cash sink with an advertised benefit that cannot materialize.
- **Fix:** refuse with `ALREADY_CONTAINED` when `condition >= 100`, or add a real Night degradation path (and then consume `lastTestYearIndex/Day` in capacity/advice). Until then, do not charge for a no-op.
- **Positive regression:** `test_well` on a 100-condition well returns `ALREADY_CONTAINED` and posts no cash.
- **Negative regression:** after a real condition drop, the test posts 25,000 and raises condition.

## DW-10

**Medium - the well cut sees drought events but not a drought climate regime** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (event only) vs `src/farmbench/engine/events.ts#droughtActiveForState` (event or `climate.regime.kind === 'drought'`); `src/farmbench/engine/agronomy.ts` uses the latter for ET and rain suppression.
- **Why:** under a drought regime with no declared drought event, agronomy raises `et0` by 1.5x and suppresses rain, but `wellCapacityMm` applies no cut and `get_water_status` reports `droughtSeverity: 0`. The physical drought is visible to the crop but not to the water source.
- **Fix:** derive one severity from both authorities (for example a bounded regime contribution when `droughtActiveForState` is true but no event is active), or explicitly document that a regime is not a curtailment and stop treating it as drought in the ET path. The current split is the inconsistency.
- **Positive regression:** a drought regime with no event produces a nonzero well cut and `get_water_status.droughtSeverity > 0`.
- **Negative regression:** a neutral regime and no event keep the cut at zero.

## DW-11

**Medium - burst-spill containment has no live caller** [source-verified]

- **Where:** `src/farmbench/engine/water-operations.ts#burstSpillOutcome`, `#clearBurstWithSpillContainment`, `#applyBurstSpillContainmentIfEnabled`, `#burstSpillContainmentView`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` has no containment action.
- **Why:** `repair_burst_pipe` clears the stamp through `clearBurstFromField` and never records a spill. Nothing calls the containment function, so the spill record, the 8,000-cent cleanup, the reportable notice and the soil-water credit can never be written, and the `burstSpillContainment` view in `waterSystemStatus` is always empty. Per the audit rule, a helper with no live caller is not an implemented loop.
- **Fix:** expose a `manage_water_ops` action (for example `contain_spill`) that calls `applyBurstSpillContainmentIfEnabled` with an explicit flag, or have `repair_burst_pipe` offer/perform containment when enabled. Publish the view through the action's result.
- **Positive regression:** a burst field plus the containment action writes one spill record, posts 8,000, credits bounded soil water, and populates the view.
- **Negative regression:** plain repair still clears the stamp for free after Night posted, and a replay cannot double-charge.

## DW-12

**Low - catalog-to-engine mapping drops reliability and the reclaimed curve is unreachable** [source-verified]

- **Where:** `src/farmbench/catalog/water.ts#waterSourceDroughtAvailability`; `src/farmbench/engine/water-rights.ts#WaterSourceLike`, `#catalogWaterSourceForType`, `#droughtAvailabilityForSource`; `src/farmbench/tools/registry/water.ts#sourceToEngine`.
- **Why:** `WaterSourceLike` carries id, sourceType, maxFlowLpm, annualLimitMl, energyKwhPerMl and energyCostCentsPerKwh; `sourceToEngine` drops `reliability_pct` (and name/provenance), so `acquireWaterRight` cannot derive reliable capacity - the registry passes `capacityLpm` separately. There is no `reclaimed` row in `water.json`, so the documented 10% reclaimed cut cannot be selected; if a reclaimed right existed in state, `catalogWaterSourceForType('reclaimed')` returns undefined and the fallback applies the *well* 25% cut, contrary to the documented 10%.
- **Fix:** add `reliabilityPct` to `WaterSourceLike` (or accept reliable capacity as an explicit engine input) and add a reclaimed catalog row or an explicit reclaimed branch in `droughtAvailabilityForSource` that does not depend on a catalog row.
- **Positive regression:** a reclaimed right at severity 1 retains 90% availability.
- **Negative regression:** the domestic well still retains 75%.

## DW-13

**Low - compact status hides limit/source/expiry, ignores curtailment, and mis-uses the well curve** [source-verified]

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (`get_status` branch: `rights[]`, `fields[].wellCapacityMmAtAcres`, `plannedMm`/`plannedAcres`); `src/farmbench/engine/water-rights.ts#remainingMlForRight`, `#wellCapacityMm` (default `sourceType = 'well'`), `#allocatedMlForRight`, `#curtailmentShareForRight`; `allocationMl`/`curtailmentPct` have no writer in `src/`.
- **Why:** `rights[].remainingLitres` is `max(0, annualLimitMl - usedMl) x 1e6`, ignoring `allocationMl` and `curtailmentPct`, while `fieldWaterBudgetView` uses `remainingMlForRight` - two different answers. `fields[].wellCapacityMmAtAcres` calls `wellCapacityMm` without the right's source type, so a surface right under drought is shown the well curve (the settlement path does pass `right.sourceType`). `plannedMm`/`plannedAcres` are read by the handler but absent from the provider schema, so `projectedEnergyCostCents` is unreachable.
- **Fix:** publish `remainingMlForRight` plus `annualLimitMl`, `sourceType` and `expiresYearIndex` in the compact row; pass the held right's source type to `wellCapacityMm`; either add `plannedMm`/`plannedAcres` to the provider schema or remove the dead projection.
- **Positive regression:** a curtailed surface right shows the same remaining volume and capacity in `get_water_status` as in settlement.
- **Negative regression:** an uncurtailed domestic well shows 25 ML remaining at no drought.

## DW-14

**Low - water-right NAV is flat per acre with no sale outlet** [source-verified]

- **Where:** `src/farmbench/engine/scoring.ts#waterRightCapitalCents`, `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE` (1,000), `#NAV_BUCKET_BASES` (`waterRights: 'basis'`), `#FORCED_LIQUIDATION_HAIRCUTS` (0.7); no water-right sale tool in `src/`.
- **Why:** a 25 ML domestic well, an 80 ML surface right, a 1-year and a 10-year right on the same acres all mark identically at 1,000 cents/acre. The purchase posts 117,500 cents to the `land` ledger asset but NAV recognizes 40,000. No outlet can sell the right, so the residual is realized only by terminal settlement on the forced basis.
- **Fix:** derive the residual from at least the remaining term and annual limit (bounded, documented), or add a sell/retire outlet if liquidity is intended. Reconcile the `land` ledger balance with the published NAV bucket or use a dedicated water-right account.
- **Positive regression:** a 10-year domestic right marks higher than a 1-year right, and an expired right marks zero.
- **Negative regression:** a right with no term field keeps the documented flat estimate.

## DW-15

**Low - `fieldWaterBudgetView` omits the right's expiry/term** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#FieldWaterBudgetView`, `#fieldWaterBudgetView`.
- **Why:** the view publishes rights/used/remaining/capacity/drought/window/winterisation/priority but not `expiresYearIndex` or remaining years, even though `waterService.expiresYearIndex` and the raw right carry it. A field-row reader cannot see the deadline that will block irrigation.
- **Fix:** add `expiresYearIndex` and `yearsRemaining` (or a deadline status) to the view and its projection.
- **Positive regression:** an expiring right shows a deadline on the field row; **negative:** a fresh right shows none.

## DW-16

**Low - `setDrainageBlocked` reports a block without writing it** [source-verified]

- **Where:** `src/farmbench/engine/water-operations.ts#setDrainageBlocked`; `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (block/unblock branch writes through `src/farmbench/engine/tile-drainage.ts#setOutletBlocked`).
- **Why:** the engine helper validates the field and returns `{ok: true, state, data: {outletBlocked: blocked}}` with `state` unchanged. The registry compensates, but any other caller of the helper would report success without blocking. The name promises a write it does not do.
- **Fix:** make `setDrainageBlocked` delegate to `setOutletBlocked` on the matched field (single writer), or rename it to a validator and drop the `outletBlocked` claim.
- **Positive regression:** calling the engine helper directly changes `field.drainage.outletBlocked`.
- **Negative regression:** an unknown field still returns `UNKNOWN_FIELD` with unchanged state.

## DW-17

**Low - source/parcel compatibility is ungated; ignored `acres` can reject; classification args hidden** [source-verified]

- **Where:** `src/farmbench/tools/registry/water.ts#waterToolEntries` (`buy_water_right` acres validation before echoing; no `parcelSupportsIrrigation` check; `set_field_setbacks` waterClass/buffer reads); `src/farmbench/engine/water-operations.ts#servicePivot` (`parcelSupportsIrrigation` fallback).
- **Why:** any catalog source can be bought for any field (a domestic well for a field with no well/pivot), while the parcel-feature gate applies only to the implicit legacy right. The ignored `acres` argument can still fail the call (`acres > field.acres`), which is friction from an argument that changes nothing. `servicePivot` allows a $60 service on a parcel with no right or well because of the `parcelSupportsIrrigation` fallback, which manufactures a `pivotUniformityPct` marker and with it winterisation/burst exposure - contradicting its own comment about not manufacturing irrigation state. `waterClass`/`permanentVegetatedBufferFt` are consumed but not provider-visible.
- **Fix:** validate only arguments that are used (or echo `acres` without rejecting), gate a source against parcel capabilities with an explicit override, drop the `parcelSupportsIrrigation` fallback from `servicePivot` (require a right/pivot marker or charge an install path), and expose the classification arguments in a hand-written schema.
- **Positive regression:** a domestic well cannot be bought on a field with no well/pivot unless an explicit override is passed; `buy_water_right` with an out-of-range `acres` still succeeds because acres is ignored.
- **Negative regression:** a home-yard field can still buy the domestic well, and the pivot service on a field with a real right still works.

## DW-18

**Low - entry drift: description and duplicate winterisation entries** [source-verified]

- **Where:** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`irrigate_field` description: "otherwise the order stays proposed"; `winterise_irrigation` entry); `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (`action=winterise`); `src/farmbench/engine/machinery-system.ts` (`IRRIGATION_UNCALIBRATED` notice names `recalibrate_equipment`).
- **Why:** with `requireRunnable: true`, an order without machine/operator is auto-bound or queued, not left `proposed`. Winterisation is reachable through two provider entries that share `createWinteriseIrrigationWorkOrder`, but only `manage_water_ops`' hand-written schema can pass `machine_id`/`operator_id`; the standalone tool always takes the direct-complete path. The uncalibrated-pivot notice points at `recalibrate_equipment`, which is not a registered tool (the registered recovery is `calibrate_equipment` kind `irrigation`), so the named fix cannot be found by name.
- **Fix:** correct the description, name the registered `calibrate_equipment` in the notice, and either keep one provider entry or give both the same hand-written schema and document the alias.
- **Positive regression:** the description matches the returned `workOrderStatus`; the uncalibrated notice resolves to a registered tool; a machine/operator winterise through either name activates rather than completes.
- **Negative regression:** the direct path still stamps and charges once.

## DW-19

**Low - frost eligibility/outcome use different weather than the kill gate; agronomy duplicates the guard predicate** [source-verified]

- **Where:** `src/farmbench/engine/water-rights.ts#frostGuardActiveOn`; `src/farmbench/engine/agronomy.ts` inline guard comparisons (around lines 1865 and 2110); `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (frost branch: caller `forecastMinC` or regional `dailyWeather`); `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` (regional `dailyWeather`); `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (field-local `weatherForField`).
- **Why:** the $180 arm is justified and resolved on regional weather while the frost kill it protects against is evaluated on field-local weather (microclimate frost pocket). A caller can also supply `forecastMinC`, which only affects eligibility. The canonical `frostGuardActiveOn` exists but agronomy keeps two inline `guard === now - 1` copies, exactly the drift the helper was meant to prevent.
- **Fix:** use `frostGuardActiveOn` in agronomy; derive eligibility and the Night outcome from `weatherForField` for the target field; ignore the caller forecast for eligibility (or label it advisory).
- **Positive regression:** a field with a frost-pocket forecast below the threshold can arm protection even when the regional night is warm, and the guard's survival factor is applied by the same predicate everywhere.
- **Negative regression:** a warm field with no frost cannot arm.

## DW-20

**Low - per-field `waterBudget` is farm-wide** [source-verified]

- **Where:** `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (`waterBudget` block sums `state.water.rights` and `state.water.wells` and reads farm `lastIrrigation*`).
- **Why:** the projection is attached to each field, but the budget is the whole farm's: with two fields, a field with no right reports the other field's 25 ML and well capacity. The field-scoped `waterService` block immediately below gives a different answer. The sibling `w3-read-tools.ts#waterBudgetFor` is explicitly labelled farm-level; this one is not.
- **Fix:** filter rights/wells to `WR-<field.id>`/`WELL-<field.id>` (or reuse `fieldWaterBudgetView`) and label any farm-level totals as such.
- **Positive regression:** a second field with no right shows `rightsMl: 0` and `wellCapacityLpm: 0`; **negative:** the first field still shows its own 25 ML/138 LPM.
