# Gate 10 — Repeatable and economical

**Verdict: Pass (source-derived); runtime not re-probed.**

| Field | Evidence |
|---|---|
| Public tool / action | Second season of the same infrastructure/automation/sensor tools |
| Handler | Optional seams default empty; a farm without infrastructure assets is unchanged (`infrastructure-service.ts:137,260`) |
| Engine mutation | none traps the harness |
| Scheduler / Night caller | `runNightAutomations` proceeds with no assets; `advancePredationNight` skips herds without a predation seam (`predation.ts:672-675`) |
| Persisted state | optional records |
| Observation | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | guard paths return typed codes (`NOT_FOUND`, `INSUFFICIENT_FUNDS`) without mutation |
| Exact source symbol | `runNightAutomations`, `advancePredationNight` |
| Evidence class | source-derived |

Guard paths fail safely. Support cost (inspection, service, backup power) is separate from economic viability because the seams are opt-in. Two-season termination is not runtime-verified.
