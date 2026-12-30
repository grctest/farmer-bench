# 05 — Invocation

## Question

Does a listed info tool reach `invokeTool` and return a real `ok` envelope?

## Contract

- `lat.md/tools.md#Dispatcher sessions` — `invokeTool` enforces round budgets, phase and interactive-clock gates, prerequisite domains, bankruptcy, schema validation and idempotency before any handler runs.
- `lat.md/public-api.md#Tool envelopes` — success is `ok: true` with `status` derived from the result code; failure is `ok: false` with `ToolFailureData`.
- `lat.md/tool-domains.md#Result codes` — `canonicalToolCode` normalizes legacy result codes; the dispatcher leaves legacy codes on the wire.

## Source trace

| Symbol | Location | Behaviour |
|---|---|---|
| `invokeTool` | `src/farmbench/runner/dispatcher.ts:961` | public dispatch entry; delegates to `invokeToolCore` |
| `invokeToolCore` | `src/farmbench/runner/dispatcher.ts:1124` | ordered guard chain: callId/size/hash lock → lookup → phase → external labour → dry-run → undefined args → interactive-night → prerequisite → bankruptcy → availability check → schema → handler |
| availability rejection | `src/farmbench/runner/dispatcher.ts:1338` | rejects any name not in `availableToolsForSession` as `PHASE_NOT_ALLOWED` (or `NO_CREW`) |
| night gate | `src/farmbench/runner/dispatcher.ts:1285` | non-interactive night rejects non-read-only tools with `PHASE_NOT_ALLOWED`, but lets read-only tools through |
| `get_info_network` handler | `src/farmbench/tools/registry/observe.ts:1625` | returns `{ code: 'OK', data: informationNetworkSnapshot(state) }` without mutating |
| `scout_field_visit` handler | `src/farmbench/tools/registry/info-economy.ts:709` | validates field/focus, checks cash/owner hours, pays cash, adds owner hours, appends a scouting record, returns `OK` |
| `informationNetworkSnapshot` | `src/farmbench/tools/registry/info-economy.ts:144` | projects sensors, subscriptions, scouting, trials, marketing plan and forecast state |

## Probe evidence (`runtime-probed`, seed 1)

`probes/probe-registry-visibility.seed1.out` (evening, day 1):

- `getInfoNetwork`: `ok: true`, `code: OK`, `status: ok`; data keys `rumours`, `knowledgeFlags`, `adviceVisits`, `sensors`, `installedSensorCount`, `subscriptions`, `scouting`, `stripTrials`, `marketingPlan`, `marketingPlanEvaluation`, `forecastSubmissions`, `catalogue`.
- `scoutFieldVisit`: `ok: true`, `code: OK`, `status: ok`; field `F-001`; cash 10,000,000 → 9,997,500 (−2,500); `stateHash` changed; data keys `record`, `sensorMultiplier`, `subscriptionMultiplier`; record id `SCOUT-F-001-0-1-1`.
- After the call, `get_info_network` reports one scouting entry (`fieldId: F-001`, `visits: 1`, `latestObservedAt: {yearIndex: 0, day: 1}`).
- Both names appear in the returned envelope's `availableTools` field (`allListedToolsOkEnvelopeField: true`).
- Reflection: `get_info_network` returns `ok: true, code: OK`; `scout_field_visit` returns `ok: false, code: PHASE_NOT_ALLOWED` because it is hidden from that phase (`probes/probe-decision-effect.seed1.out`).

## What works

- Both listed information tools reach `invokeTool` and return real `ok` envelopes in morning, afternoon and evening.
- `scout_field_visit` performs the documented state mutation (cash, owner hours, scouting history) — not a notice-only or no-op result.
- `get_info_network` is a pure read with no state change (no `stateHashBefore` emitted, data reflects live state).

## What is broken or missing

- **Finding 1 (Medium):** in a forced night state both tools remain listed, but `scout_field_visit` returns `PHASE_NOT_ALLOWED`. The same discovery/dispatch mismatch is recorded in stage 2 and stage 7.

## Evidence classes

`source-verified`: guard order and handler code.
`runtime-probed`: envelopes, state delta and post-call network snapshot from seed-1 probes.

