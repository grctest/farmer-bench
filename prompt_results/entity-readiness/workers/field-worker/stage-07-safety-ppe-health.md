# Stage 7 — Safety, PPE and health

The Night injury roll covers the field worker, `workerAvailable` removes injured workers from binding, recovery is applied only to survivors at Night, and queued work stays recoverable. The roll is private.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Injury roll | `rollInjury` (`labor-system.ts:253-323`, private) |
| Recovery only for survivors | injury/illness decrement in the Night loop after the resignation/quit branch (`labor-system.ts:727-750`, `896-924`) |
| Availability | `workerAvailable` (`labor.ts:465-476`) |
| Binding gates | `scheduler/index.ts:312-327`; `delegation.ts:715-721`; chores `tools/registry/labor.ts:1186-1210` |
| PPE/spray-adjacent | spray cert pair (`scheduler/index.ts:373-398`); loader safety (`labor.ts:663-722`) |
| Queued work | order remains queued; re-delegate (`delegation.ts:705-743`) |

## Trace

- Public action: Night pass; binding tools.
- Handler/engine: labour Night; scheduler.
- Engine mutation: `injury`, fatigue, comp.
- Scheduler/Night: roll and recovery.
- Persisted state/invariants: `WorkerInjuryState`.
- Observation/alert: `WORKER_INJURY` notice.
- Ledger/NAV: comp premium/claims.
- Evidence: source-verified.

## Findings

- **FW-05 (Low):** `rollInjury` is module-private (`labor-system.ts:253`), so a deterministic injury cannot be audited without driving a whole Night.

## Verdict

**Fully functional.**
