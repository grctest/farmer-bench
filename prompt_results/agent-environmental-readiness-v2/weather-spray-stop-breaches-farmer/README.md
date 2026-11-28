# Audit: weather-spray-stop-breaches farmer (v2, re-run against current source)

**Verdict: mostly ready; two real gaps remain.** Stop cutoffs, breach pricing, drift deposition and complaint routing are live and settled inside the spray work-order loop. However, the stop rule is evaluated at work-order **completion**, not as a live mid-job halt, and `rainfastMet` is a pre-application dry-hours gate — post-spray rain does not revoke efficacy or force rework. Penalty severity is also binary.

**Lens:** rain and wind spray stops; obeying stop-spray rules and understanding breach pricing and drift physics. Out of scope: nutrient rates, machinery upkeep, marketing except where a spray-stop decision changes them.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Stop rules](stage-2-stop-rules.md)
3. [Breach pricing](stage-3-breach-pricing.md)
4. [Drift term](stage-4-drift-term.md)
5. [Job wiring](stage-5-job-wiring.md)
6. [Rainfast](stage-6-rainfast.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/compliance-trade.md` — spray rules, breaches, drift terms and penalties.
- `lat.md/weather.md#Field weather` — field wind/rain and drift deposition.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — spray and compliance tool groups.

## Key source symbols (current line numbers)

`spray-ticket-terms.ts#weatherForSprayStop` (226), `#sprayStopBreach` (241), `#priceSprayStopBreach` (266), `#sprayTicketReworkHours` (201), `#applySprayTicketDriftTerm` (167), `#SPRAY_STOP_COST_HOURS`; `crop-operations.ts#completeSprayWorkOrder` (~835-958); `crop-interventions.ts:294,327`; `weather.ts#driftDepositionFactor` (1340), `#driftSetbackDistanceM`; `application-constraints.ts#rainfastMet` (136); `agronomy-spray-efficacy.ts#sprayEfficacyForField` (6); `tools/registry/observability.ts` spray-stop status (~2530-2584); `runner/lifecycle-drivers-environmental.ts:986`.

## Bottom line

- **Works:** field-derived stop cutoffs, real violation + complaint + cash penalty, ticket-precision drift modifiers, physical deposition and settlement within the actual spray loop.
- **Broken/missing for an agent:** no mid-job halt tool; no post-spray washoff/rework; breach cost is severity-blind; drift geometry is not published in status; counterfactual prices yield only.
- **Resolved since prior run:** the status tool now publishes the active `stopRule` and a `breach` preview — the stage-1 observability suggestion from the prior folder is already implemented.
