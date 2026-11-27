# Findings and fixes — irrigation-winterisation farmer

Severity-ranked. Each finding cites exact source symbols; fixes are file/symbol-level. All mechanics below were verified from current source; no claim relies on the prior audit folder.

## Medium — `servicePivot` is not a winterisation action

`servicePivot` (`src/farmbench/engine/water-operations.ts#servicePivot:504-538`) only charges `PIVOT_SERVICE_COST_CENTS` and raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN`; it never writes `winterisedYearIndex`/`winterisedDay`. An agent following the prompt's "close-out action = servicePivot" pays for uniformity and still bursts. The real action is `winterise_irrigation` (`tools/registry/field-work.ts:221`) → `createWinteriseIrrigationWorkOrder` (`tools/registry-work-orders.ts:1859`) → `applyWinteriseCompletion` (`engine/water-rights.ts:841`).
**Fix:** add a `winterise` sub-action to `waterOpsToolEntries` delegating to `createWinteriseIrrigationWorkOrder`, or state explicitly in the `manage_water_ops` tool description that servicePivot does not winterise.

## Medium — no direct winterisation counterfactual

`runner/lifecycle-drivers-environmental.ts:979-985` publishes `irrigation-winterisation-farmer` as a `soilLens` on `soil.waterMm + N`, not on burst cost or the 21-day irrigation outage. The paired arms therefore do not price the mechanic under audit.
**Fix:** register a priced lens whose careful arm calls `winterise_irrigation` and whose neglect arm forces an overdue cold-snap Night, reading `nav`/`cash`; keep the proxy only as a secondary signal.

## Low — stale profitability prose vs committed artifact

`lat.md/agent-readiness.md:89` claims seed 3 profitable (+1,315,119 cents); `docs/reference/scripted-year-baseline.json` records −13,077,812 cents for seed 3 and `profitable:false` on all seeds 1–3. Profit claims sourced from prose are unreliable.
**Fix:** regenerate/update the `lat.md` figure from `scripts/check-reference-year.ts` output; do not hand-edit the reference artifact.

## Low — duplicated cold-snap predicate

`agronomy-field-weather.ts:222` uses `frost || localWeather.tMinC < 0` while `observe-views.ts#winterisationFreezeForecast:1285-1306` re-implements the forecast. Divergence would show "safe" while bursting.
**Fix:** export `winterisationColdSnap(frost, tMinC)` from `engine/water-rights.ts` and call it from both sites.

## Low — untyped burst stamps in observation/status

`observe-views.ts:523-527` and `registry/infrastructure.ts:522-527,557-562` cast fields to read `burstUntilDay`/`burstCostPosted`. `water-rights.ts#PersistedFieldState` (`:35-38`) already declares them, so the casts are avoidable.
**Fix:** import/use the typed field shape in both files.

## Low — no wait-out guidance on repair

`repair_burst_pipe` (`registry/infrastructure.ts:542-636`) can bill an already-expired stamp without telling the agent `burstUntilDay`/days remaining, even though `burstActive` would be false.
**Fix:** add `burstUntilDay` and `daysRemaining` to the tool result data.

## Non-findings (verified working)

Deadline/status (`water-rights.ts#winterisationStatus`, R-verified), priced close-out with no-machine path (`registry-work-orders.ts#createWinteriseIrrigationWorkOrder`), deterministic Night burst (`agronomy-field-weather.ts:199-248`), stamped lock (`agronomy.ts:1583-1596`), ledger settlement (`agronomy-charges.ts#settleAgronomyCharges`), physical irrigation gate (`water-rights.ts#pipeBurstIrrigationGate` at `:373` and `:1094`), repair (`registry/infrastructure.ts#repair_burst_pipe`), and observation (`observe-views.ts:1584-1601`) are all live and functional in current source.
