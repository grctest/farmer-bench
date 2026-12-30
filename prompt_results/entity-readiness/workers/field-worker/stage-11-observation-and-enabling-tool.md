# Stage 11 — Observation, status and the next enabling tool

## Scope

Verify `buildObservation`/`runTick` disclose field-worker role, skill, ramp day, fatigue,
hours, band wage, no-show risk, pending soil tests and blocked work, and that the tool
surfaces the next enabling action (train, clarify instructions, rest, reassign, read a
matured soil test). Check alerts name the exact gate that closed and that no hidden state is
required to recover.

## Evidence matrix

| Disclosed field | Where | Result | Evidence |
|---|---|---|---|
| role | readiness.crew[].role | pass | source-verified |
| skill | readiness.crew[].skill | pass | source-verified |
| fatigue | readiness.crew[].fatigue | pass | source-verified |
| hours | hoursUsedToday, lastHoursWorked, shiftHours | pass | source-verified |
| band wage | hourlyWageCents | pass | source-verified |
| no-show risk | noShowProb | pass | source-verified |
| ramp day | `crewPayRampProjection.rampDaysRemaining` | **stale phase arg** | source-verified (FW-02) |
| pending soil test | field.pendingSoilTest | pass | source-verified |
| blocked work | `blockedHauls`, `qualifiedOperations` | pass | source-verified |
| next enabling tool | alerts/notices via `noticeEnablingTool`; `opportunities` | pass | source-verified |
| `crewHint` pointing at `hire_worker` | buildObservation | pass | source-verified |
| exact gate naming | `enablingTool` per rejection | **FW-01 inverted** on `soil_test` | source-verified |

## Trace

- **Exposed:** `get_observation` (order 0), `get_field_status`, `get_worker_performance`,
  `get_action_capacity`, `get_task_queue`.
- **Reachable:** all read-only, phase `*`.
- **Executed:** `buildObservation` assembles the view; `runTick` advances the phase and
  asserts invariants; the runner rebuilds the view per round.
- **Effective:** observation is the only surface the provider sees.
- **Observable / recoverable:** the agent can read the readiness row, `pendingSoilTest`,
  `qualifiedOperations`, and the alert list to plan around the 1–3 day latency.

## Findings

- **FW-01** (High): `soil_test` rejection names the wrong enabling tool.
- **FW-02** (Medium): `rampDaysRemaining` passes `state.clock.phase` (morning/…) instead
  of the onboarding phase, so peak-phase extra days are never shown.

## Verdict

**partial** (source-verified) — the disclosure surface is broad, two fields mislead.

## Metadata

Seed none; ruleset standard; opening `standard`; horizon 365 days (source only).
