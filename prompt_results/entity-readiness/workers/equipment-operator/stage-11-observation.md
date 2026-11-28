# Stage 11: Observation and the next enabling tool

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Operator disclosure | `buildObservation` (`observe.ts:2714-2739`), `get_worker_exposure`, readiness view | source-verified | role, skill, certs, specialty, fatigue, hours, wage, no-show risk |
| Calibration/blocked work | `machinery-system.ts` machine views, `get_action_capacity` | source-verified | calibration status and blocked bindings visible |
| Next enabling tool | `noticeEnablingTool` (`observe-alerts.ts`) | source-verified | names train/certify/rest/reassign/calibrate |
| Gate-specific alerts | `operatorQualifiedForOperation` failures surfaced through task/work-order alerts | source-verified | exact gate named |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `get_observation`, `get_worker_exposure`, `get_action_capacity` registered once. |
| Reachable | Read-only tools callable in their phases. |
| Executed | Handlers project persisted state into payloads. |
| Effective | A blocked spray/haul binding is visible with its cert/skill/road reason and enabling tool. |
| Observable/recoverable | No hidden state required to recover: certify/rest/repair/calibrate named explicitly. |
| Settled/durable | Projections non-mutating; no runtime probe. |
| Repeatable/economical | Deterministic projections; no run executed. |

## Stage-specific trace

The readiness view publishes each employed hand's role, skill, fatigue and certifications (`lat.md/tools.md`), while `buildObservation` publishes owner/crew capacity, `reviewBacklog` and alerts with enabling tools (`observe.ts:2705-2739`). Machine calibration/cold-start status is published via `machinery-system.ts` views (`coldStartRiskPct`, `:401-423`), so the agent can see why a spray or haul binding was blocked (OPE-04 attribution drift only).

## Stage findings and fixes

OPE-04 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: observation shows an operator missing `wps_handler` and names `manage_workforce certify`.
- Negative: a qualified, rested, calibrated operator shows no blocked-work alert.
- Probe status: **not run**.
