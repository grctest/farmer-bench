# Payroll, morale and retention.

## Scope

Verify wages are posted once through `postLedgerEntry`, that pay reconciles with hours and duty assignments, and that morale, reliability and retention respond to consistent work, fair pay and breakdown or safety incidents. Check that a morale or pay failure produces a visible consequence rather than a silent state field, and that firing or rehiring through `hireMarketCandidate`/`hireWorker` yields a coherent worker identity whose skill and history are not silently duplicated or reconstructed.

## Gate assessment — Settled and durable

| Stage | Settlement / durability | Evidence class | Result |
|---|---|---|---|
| 1 | Worker identity unique; seam survives ticks | source-verified | Pass |
| 2 | Rejected bindings charge no fuel/wear | source-verified | Pass |
| 3 | Skill/certificate persisted on `WorkerState` | source-verified | Pass |
| 4 | Night resets daily hour seam; duty hours applied once | source-verified | Pass |
| 5 | Failed-task escrow and release share one writer (`verifyTask`) | source-verified | Pass |
| 6 | `pay_payroll` posts cash once; `scoring.ts` NAV includes `wagesPayableCents` and escrow | source-verified | Pass |
| 7 | Injury days decrement at Night; state persists | source-verified | Pass |
| 8 | Performance seam persists; conduct profile reads it | source-verified | Pass |
| 9 | Maintenance debit posts to `repairs`; `scoreFarmRun` values machine resale | source-verified | Pass |
| 10 | Dry-draw pauses before wear; reserve floor enforced | source-verified | Pass |
| 11 | `combineLossApplied` single-writer stops double loss | source-verified | Pass |
| 12 | `settleDueContractorBookings` posts `contractor_expense`; booked payable in NAV | source-verified | Pass |
| 13 | `runTick` runs `assertStateInvariants`; no double-post paths found | source-verified | Pass |

## Trace

- `postLedgerEntry` is the single writer for wage, fuel, repair, contractor and
  harvest-loss settlement; once-key guards (`hasLedgerOnceKey`,
  `postOnceKeyedLedgerEntry`) prevent replay double-charges.
- `scoreFarmRun` collects machinery resale NAV and `labour.wagesPayableCents` +
  `withheldPayCents` in obligations.
- `assertStateInvariants` (called in `runTick`) validates worker id uniqueness,
  standing-duty state, order operator/machine existence through the invariant hub.
- Year-boundary durability of `engineHours`, `condition`, `skill`, `certifications`
  is source-verified (fields are not reset by the year roll), not runtime-probed.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: settled and durable
