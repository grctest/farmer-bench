# Findings and fixes — irrigation-winterisation farmer (current-source re-run)

Severity-ranked. Every mechanic was re-read from current source; nothing carried over without verification. Evidence: **[source-verified]**, **[committed-artifact]**.

## Medium — `servicePivot` is not a winterisation action [source-verified]

`water-operations.ts#servicePivot` (`:504-538`) only charges `PIVOT_SERVICE_COST_CENTS` (6,000, `:30`) and raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN` (`:41`); it never writes `winterisedYearIndex`/`winterisedDay`. An agent following the prompt's "close-out = servicePivot" pays for uniformity and still bursts. The real path is `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859`) → `applyWinteriseCompletion` (`water-rights.ts:841`).
**Fix:** add a `winterise` action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`, or state explicitly in the `manage_water_ops` description that `servicePivot` does not winterise.

## Medium — no direct winterisation counterfactual [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:983-987` publishes `irrigation-winterisation-farmer` as a `soilLens` on `soil.waterMm + N`, not on burst cost or the outage. The paired arms do not price the mechanic under audit.
**Fix:** register a priced lens whose careful arm calls `winterise_irrigation` and whose neglect arm forces an overdue cold-snap Night, reading `nav`/`cash`; keep the soil proxy as secondary evidence.

## Low — duplicated cold-snap predicate [source-verified]

`agronomy-field-weather.ts:222` uses `frost || localWeather.tMinC < 0`; `observe-views.ts:1048` re-implements `input.frostActive || forecastMinC < 0` for `freezeRiskTonight`. Divergence could show "safe" in status while the Night burst still fires.
**Fix:** export `winterisationColdSnap(frost, tMinC)` from `water-rights.ts` and call it from both sites.

## Low — untyped burst cost marker in tool result [source-verified]

`burstUntilDay` is now typed on field state (`state/field-state.ts:271`), resolving half of the prior finding. `burstCostPosted` is still read via a local cast in `tools/registry/infrastructure.ts:580-582`.
**Fix:** add `burstCostPosted?: boolean` to the typed field state and remove the casts.

## Low — no wait-out guidance on repair [source-verified]

`repair_burst_pipe` (`infrastructure.ts:542-636`) reads `burstUntilDay` internally but its `OK` result data (`:625-631`) returns only `fieldId`, `repairCostCents`, `settledFrom`, `chargePosted`, `enablingTool` — no `burstUntilDay` or days remaining, even when the burst has already expired.
**Fix:** add `burstUntilDay` and `daysRemaining` to the tool result data.

## Non-findings (verified working)

Deadline/status (`water-rights.ts#winterisationStatus`, `:677-695`), priced close-out with a no-machine path (`createWinteriseIrrigationWorkOrder`, `:1859`), deterministic Night burst (`agronomy-field-weather.ts:199-248`), stamped lock, ledger settlement (`agronomy-charges.ts#settleAgronomyCharges`), physical irrigation gates (`water-rights.ts:816` and `:1094`), repair (`infrastructure.ts:542-636`), and observation/winterisation status (`observe-views.ts`). **[source-verified]**

## Previously reported, now resolved (still resolved this pass)

- **Stale profitability prose — RESOLVED.** `lat.md/agent-readiness.md:89` states all seeds are unprofitable, matching `docs/reference/scripted-year-baseline.json`; the old +1,315,119-cent claim is absent. **[committed-artifact]**
- **Untyped burst stamps — PARTIALLY RESOLVED.** `burstUntilDay` is declared at `field-state.ts:271`; only the `burstCostPosted` cast remains (retained as a Low finding above). **[source-verified]**

## Fix order

Close-out action → counterfactual lens → cold-snap predicate → typed marker → wait-out guidance.
