# Gate 10 — Repeatable and economical

**Verdict: Pass (source-derived); runtime not re-probed.**

| Field | Evidence |
|---|---|
| Public tool / action | Second season of the same structure/fuel/power tools |
| Handler | Optional seams default empty; `power` absent is neutral (`power-system.ts:217`) |
| Engine mutation | none that traps the harness |
| Scheduler / Night caller | `advancePowerNight` returns cleanly when grid is up (`:344-348`); `advanceProtectedNight` returns when no structures (`protected-cultivation.ts:295`) |
| Persisted state | optional records |
| Observation | n/a |
| Recovery action | n/a |
| Buyer / disposal gate | n/a |
| Ledger / NAV | guard paths return typed codes without mutation |
| Exact source symbol | `advancePowerNight`, `advanceProtectedNight` |
| Evidence class | source-derived |

Guard paths fail safely (e.g. `reportGridOutage` returns `ALREADY_OUT`/`VALIDATION_ERROR`, `power-system.ts:249-267`; structure repair returns `STRUCTURE_AT_FULL_CONDITION`, `machinery-repair.ts:490`). Support cost is separate from economic viability because the seams are opt-in. Two-season termination is not runtime-verified.
