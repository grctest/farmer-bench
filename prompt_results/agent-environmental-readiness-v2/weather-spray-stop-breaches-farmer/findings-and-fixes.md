# Findings and fixes — weather-spray-stop-breaches farmer (current-source re-run)

Severity-ranked, source-first; prior-folder claims were not reused. Evidence: **[source-verified]**, **committed-artifact**, **runtime-probed** (earlier cutoff probe, source-reverified).

## Medium — no live mid-job stop action [source-verified]

`spray-ticket-terms.ts#sprayStopBreach:241-258` is evaluated only in `crop-operations.ts#completeSprayWorkOrder` (~`:863-872`), after the job has been worked through. A source-wide search finds no `pause_spray`/`resume_spray` tool (only `get_spray_stop_status` at `observability.ts:2521`). An agent that sees rain or wind mid-job cannot halt the work order; it can only decline to complete it.
**Fix:** add a spray weather pause in `engine/scheduler/work-orders.ts` and a tool action in `tools/registry/field-work.ts`, reusing the weather-pause auto-resume rule.

## Medium — no post-spray rain washoff [source-verified]

`application-constraints.ts#rainfastMet:136-143` gates only pre-application dry hours (call at `:362`). `agronomy-spray-efficacy.ts#sprayEfficacyForField:6-31` has no rain term, and `spray-ticket-terms.ts#sprayTicketReworkHours:201` covers vague tickets, not rain. Post-spray rain never revokes efficacy or forces rework.
**Fix:** read seeded precipitation after the last spray in `sprayEfficacyForField` and reduce efficacy below the label's rainfast window, with bounded rework.

## Medium — breach penalty is binary [source-verified]

`priceSprayStopBreach:266-317` always returns `SPRAY_STOP_COST_HOURS` (`=2`, `:49`; returned at `:316`) regardless of how far wind/precip exceed the cutoff; `crop-operations.ts` multiplies by a constant hourly rate. There is no exceedance scaling or cap.
**Fix:** scale `stopCostHours` by exceedance with a published cap.

## Low — drift geometry not exposed to the agent [source-verified]

`weather.ts#driftDepositionFactor:1354` is deterministic, but `get_spray_stop_status` data (`observability.ts:2574-2575`) publishes only `stopRule` and `breach` — no downwind target, setback distance or wind speed — so the agent cannot tell why a ticket is risky.
**Fix:** add `driftSetbackM`, `windMs` and `downwindTarget` to the spray-stop status data.

## Low — counterfactual prices yield only [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:990-995` uses a `cropLens` on yield (`160` vs `70`); the cash penalty path from `priceSprayStopBreach` is not part of the published lens.
**Fix:** add a NAV/cash lens for stop obedience vs breach.

## Non-findings (verified working)

Field-weather stop derivation (`#weatherForSprayStop:226`), real cutoff comparison (`#sprayStopBreach:241-258`), violation + complaint + cash penalty (`#priceSprayStopBreach`, `crop-operations.ts`), ticket-precision drift modifier (`#applySprayTicketDriftTerm:167`), physical deposition (`weather.ts#driftDepositionFactor:1354`, `crop-operations.ts:685-703`), and spray-loop wiring (`completeSprayWorkOrder`, `crop-interventions.ts:294`) are all live. **[source-verified]**

## Previously reported, now resolved (support item, still resolved)

- **Status lacked stopRule/breach preview — RESOLVED.** `tools/registry/observability.ts#get_spray_stop_status:2574-2575` returns both `stopRule` and `breach`. The distinct drift-geometry gap is retained above as a formal Low finding. **[source-verified]**

## Fix order

Mid-job stop action → rain washoff → breach scaling → drift geometry → cash lens.
