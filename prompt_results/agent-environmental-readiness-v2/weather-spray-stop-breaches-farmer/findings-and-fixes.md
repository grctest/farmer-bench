# Findings and fixes — weather-spray-stop-breaches farmer

Severity-ranked, source-first; prior folder claims were not reused.

## Medium — no live mid-job stop action

`spray-ticket-terms.ts#sprayStopBreach:241-258` is evaluated only in `crop-operations.ts#completeSprayWorkOrder:863-872`, i.e. after the job has been worked through. There is no `pause_spray`/`resume_spray` tool, so an agent that sees rain or wind mid-job cannot halt; it can only decline to complete the order.
**Fix:** add a spray weather pause in `engine/scheduler/work-orders.ts` and a tool action in `tools/registry/field-work.ts`, reusing the weather-pause auto-resume rule in `engine/engine-support.ts#autoResumeAllowed`.

## Medium — no post-spray rain washoff

`application-constraints.ts#rainfastMet:136-143` gates only *pre-application* dry hours (`:362`, `:1321`). `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:6-31` has no rain term, and `spray-ticket-terms.ts#sprayTicketReworkHours:201` covers vague tickets, not rain. Post-spray rain never revokes efficacy or forces rework.
**Fix:** read seeded precipitation after the last spray in `sprayEfficacyForField` and reduce efficacy below the label's rainfast window, with a bounded rework requirement.

## Medium — breach penalty is binary

`priceSprayStopBreach:312-317` always returns `SPRAY_STOP_COST_HOURS` regardless of how far wind/precip exceed the cutoff; `crop-operations.ts:873-875` multiplies by a constant hourly rate.
**Fix:** scale `stopCostHours` by exceedance with a published cap.

## Low — drift geometry not exposed to the agent

`weather.ts#driftDepositionFactor:1340` and `fieldLocationFromId` are deterministic but the status tool does not publish the downwind target or setback distance, so an agent cannot tell why a ticket is risky.
**Fix:** add `driftSetbackM`, `windMs` and `downwindTarget` to the spray-stop status data (`tools/registry/observability.ts:2525`).

## Low — counterfactual prices yield only

`runner/lifecycle-drivers-environmental.ts:986-992` uses a `cropLens` on yield; the cash penalty path is not part of the published lens.
**Fix:** add a NAV/cash lens for stop obedience vs breach.

## Non-findings (verified working)

Field-weather stop derivation (`#weatherForSprayStop`), real cutoff comparison (`#sprayStopBreach`, R-verified), violation + complaint + cash penalty (`#priceSprayStopBreach`, `crop-operations.ts:873-929`), ticket-precision drift modifier (`#applySprayTicketDriftTerm`), physical deposition (`weather.ts#driftDepositionFactor`, `crop-operations.ts:685-703`), and spray-loop wiring (`crop-operations.ts#completeSprayWorkOrder`, `crop-interventions.ts:294`) are all live.
