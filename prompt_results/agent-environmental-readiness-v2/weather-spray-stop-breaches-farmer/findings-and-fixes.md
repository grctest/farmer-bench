# Findings and fixes — weather-spray-stop-breaches farmer (re-run)

Severity-ranked, source-first; prior-folder claims were not reused. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — no live mid-job stop action [source-verified]

`spray-ticket-terms.ts#sprayStopBreach:241-258` is evaluated only in `crop-operations.ts#completeSprayWorkOrder` (~863-872), after the job has been worked through. A source-wide search finds no `pause_spray`/`resume_spray` tool, so an agent that sees rain or wind mid-job cannot halt; it can only decline to complete the order.
**Fix:** add a spray weather pause in `engine/scheduler/work-orders.ts` and a tool action in `tools/registry/field-work.ts`, reusing the weather-pause auto-resume rule.

## Medium — no post-spray rain washoff [source-verified]

`application-constraints.ts#rainfastMet:136-143` gates only pre-application dry hours (~362, ~1321). `agronomy-spray-efficacy.ts#sprayEfficacyForField:6-31` has no rain term, and `spray-ticket-terms.ts#sprayTicketReworkHours:201` covers vague tickets, not rain. Post-spray rain never revokes efficacy or forces rework.
**Fix:** read seeded precipitation after the last spray in `sprayEfficacyForField` and reduce efficacy below the label's rainfast window, with bounded rework.

## Medium — breach penalty is binary [source-verified]

`priceSprayStopBreach:312-317` always returns `SPRAY_STOP_COST_HOURS` regardless of how far wind/precip exceed the cutoff; `crop-operations.ts` multiplies by a constant hourly rate.
**Fix:** scale `stopCostHours` by exceedance with a published cap.

## Low — drift geometry not exposed to the agent [source-verified]

`weather.ts#driftDepositionFactor:1340` and `fieldLocationFromId` are deterministic, but the status tool (`tools/registry/observability.ts:2565+`) does not publish the downwind target or setback distance, so an agent cannot tell why a ticket is risky.
**Fix:** add `driftSetbackM`, `windMs` and `downwindTarget` to spray-stop status data.

## Low — counterfactual prices yield only [source-verified]

`runner/lifecycle-drivers-environmental.ts:986-992` uses a `cropLens` on yield; the cash penalty path is not part of the published lens.
**Fix:** add a NAV/cash lens for stop obedience vs breach.

## Non-findings (verified working)

Field-weather stop derivation (`#weatherForSprayStop`), real cutoff comparison (`#sprayStopBreach`, runtime-probed), violation + complaint + cash penalty (`#priceSprayStopBreach`, `crop-operations.ts`), ticket-precision drift modifier (`#applySprayTicketDriftTerm`), physical deposition (`weather.ts#driftDepositionFactor`, `crop-operations.ts:685-703`), and spray-loop wiring (`completeSprayWorkOrder`, `crop-interventions.ts:294`) are all live. **[source-verified]**

## Previously reported, now resolved (support item)

- **Status lacked stopRule/breach preview — RESOLVED.** `tools/registry/observability.ts:2574-2575` now returns both `stopRule` and `breach` in the spray-stop status data. (This was a stage-document suggestion, not one of the five formal findings; the distinct drift-geometry gap is retained above.) **[source-verified]**

**Current finding count: 5** (3 Medium, 2 Low).
