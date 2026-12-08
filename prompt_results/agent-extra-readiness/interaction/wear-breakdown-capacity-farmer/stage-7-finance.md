# Stage 7: Finance

Wear, breakdown, lay-up and repair must post real ledger cost, not notice-only
records.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Ledger account postings |
| Reachable | Pass | Repair and lay-up handlers |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Repair posts repairs/cash (machinery-repair.ts:346-372) |
| Observable | Pass | Ledger memo and returned cost fields |
| Settled | Pass | Balanced postings |
| Repeatable | Pass | Once per job |

## Trace

- Tool/schema: repair, shop, lay-up.
- Registration/availability: machinery registries.
- Handler: `repair_machine` (machinery-repair.ts), `manage_shop` (shop.ts).
- Engine mutation: cash falls, repairs expense rises, condition rises.
- Scheduler/Night caller: lay-up Night cost
  (machinery-system.ts:2457-2474); work-hour wear cost posted by the scheduler
  (`postWorkOrderCosts`, scheduler/index.ts:1924-2001) as `repairs` debit.
- Persisted state/invariants: ledger balance and cash parity
  (invariants.ts:1129-1167).
- Observation/alert: `costCents`, `netNavCents` in repair data.
- Ledger/NAV: repairs expense vs condition-driven resale gain.
- Source symbol: `postWorkOrderCosts`, `repair_machine`.
- Evidence class: source-verified.

## Notes

Breakdown itself posts no cost; the priced event is the repair. The
out-of-service state does **not** force a repair before the slot returns: the
Night pass clears `outOfService` at `readyTick` with no ledger posting
(`completeReadyRepairs`, machinery-system.ts:1034-1055), so `repair_machine` is
an optional paid condition fix rather than a precondition for the slot.
