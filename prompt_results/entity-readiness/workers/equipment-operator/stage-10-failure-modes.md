# Stage 10: Failure modes — no-show, injury, quit, failed review, gate rejection

## Auditor stance

Seed `farmbench-audit-049-operator`, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:422`) with 0–0.4 band (`tools/registry/labor.ts:523-534`), `reliability` 0.6–0.98 (`:499-514`) | source-verified | seam/reliability-derived absence |
| Injury | `rollInjury` private (`labor-system.ts:184`), `workerAvailable` (`labor.ts:270`) | source-verified | injured operator dropped |
| Quit | `resignationRisk` (`crew-morale.ts:13`), `resignedDay` on `WorkerState` | source-verified | real attrition |
| Exhaustion | `OPERATOR_EXHAUSTED` (`field-work.ts:813`, `labor.ts:1139-1150`, `delegation.ts:620`) | source-verified | specific code at fatigue ≥90 |
| Gate rejection | missing cert, low skill, over-cap hours (`scheduler/index.ts:270-393`) | source-verified | specific, non-destructive |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | All codes returned by registered work-order/field-work/delegation tools. |
| Reachable | Public args + persisted state only; no caller-forged availability. |
| Executed | Guards precede mutation; dispatcher rejects before state commit. |
| Effective | Blocked/queued work recoverable via certify/train/rest/reassign; no cash mint. |
| Observable/recoverable | Alerts name exact gate and enabling tool; `get_task_queue` shows queued work. |
| Settled/durable | Seams persist; runtime year-boundary proof absent. |
| Repeatable/economical | Deterministic guards; no run executed. |

## Stage-specific trace

`noShowProbFor` reads `workerSeams.noShowProb` or `1 − reliability`, clamped 0–1 (`task-assignments.ts:422-428`); hire validation bounds no-show to 0–0.4 and reliability to 0.6–0.98. `OPERATOR_EXHAUSTED` is emitted by several tool paths at fatigue ≥90 (OPE-05 private helper citation aside). None of these paths mint cash or crash; over-cap hours are rejected via `withinOperatorDailyShiftCap` (`labor.ts:337-348`).

## Stage findings and fixes

OPE-05 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a no-show or injured operator leaves work queued for owner/other hand with a specific code.
- Negative: over-cap hours, missing cert and exhaustion reject without consuming hours or cash.
- Probe status: **not run**.
