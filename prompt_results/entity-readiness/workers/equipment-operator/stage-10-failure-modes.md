# Stage 10 — Failure modes: no-show, injury, quit, failed review, gate rejection

No-shows are seeded from the operator's reliability seam, injury and resignation remove availability, and every gate rejection is specific, non-destructive and recoverable. No path mints cash or crashes the harness.

## Evidence matrix

| Failure | Exact source symbol | Behaviour | Evidence |
|---|---|---|---|
| No-show | `noShowProbFor` (`task-assignments.ts:439-446`) from the seam's 0–0.4 no-show probability | chore attendance; hours not booked on no-show (`tools/registry/labor.ts:1371`) | source-verified |
| Injury | `rollInjury` (`labor-system.ts:253-323`) | unavailable; binding refuses | source-verified |
| Quit | `resignationRisk` (`crew-morale.ts:13-16`) in the Night roll (`labor-system.ts:896-924`) | resigned; wages payable retained | source-verified |
| Failed review | `advanceDelegationNight` (`delegation.ts:449-481`) | critical unreviewed fails; pay withheld | source-verified |
| Exhausted | `workerAvailable` (`labor.ts:465-476`) | `OPERATOR_EXHAUSTED` with `rest_worker` | source-verified |
| Missing cert | `scheduler/index.ts:373-398` | unqualified; the order stays queued | source-verified |
| Low skill | `scheduler/index.ts:335-365` | unqualified | source-verified |
| Over-cap hours | `labor.ts:536-555` | unqualified | source-verified |
| Recoverable | re-delegate (`delegation.ts:705-743`), train, certify, rest | yes | source-verified |

## Trace

- Public action: full operator day.
- Handler/engine: labour, scheduler, delegation.
- Scheduler/Night: labour Night pass.
- Persisted state/invariants: `WorkerState`, `workerSeams`, `taskAssignments`.
- Observation/alert: notices per failure.
- Ledger/NAV: wages, withholding.
- Evidence: source-verified.

## Findings

None beyond OPE-01 (schedule reset) and OPE-04 (private injury roll).

## Verdict

**Fully functional.**
