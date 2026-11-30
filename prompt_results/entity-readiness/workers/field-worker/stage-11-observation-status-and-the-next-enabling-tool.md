# Stage 11 — Observation, status and the next enabling tool

Scope: verify observation discloses field-worker role, skill, ramp day, fatigue, hours, wage, no-show risk, pending soil tests and blocked work. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Crew disclosure | `buildObservation` / readiness view (`observe.ts:3052`) | source-verified | role/skill/fatigue/hours |
| Ramp day | `crewPayRampProjection` (`observe-alerts.ts:2201-2212`) | source-verified | `rampDaysRemaining` published (prior gap fixed) |
| Soil reads | available tests filtered by `soilTestResultAvailable` | source-verified | pending latency not a distinct field (FW-06) |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | train/clarify/rest/reassign/read matured test |
| Gate-specific alerts | chore/work-order failures surfaced through observation | source-verified | exact gate named |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_observation`, `get_worker_exposure` |
| Registration / availability | read-only observability tools |
| Handler | handlers project persisted state |
| Engine mutation | none |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation |
| Observation / alert | ramp day visible; soil result hidden until available |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

FW-06 (Medium, pending latency not distinct). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: observation shows a field hand's `rampDaysRemaining` and a blocked sub-skill task with `train_worker` named.
- Negative: a matured soil test is readable; a pending one is not shown.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `FW-06`. No runtime provider or full suite was run.
