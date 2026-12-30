# 08 — Evidence and settlement

## Question

Does information gathered through a visible info tool change a decision, not just post a notice?

## Contract

- `lat.md/tools.md#Dispatcher sessions` — handlers return replacement state; the dispatcher commits it after validation.
- `lat.md/tool-domains.md#Registry groups` — `observeToolEntries` exposes read-only reads; the information domain owns `scout_field_visit` and `get_info_network`.
- `lat.md/tool-catalog.md#Observation and memory` — observation tools ground the agent before acting.
- `lat.md/information-programs.md` / `lat.md/tools.md#Observations` — scouting and pest reads carry confidence and feed decisions; enabling tools must be live names.

## Live decision coupling (source-verified)

`scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:709`) writes a `ScoutingObservationState` into `state.extendedSystems.infoNetwork.scoutingHistory` (via `appendScoutingRecord`) and, when a crop stand exists, includes a `treatment` recommendation. That persisted history is read by the spray-decision gate:

- `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work-resistance.ts:118`) returns `ENABLING_TOOL_REQUIRED` with `code: SCOUT_REQUIRED` and `enablingTools: ['scout_field', 'scout_field_visit']` when an economic spray decision has no fresh scouting record or the record is stale (45-day freshness).
- `spray_field` calls `sprayThresholdBlock(state, fieldId, productId)` at `src/farmbench/tools/registry/field-work.ts:396` before booking the spray.

`get_info_network` (`src/farmbench/tools/registry/observe.ts:1625`) calls `informationNetworkSnapshot` (`src/farmbench/tools/registry/info-economy.ts:144`), which reads the same `infoNetwork` state (sensors, subscriptions, scouting summaries, trials, marketing plan, forecast submissions) that those decision gates and alerts consume.

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out`:

- `get_info_network` returns `ok: true, code: OK`; data keys include `scouting`, `sensors`, `subscriptions`, `marketingPlan`, `marketingPlanEvaluation`, `forecastSubmissions`.
- `scout_field_visit` on `F-001` returns `ok: true, code: OK`, cash −2,500¢ and a changed `stateHash`; the next `get_info_network` reports `scouting: [{ fieldId: 'F-001', visits: 1, latestObservedAt: { yearIndex: 0, day: 1 } }]`.

`probes/probe-decision-effect.seed1.out` (corn stand on `F-001`):

| Point | `sprayThresholdBlock(state, 'F-001', 'herbicide-broadleaf')` |
|---|---|
| before scouting | `code: ENABLING_TOOL_REQUIRED`, `data.code: SCOUT_REQUIRED`, `enablingTools: ['scout_field','scout_field_visit']`, `reason: no scouting record exists for an economic spray decision` |
| after `scout_field_visit` | `null` (gate cleared) |

- The `scout_field_visit` call returned an observation (`weedPressure: 0.208`, `weedSeedbank: 0`) and record id `SCOUT-F-001-0-1-1`; `field.scoutingHistory` length went 0 → 1.
- The public `spray_field` call in both snapshots was stopped by an unrelated `DRIFT_RISK_EXCEEDED` gate (`enablingTool: get_drift_risk`), so the scouting gate is proven via the shared gate helper called by `spray_field`, not by a completed spray.

## What works

- Information gathered through the visible `scout_field_visit` tool materially changes a decision gate (`spray_field` eligibility) and is persisted into state, not just posted as a notice.
- `get_info_network` exposes the persisted information portfolio (scouting summaries, sensors, subscriptions, forecast state) that those decisions read.
- Both tools publish real values in `data` and appear in the envelope's `availableTools`, so the agent can wire the observation into the next call.

## What is broken or missing

No defect in this stage. The only limitation is that the probe reached the spray gate via `sprayThresholdBlock` because the seed-1 day-1 drift/weather gate also blocks the downstream `spray_field` call; the source link `field-work.ts:396` → `field-work-resistance.ts:118` is verified.

## Evidence classes

`source-verified`: `sprayThresholdBlock` live caller and persisted scouting state.
`runtime-probed`: before/after scouting gate, cash/state delta and network snapshot.

