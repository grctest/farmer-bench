# Stage 3 — Diagnostics (preventive herd-health farmer)

**Stage verdict: Fully functional (technical).** Diagnostics are due-gated, use state-derived skill and certifications, charge published veterinary costs, persist noisy results and refuse early/repeat calls. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `run_herd_diagnostic kind=... operatorSkill=...` | `kind`/`task`, `operatorId`, `operatorSkill` (echoed ignored), `allowEarly` | `herdHealthToolEntries` order 94.2, `available: hasDomain(livestock)` | `runHealthDiagnostic` `src/farmbench/engine/herd-health-programme.ts:200` validates skill, cert (`VET_ASSISTANT_CERTIFICATION` for vaccinate/preg_check), due date (:234), cash (:249), then writes a seeded noisy result and posts the charge | result stored on task; no Night consumer posted here | `TASK_NOT_DUE` carries `nextDueDay`; `OPERATOR_NOT_QUALIFIED` names `manage_workforce` | source-verified |

## Complete trace

The tool layer replaces caller `operatorSkill` with `routineOperatorSkill(state, operatorId)` and records the original key in `ignoredArgs`, closing PHH-4. `runHealthDiagnostic` then enforces `profile.minSkill`, certification, `taskIsDue`, and `state.finance.cashCents >= profile.costCents` before any mutation. Rejections return the original state, so a failed diagnostic leaves no partial charge or result. Results are stored on the herd task; whether they reach a production decision is stage 6's question (coverage/disease), not a diagnostic defect.

## Findings raised in this stage

- None. PHH-6 and PHH-4 are closed.
