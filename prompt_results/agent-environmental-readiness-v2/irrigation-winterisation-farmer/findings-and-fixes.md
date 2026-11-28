# Findings and fixes — irrigation-winterisation farmer (re-run)

Severity-ranked. Every mechanic was re-read against current source; nothing was carried over from the prior folder without re-verification. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — `servicePivot` is not a winterisation action [source-verified]

`water-operations.ts#servicePivot` (504-538) only charges `PIVOT_SERVICE_COST_CENTS` and raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN`; it never writes `winterisedYearIndex`/`winterisedDay`. An agent following the prompt's "close-out = servicePivot" pays for uniformity and still bursts. The real path is `winterise_irrigation` → `createWinteriseIrrigationWorkOrder` (`registry-work-orders.ts:1859`) → `applyWinteriseCompletion` (`water-rights.ts:841`).
**Fix:** add a `winterise` action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`, or state in the `manage_water_ops` description that `servicePivot` does not winterise.

## Medium — no direct winterisation counterfactual [source-verified]

`runner/lifecycle-drivers-environmental.ts:979-985` publishes `irrigation-winterisation-farmer` as a `soilLens` on `soil.waterMm + N`, not on burst cost or the 21-day outage. The paired arms do not price the mechanic under audit.
**Fix:** register a priced lens whose careful arm calls `winterise_irrigation` and whose neglect arm forces an overdue cold-snap Night, reading `nav`/`cash`; keep the proxy as secondary evidence.

## Low — duplicated cold-snap predicate [source-verified]

`agronomy-field-weather.ts:222` uses `frost || localWeather.tMinC < 0`; `observe-views.ts#winterisationFreezeForecast:1317` re-implements `frostActive || forecastMinC < 0`. Divergence could show "safe" while the Night burst fires.
**Fix:** export `winterisationColdSnap(frost, tMinC)` from `water-rights.ts` and call it from both sites.

## Low — untyped burst cost marker in observation/status [source-verified]

`burstUntilDay` is now typed on field state (`engine/state/field-state.ts:271`), which resolves half of the prior finding. `burstCostPosted` is still read via local casts in `tools/registry/infrastructure.ts` (~557-582).
**Fix:** add `burstCostPosted?: boolean` to the typed field state and remove the casts.

## Low — no wait-out guidance on repair [source-verified]

`repair_burst_pipe` (`registry/infrastructure.ts:542-636`) can bill an already-expired stamp without telling the agent `burstUntilDay`/days remaining, even when `burstActive` is false.
**Fix:** add `burstUntilDay` and `daysRemaining` to the tool result data.

## Non-findings (verified working)

Deadline/status (`water-rights.ts#winterisationStatus`), priced close-out with a no-machine path (`createWinteriseIrrigationWorkOrder`), deterministic Night burst (`agronomy-field-weather.ts:199-248`), stamped lock (`agronomy.ts`), ledger settlement (`agronomy-charges.ts#settleAgronomyCharges`), physical irrigation gates (`water-rights.ts:373` and `:1094`), repair (`registry/infrastructure.ts`), and observation (`observe-views.ts:1619-1635`) are all live. **[source-verified]**

## Previously reported, now resolved

- **Stale profitability prose — RESOLVED.** `lat.md/agent-readiness.md:89` now states all seeds are unprofitable (seed 3 −13,077,812 cents), matching `docs/reference/scripted-year-baseline.json`. The claimed +1,315,119-cent figure no longer appears. **[committed-artifact]**
- **Untyped burst stamps — PARTIALLY RESOLVED.** `burstUntilDay` is now declared in `engine/state/field-state.ts:271`; only the `burstCostPosted` cast remains (retained as a Low finding above). **[source-verified]**

**Current finding count: 5** (2 Medium, 3 Low).
