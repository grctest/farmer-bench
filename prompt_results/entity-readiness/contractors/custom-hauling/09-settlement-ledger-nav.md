# Stage 9 — Settlement and ledger/NAV

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres; base locked cost 28,000c) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** One-shot posting and NAV treatment are correct in the ordinary path; recycled booking ids can defeat settlement in a later year.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 9.1 | The immediate hire debits `contractor_expense` and credits `cash` exactly once at `ratePerAcre × acres` | source-verified | `hire-contractor.ts` (777 cost, 1211–1223); `postLedgerEntry` validates balance (`ledger.ts:150-191`) |
| 9.2 | A future booking debits `contractor_expense`/credits `cash` once at Night for `amountCents` | source-verified | `coop-system.ts` (1414–1426); item removed (1435–1437); notice guard (1154–1155) makes a same-state replay a no-op |
| 9.3 | The separate delivery path posts its own freight/receivable once and never double-charges the hire | source-verified | `haul_load` posts freight to `marketing` (`logistics.ts:1230-1246`); `applyHaulWorkOrder` posts elevator handling to `storage` (`crop-haul.ts:555-564`); `settle_elevator` posts the ticket. None reads `contractor_expense` |
| 9.4 | `scoreFarmRun` counts the expense | source-verified | NAV reads cash (`scoring.ts#collectRawSums` 838–876, `computeNav` 1032–1038) and the pending booking through `outstandingObligationsCents` (1554–1585); profit is terminal minus opening NAV (`scoreFarmRun` 1291)
| 9.5 | +2 honouring is applied once | source-verified | `settleDueContractorBookings` (1427–1454) after removal; replay guard (1154–1155) |
| 9.6 | The booking record and expense survive the next tick | source-verified | Booking lives in `state.scheduled` until due; ledger postings are append-only |
| 9.7 | They survive the year boundary and a second cycle | source-verified | **Fail**: a booking due in a later year can reuse an id whose settlement notice persists, so `settleDueContractorBookings` skips it forever while NAV keeps counting it (HL-H2; `coop-system.ts:1154-1155`) |
| 9.8 | A pending booking is a NAV liability until settlement | committed-artifact + source-verified | `scoring.ts:1565-1575`; pinned by `tests/unit/entity-readiness/contractors-custom-hauling.test.ts` CH-05/CH-09 (test not run in this audit) |
| 9.9 | The immediate hire's cost is supported by a persisted record of what was bought | source-verified | **Fail**: only the ledger memo `Contractor ${service} ${field.id}` and an inert order remain (HL-M6) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor`; `cancel_contractor_booking`; real path `haul_load`/`settle_elevator`. |
| Registration and availability predicate | As stage 1. |
| Handler | `hireContractorToolEntry`; `cancel_contractor_booking`; Night `settleDueContractorBookings`. |
| Engine mutation | `postLedgerEntry`, `adjustReputation`, `scheduled` add/remove, `finance.cashCents` recomputed through `accountBalanceCents`. |
| Scheduler/Night caller | `labor-system.ts#runNightDomainPasses` (550–555) inside the `labor` system (order 9 of 16 before `markets` and `finance`). |
| Persisted state and invariants | Ledger postings; `scheduled` booking; `reputation`; notices. `assertStateInvariants` checks ledger cash equals `finance.cashCents` and notice-id uniqueness. |
| Observation/alert | `contractor_bookings`, `CONTRACTOR_BOOKING_SETTLED`/`FORFEITED` notices, deadlines with `amountCents`. |
| Ledger/NAV settlement | `contractor_expense` (expense), `cash`; AP on unaffordable forfeiture. |
| Exact source symbols | `postLedgerEntry`, `accountBalanceCents`, `settleDueContractorBookings`, `settleBookingForfeiture`, `outstandingObligationsCents`, `scoreFarmRun`. |
| Evidence class | source-verified; one committed-artifact reference-baseline check. |

## Detail

In the normal path the money is single-shot and balanced. At booking, nothing posts but NAV falls by the locked cost because the booking is counted as a payable. At Night on the due day the cash leg posts and the payable disappears, leaving NAV unchanged by the settlement itself. The 25% forfeiture path posts only the penalty and removes the remaining 75% liability, so NAV rises by the unowed remainder. The delivery path is separate: freight at `haul_load` (marketing), handling at completion (storage), and the receivable at `settle_elevator`; no account is shared with the hire.

The durability exception is the recycled booking id (HL-H2). Once a settlement notice exists for an id, every later booking with that id is silently skipped: no cost, no standing, no removal, forever. The locked cost stays in NAV as an obligation, the crew-days stay reserved, and the 32-booking cap leaks. Nothing in the yearly sweep clears it.

## Findings raised

- HL-H2 (High) — recycled booking id disables settlement in a later year.
- HL-M6 (Medium) — no durable record for an immediate hire.
