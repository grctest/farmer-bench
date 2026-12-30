# 10 — Settlement, ledger and NAV

## Scope

Verify `postLedgerEntry` posts the 5,000¢ debit exactly once, cash and NAV
reflect it at the same tick, `scoreFarmRun` accounts for it, it persists across
the next tick and the year boundary, and no second path recharges the same
consultation.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| One posting on booking | `postLedgerEntry(state.ledger, clock, 'Consultation: Union representative', [professional_fees debit 5000, cash credit 5000])` | source-verified | `src/farmbench/engine/consultation.ts:557-576` |
| Balanced | debits = credits = `feeCents`; `postLedgerEntry` throws if unbalanced | source-verified | `src/farmbench/engine/ledger.ts:176-191` |
| Cash reflects same tick | `finance.cashCents = accountBalanceCents(ledger, 'cash')` in the same returned state | source-verified | `src/farmbench/engine/consultation.ts:571-578` |
| NAV reflects | `navCore` starts with `cash: state.finance.cashCents`; no consultation asset re-valuation | source-verified | `src/farmbench/engine/scoring.ts:944`, `:1130` |
| `scoreFarmRun` accounts | `profitCents = terminal.total - opening.total` from NAV basis | source-verified | `src/farmbench/engine/scoring.ts:1408-1468` |
| Persists next tick | state is immutable; `runTick` spreads the state, no reconciliation rewrites `consultations` | source-verified | `src/farmbench/engine/tick.ts:101-118` |
| Persists year boundary | records are retained; the year rollover changes only the clock | source-verified | `src/farmbench/engine/clock.ts:139-144`; `consultation.ts:1430-1474` |
| No second recharge | the only other posting is cancellation reversal/forfeiture; no recurring charge | source-verified | `src/farmbench/engine/consultation.ts:1710-1765` |
| `professional_fees` account exists | ledger chart has `professional_fees` as expense | source-verified | `src/farmbench/engine/ledger.ts:117` |
| Cancellation refund/forfeit net | refund restores cash; forfeit reclassifies only | source-verified | `consultation.ts:1710-1765` |
| Ledger watermark hazard | same-tick post after `close_period` throws | **defect** | `ledger.ts:161-168` (URN-06) |

## Complete trace

- **Exposed:** booking/reporting tools are M/A/E and `*` reads.
- **Reachable:** cash ≥ 5,000.
- **Executed:** balanced posting at booking; no `onceKey` (dedupe is the record
  check plus the 90-day duplicate/`requestKey` guards).
- **Effective:** cash and NAV drop by 5,000c; the fee is an expense in
  `professional_fees`.
- **Observable:** balance sheet/trial balance and cash flow report.
- **Settled:** a second invocation with the same `requestKey` or same brief is
  rejected before posting; there is no cron/auto re-charge for consultations.
- **Year boundary:** the record persists; the fee remains in prior-year
  professional fees and in cumulative cash; `scoreFarmRun` uses terminal NAV so
  the expense reduces profit once.

## Verdict

**Fully functional** (source-verified; not runtime-probed).

## Findings

- URN-06 (Low): same-tick post after `close_period` throws (not NAV-breaking,
  but a harness error path).
