# Stage 6 — Quiet hint

## Question

Confirm `quietDayHint` is null whenever a warn-or-worse alert or near deadline exists — cross-checked against the actual observation alerts.

## Intended contract (docs)

`lat.md/tools.md#Observations` describes a compact view that exposes alerts and deadlines without leaking hidden state. `lat.md/engine-support.md#Zones and spatial readers` says `quietDayHint` governs multi-day sleep around critical alerts. The source doc comment for `quietDayHint` says it is non-null only with "no unfinished work orders, no near-term (<=3d) obligation/scheduled deadlines, and no warn-or-worse zone/pen alerts."

## What works

- `src/farmbench/engine/realism/zone-observation.ts#quietDayHint:90-116` correctly returns `null` for an unfinished work order, an obligation/scheduled item due within 3 days, and any `warn`/`critical` zone alert from `buildZoneAlerts`. Probe: warn zone (`pestLevel 0.5`) → `WARN_QUIET null`; critical zone → `CRIT_QUIET null`.
- The hint is genuinely consumed by the live tools: `src/farmbench/tools/registry/clock.ts#clockToolEntries:99-104` publishes `quiet_day_hint` on a morning `end_phase` result, and `src/farmbench/runner/dispatcher.ts:1414` publishes a `quietDay` boolean in the sleep payload. Probe baseline: `quiet_day_hint: "Quiet day: no scheduled events, running work orders or near-term deadlines."` was present in both critical and none sleep envelopes.

## What is broken or missing for an AI agent

- **The hint lies when a non-zone warn/high alert exists.** `buildObservation` publishes `alerts: [...allAlerts, ...cashFlowAlerts]` with 30+ producers (events, wildlife, security, incidents, health, work windows, etc.), but `quietDayHint` inspects only work orders, deadlines, and `buildZoneAlerts`. Probe on seed-1 state with `finance.cashCents = -1`: `buildObservation(state).alerts` contained `{"id":"cash_flow:payable_wall","kind":"finance","severity":"high","message":"Projected cash shortfall: 54001 cents …"}`, while `quietDayHint(state)` returned the full "Quiet day …" string. The agent can be told the day is quiet while a high-severity cash alert is on screen.
- The same mismatch occurs for active warn/high events and any of the enterprise alert producers in `allAlerts`, because none are consulted.
- `quietDayHint` duplicates `TERMINAL_WORK_ORDER_STATUSES` from `observe.ts` (its own comment says so), so "unfinished work order" can drift from the observation's definition.

## Fix

1. Change `quietDayHint(state, alerts?: readonly AlertObservation[])` to return `null` when any supplied alert has `severity` of `medium`/`high` (or `warn`/`critical`), and pass `buildObservation(state).alerts` from both `clock.ts:101` and `dispatcher.ts:1414`. Alternatively, compute the hint inside `buildObservation` where the assembled alert array already exists.
2. Remove the duplicated terminal-status set by importing a shared constant, and add a regression probe asserting `quietDayHint === null` for a state whose only problem is `cash_flow:payable_wall`.

## Evidence citations

`src/farmbench/engine/realism/zone-observation.ts#quietDayHint:90-116`; `src/farmbench/engine/observe.ts#buildObservation` (`allAlerts`, `cashFlowAlerts`, `alerts` assembly — line numbers drifted under concurrent edits; symbols authoritative); `src/farmbench/tools/registry/clock.ts#clockToolEntries:99-104`; `src/farmbench/runner/dispatcher.ts:1414`; probe `explore.ts` (`OBS_NEG_ALERTS … severity:"high"` vs `QUIET_NEG_CASH "Quiet day: …"`).
