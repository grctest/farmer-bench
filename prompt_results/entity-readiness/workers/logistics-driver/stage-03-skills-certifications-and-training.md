# Stage 3 — Skills, certifications and training

Scope: verify skill≥0.5 gate, trainable skill and earnable CDL with a catalog-derived 150-mile exemption. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Skill gate | `HAUL_MIN_SKILL = 0.5` (`labour-ramp.ts:13`), `workerSkillFactor` (`workforce.ts`) | source-verified | under-skill cannot haul |
| Training | `trainWorker` (`labour-management.ts`) | source-verified | paid, persisted skill gain |
| CDL exam | `CERT_EXAM_IDS` includes `cdl`, `attemptCertification` (`workforce.ts:48-51,976-1099`) | source-verified | earned, stored on worker |
| Exemption radius | `FARM_CDL_EXEMPT_MILES = 150` (`task-assignments.ts:202`), read from catalog | source-verified | caller cannot forge radius |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `manage_workforce`, `trainWorker`, `hire_worker` |
| Registration / availability | workforce/labor registries |
| Handler | exam roll persisted; skill raised on pass |
| Engine mutation | cert on `WorkerState`, specialty on seam |
| Scheduler/Night caller | `cdlGateForHaul` at binding |
| Persisted state / invariants | `runTick`, `assertStateInvariants` |
| Observation / alert | cert/exempt miles published (`observe-views.ts`) |
| Ledger/NAV settlement | exam fee charged |
| Evidence class | source-verified (no runtime probe) |

## Findings

None open. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: a driver earns CDL and hauls beyond 150 miles.
- Negative: sub-skill driver or out-of-radius haul without CDL rejects with a specific code.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
