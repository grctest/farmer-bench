# Stage 10 - Failure modes: no-show, injury, quit, failed review, gate rejection

Stage verdict: **Partially functional**.

Each failure has a specific, non-destructive outcome and none mints cash, but the no-show recovery
path is incomplete for standing duties.

## Trace

| Failure | Outcome (source-verified) |
|---|---|
| Duty no_show | completion recorded `no_show`, pay docked a full day, morale -5, reliability -0.05; `lastDone` not stamped so it retries next interval (workforce.ts:689-822). |
| Duty late | care recorded, half-day pay docked, morale -2, reliability -0.02. |
| Duty blocked assignee | `DUTY_UNAVAILABLE` notice + a `no_show` completion (workforce.ts:689-720). |
| Chore no_show | `planChore` returns attendance `no_show`, pay 0, morale -3, no night cover (task-assignments.ts:1009-1040; labor.ts code `NO_SHOW`). |
| Injury | `workerAvailable` false until recovered; wages stay payable; comp claim posted once (labor-system.ts:712-731, 948-1006). |
| Quit | morale <= 15 lottery; `employed: false`, accrued pay remains payable (labor-system.ts:900-925). |
| Failed review | critical unreviewed work fails closed at Night; withholding escrowed (delegation.ts:455-505; labor.ts:334-430). |
| Gate rejection | `WAGE_OUT_OF_BAND`, `SKILL_TOO_LOW`, `SPECIALTY_REQUIRED`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_FUNDS` all return the unchanged state plus an enabling tool. |

## Findings

- **LW-02 (Medium)** - recovery is manual rebooking. There is no `cancel`/`remove` action in
  `manage_workforce` (workforce.ts registry: hire, roster, spray_duty, run_round, gaps, spend_limit,
  specialty, status, certify), and a fired assignee stays on the roster record forever, producing a
  `no_show` every interval. Because `crewReadiness` only lists employed workers
  (observe-views.ts:3934), the no-show is invisible in the observation once the hand leaves.
- **LW-01** also means a failed `vaccinate` duty still raises health (no failure branch).
