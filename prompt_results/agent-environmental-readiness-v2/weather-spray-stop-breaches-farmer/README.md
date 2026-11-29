# Weather-spray-stop-breaches farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Field-weather stop derivation, real cutoff comparison, violation/complaint/cash penalty, ticket-precision drift modifier, physical deposition and spray-loop wiring are live; five gaps remain (3 Medium, 2 Low).** The central limitation persists: `sprayStopBreach` is evaluated in `completeSprayWorkOrder` *after* the job is worked through, and there is no `pause_spray`/`resume_spray` tool — an agent that sees rain or wind mid-job can only decline to complete the order. The prior status-preview support item stays resolved (`get_spray_stop_status` returns both `stopRule` and `breach`).

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **runtime-probed** (prior read-only probe of the cutoff comparison, source-reverified this pass), **committed-artifact** (lens registration). No live provider; no files outside the assigned folder modified.

## Lens

Rain and wind spray stops only: are stops and penalties real or advisory notices? Out of scope: nutrient rates, machinery upkeep and marketing except where a spray-stop decision changes them.

## Design docs read first

`lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, root `README.md`.

## Key source symbols (source-verified)

- `spray-ticket-terms.ts#weatherForSprayStop` (`:226`), `#sprayStopBreach` (`:241-258`), `#priceSprayStopBreach` (`:266-317`, constant `SPRAY_STOP_COST_HOURS = 2` at `:49`, returned at `:316`), `#applySprayTicketDriftTerm` (`:167`), `#sprayTicketReworkHours` (`:201`).
- `crop-operations.ts#completeSprayWorkOrder` (breach evaluated ~`:863-872`; drift deposition ~`:685-703`); `crop-interventions.ts:294` wires the loop.
- `application-constraints.ts#rainfastMet` (`:136-143`, pre-application gate at `:362`); `agronomy-spray-efficacy.ts#sprayEfficacyForField` (`:6-31`, no rain term).
- `weather.ts#driftDepositionFactor` (`:1354`).
- `tools/registry/observability.ts#get_spray_stop_status` (`:2521-2583`, `stopRule` at `:2574`, `breach` at `:2575`, no drift geometry).
- `runner/lifecycle-drivers-environmental.ts:990-995` registers a `cropLens('weather-spray-stop-breaches-farmer', 'growing crops yield', 160, 70, …)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Stop rules](stage-2-stop-rules.md) · 3. [Breach pricing](stage-3-breach-pricing.md) · 4. [Drift term](stage-4-drift-term.md) · 5. [Job wiring](stage-5-job-wiring.md) · 6. [Rainfast](stage-6-rainfast.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 5 (3 Medium, 2 Low); 1 support item remains resolved

1. **Medium** — no live mid-job stop action (`crop-operations.ts:863-872`; no pause tool).
2. **Medium** — no post-spray rain washoff (`application-constraints.ts:362`; `agronomy-spray-efficacy.ts:6-31`).
3. **Medium** — breach penalty is binary (`spray-ticket-terms.ts:49,266-317`).
4. **Low** — drift geometry not exposed to the agent (`observability.ts:2574-2575`).
5. **Low** — counterfactual prices yield only (`lifecycle-drivers-environmental.ts:990-995`).
- **Resolved support item:** `get_spray_stop_status` now returns both `stopRule` and `breach`.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
