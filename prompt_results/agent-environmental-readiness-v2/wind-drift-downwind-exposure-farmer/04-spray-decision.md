# 04 — Spray decision

Can the agent hold or proceed on a spray work order using the computed drift risk rather than only a binary gate?

## What is wired

- **Booking gate.** `spray_field` (`src/farmbench/tools/registry/field-work.ts:370`) computes `sprayDriftDecision({ risk: driftComplaintRisk(state, { windMs, windDirectionDeg }, cropId) })` before any label check or inventory consumption. When the decision is a hold it returns `PRECONDITION_FAILED` with `{ code: 'DRIFT_RISK_EXCEEDED', risk, tolerance, detail, enablingTool: 'get_drift_risk' }` and no state mutation.
- **Observation.** `fields[].sprayStop` (`src/farmbench/engine/observe-views.ts:5786`) publishes `driftBand { risk, tolerance, band(low|moderate|high), requiredBufferM }`, plus `driftDecision` when held. `driftGeometry` adds pass geometry.
- **Risk tool.** `get_drift_risk` (`src/farmbench/tools/registry/community.ts:1950`) returns `driftComplaintRisk` and `sprayDriftDecision`, with `PROCEED`/`HOLD`.
- **Ticket stop rule.** `spray_field` accepts `stopRule { windKphMax, rainRisk }`; `sprayStopBreach` (`src/farmbench/engine/spray-ticket-terms.ts:260`) prices a stop-rule breach at settlement.

## What works (`runtime-probed`, seed `wind-drift`)

- Day 17 (wind `10.5 m/s`, dir `108`): `spray_field` returned `code: PRECONDITION_FAILED`, data `{ code: DRIFT_RISK_EXCEEDED, risk: 0.594, tolerance: 0.35 }` and the draft state was unchanged.
- Day 1 (wind `2.5 m/s`, dir `206`): `get_drift_risk` returned `sprayDriftDecision: { decision: 'PROCEED', risk: 0.229, tolerance: 0.25 }`, and `sprayStop` showed `driftBand.band: 'moderate'` with no `driftDecision`.
- The decision is continuous (risk is a 0..0.9 continuous number, not a boolean), and a hold blocks the booking rather than silently no-oping.

## What is broken or missing

1. **Two live tolerances.** `get_drift_risk` uses `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`src/farmbench/engine/community.ts:1036`) via its wrapper `sprayDriftDecision`, while `spray_field` and the observation call `application-constraints.ts#sprayDriftDecision`, which defaults to `DRIFT_RISK_TOLERANCE = 0.35` (`src/farmbench/engine/application-constraints.ts:29`). On seed `wind-drift`, `304/365` days exceed 0.25 while only `214/365` exceed 0.35 — so for ~90 days of the year the risk tool tells the agent `HOLD` while `spray_field` would proceed. `lat.md/compliance-trade.md:49` claims "Drift decisions share one tolerance authority … 0.25"; the code does not. **High.**
   - Probe: day 12 has `risk = 0.281`; `get_drift_risk` returns `HOLD`, `spray_field` proceeds (tolerance 0.35), and `sprayStop` reports `driftBand.band: 'moderate'` with no hold.
2. **`get_drift_risk` `bufferM` is rejected at the dispatch boundary.** The description tells the agent to pass `bufferM`, and the handler reads it (`src/farmbench/tools/registry/community.ts:1968`), but the provider schema (`docs/reference/tools/community-8.json`) has no `bufferM` property and the dispatch validator returns `VALIDATION_ERROR: must NOT have additional properties`. The one affordance that lets an agent *price a planned setback into the risk* is unreachable through the public tool surface. **High.**
   - Probe: `invokeTool(session, 'get_drift_risk', { cropId: 'corn', bufferM: 60 })` → `VALIDATION_ERROR`.
   - The same schema also advertises unrelated keys (`complaint_id`, `days`, `mode`, `zone_id`, `yearIndex`) and `windMs`/`windDirectionDeg` that are echo-only `ignoredArgs`.
3. **No agent-side override / wait-and-respray loop.** `spray_field` is a hard hold with no way to schedule for "next calm day"; combined with speed-only forecasts (§01) the agent can book only on today's gate. The stop-rule exists but is only evaluated at settlement after the pass. **Medium.**
4. **No regression test for the gate.** No test in `tests/` asserts `spray_field` returns `DRIFT_RISK_EXCEEDED` or that the two tolerances agree; the only drift tests exercise engine helpers and the complaint registry. **Medium (coverage gap).**

## Fixes

- Collapse the tolerance to one exported constant and use it in both places: either make `application-constraints.ts#sprayDriftDecision` default to `SPRAY_DRIFT_RISK_TOLERANCE` (and delete `DRIFT_RISK_TOLERANCE`), or change `community.ts#sprayDriftDecision` to `DRIFT_RISK_TOLERANCE`; then update `lat.md/compliance-trade.md:49`.
- Restore `bufferM` (and `crop_id`) to the `get_drift_risk` provider schema: add `bufferM` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` and regenerate `docs/reference/tools/community-8.json`; trim the unrelated key list from the read-only narrowing.
- Add a test that `spray_field` returns `DRIFT_RISK_EXCEEDED` on a high-wind seed day and proceeds on a low-risk day, and that `get_drift_risk(...).sprayDriftDecision.tolerance === sprayStop.driftBand.tolerance`.

