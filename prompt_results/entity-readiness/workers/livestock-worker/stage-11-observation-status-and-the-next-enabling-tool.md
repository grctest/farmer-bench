# Stage 11 — Observation, status and the next enabling tool

Scope: verify observation discloses role, specialties, skill, duty status, standing duties, bedding age, fatigue, night exposure and blocked chores. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Duty/bedding disclosure | `careStatus` (`care.ts:274`), `daysSinceBedding` (`:219`) | source-verified | welfare state readable |
| Crew disclosure | `buildObservation` / readiness view (`observe.ts`), `crewPayRampProjection` (`observe-alerts.ts:2201-2212`) | source-verified | skill/ramp/fatigue/specialty |
| Night exposure | `nightWorkExposure` on `WorkerState` | source-verified | published in readiness view |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | reassign duty/refresh bedding/rest/train |
| Consolidated view | no single parlour/crew missed-duty view | source-verified | observation caveat |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_observation`, `get_worker_exposure` |
| Registration / availability | read-only observability tools |
| Handler | handlers project persisted state |
| Engine mutation | none |
| Scheduler/Night caller | `runTick` refresh |
| Persisted state / invariants | no mutation |
| Observation / alert | welfare/gate issues named with enabling tool |
| Ledger/NAV settlement | n/a for read-only tools |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open (observation caveat noted). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: observation shows bedding age >7 days and names the refresh-duty tool.
- Negative: healthy crew with fresh bedding shows no welfare alert.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
