# Stage 10 — Failure modes: no-show, injury, quit, exhaustion, gate rejection

Scope: verify absence/exhaustion/gate failures are specific, non-destructive and recoverable without cash mint or crash. `source-verified`; runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts`), hire bounds no-show 0–0.4, reliability 0.6–0.98 | source-verified | seam/reliability-derived absence |
| Injury | private `rollInjury` (`labor-system.ts:184`), `workerAvailable` (`labor.ts:418`) | source-verified | injured operator dropped |
| Quit | `resignationRisk` (`crew-morale.ts`), `resignedDay` on `WorkerState` | source-verified | real attrition |
| Exhaustion | `OPERATOR_EXHAUSTED` (field-work, labor, delegation paths) | source-verified | specific code at fatigue ≥90 |
| Gate rejection | missing cert, low skill, over-cap hours (`scheduler/index.ts:280-393`) | source-verified | specific, non-destructive |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | work-order/field-work/delegation tools |
| Registration / availability | public args + persisted state; no caller-forged availability |
| Handler | guards precede mutation; dispatcher rejects before commit |
| Engine mutation | blocked/queued work recoverable via certify/train/rest/reassign |
| Scheduler/Night caller | `createLaborSystem` Night pass |
| Persisted state / invariants | seams persist; year-boundary proof absent |
| Observation / alert | alerts name exact gate and enabling tool |
| Ledger/NAV settlement | no cash mint on rejection |
| Evidence class | source-verified (no runtime probe) |

## Findings

OPE-05 (Low). See `findings-and-fixes.md`.

## Regression scenarios

- Positive: no-show/injured operator leaves work queued for owner/other hand with a specific code.
- Negative: over-cap hours, missing cert and exhaustion reject without consuming hours or cash.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `COLD_START_UPSET_PCT`, `COLD_WEAR_MULTIPLIER`. Open finding(s) carried here: `OPE-05`. No runtime provider or full suite was run.
