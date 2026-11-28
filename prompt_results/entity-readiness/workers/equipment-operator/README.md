# Equipment operator (`operator`) — individual-entity audit index

**Overall verdict: Partially functional.** All previously reported engine-level operator defects were fixed in the Nov-28 commits (hire description, overtime on `assign_task`). The operator loop is now source-verified present: default hireable role, machinery band resolution, validated hire terms, earned certs, spray/haul/specialty gates, daily hour cap with 1.5x overtime, fatigue exhaustion, injury/no-show/quit gates and Night settlement. Remaining findings are Low-severity documentation/citation drift, and economics/durability were not runtime-probed.

- Technical support: **source-verified present; no open engine defect**.
- Economic result: **not established**; wage/overtime/penalty paths source-traced, no fixed-seed run.
- Evidence classes: **source-verified** (direct reads 2026-11-28, HEAD `b22a8a34`); **committed-artifact** (fix commits `d65e9624` and `b22a8a34`, 2026-11-28); **runtime-probed** (none); **historical** (prior folders, not used for status).

## Persona / opening scenario

Seed `farmbench-audit-049-operator`, ruleset `standard`, opening scenario = farm that hires operators as default working capacity for planting, spraying, harvest support and hauling, horizon 365 days / M-A-E-N phases. Runtime not re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity, role and hire | stage-1-identity-role-and-hire.md | Functional (OPE-01 Low) |
| 2 Assignments and conditions | stage-2-assignments-and-conditions.md | Functional (OPE-04 Low) |
| 3 Skills, certifications, training | stage-3-skills-certifications-training.md | Functional |
| 4 Scheduling, capacity, fatigue | stage-4-scheduling-capacity-fatigue.md | Functional (OPE-05 Low) |
| 5 Task assignment and review | stage-5-task-assignment-review.md | Functional |
| 6 Payroll, morale, retention | stage-6-payroll-morale-retention.md | Functional (OPE-03 resolved) |
| 7 Safety, PPE, health | stage-7-safety-ppe-health.md | Functional |
| 8 Performance and autonomy | stage-8-performance-autonomy.md | Functional |
| 9 Duty engine interactions | stage-9-duty-engine-interactions.md | Functional |
| 10 Failure modes | stage-10-failure-modes.md | Functional |
| 11 Observation | stage-11-observation.md | Functional |
| 12 Economics, invariants, repeatability | stage-12-economics-repeatability.md | Not verified economically |

## Top findings (open)

1. `OPE-01` **Low** — prompt claims hourly validation 1500–3200¢; source validates the `machinery` band 1800–3200¢ via `ROLE_WAGE_BAND.operator = 'machinery'` (`labour-management.ts:139-145`). The key mismatch is handled; the prompt's numbers are stale.
2. `OPE-04` **Low** — prompt cites scheduler-level cold-start/overdue-calibration interaction; the live gates are in `machinery-system.ts` (`coldStartFailureRisk`, `calibrationOverdue`), not `scheduler/index.ts`.
3. `OPE-05` **Low** — private `runNightDomainPasses` (`labor-system.ts:678`) cited as a public symbol.

## Now-fixed since the prior audit

- `OPE-02` **(was High)** — `hire_worker` description no longer advertises cert declarations at hire; it now says "Certifications cannot be declared at hire; earn them through the paid exam via manage_workforce" (`tools/registry/labor.ts:317`, commit `d65e9624`, 2026-11-28). **FIXED**.
- `OPE-03` **(was Medium)** — `assign_task` now passes `overtimeAllowed: workerHours > worker.shiftHours` and `overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier` (`tools/registry/field-work.ts:826`, commit `b22a8a34`, 2026-11-28). **FIXED**.
- Both fixes are **committed-artifact** evidence of source changes; dispatcher behavior was not runtime-probed.

See `findings-and-fixes.md` and `verification.md`.
