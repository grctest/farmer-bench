# 05 — Night reconciliation

## Question

Trace the batched finance settlement and confirm cash still equals the ledger sum
at day close.

## Verdict

**Pass.** The Night finance composer runs the lending and obligations passes in a
fixed order, and the state after the night tick still has
`finance.cashCents === accountBalanceCents(ledger,'cash')` and passes the full
`assertStateInvariants` hub.

## Source trace

- Composer: `createFinanceSystem` (`src/farmbench/engine/finance-system.ts:128`)
  returns immediately outside the night phase, then runs the documented ordered
  passes including `interestAccrualNight` (line 180), `settlementSweepsNight`
  (line 181) and `covenantsNight` (line 190).
- Every Night pass calls `postLedgerEntry`, which runs `assertLedgerBalanced`
  on the produced ledger (`ledger.ts:264`).
- Tick-level guard: `runTick` calls `assertSummaryInvariants` on every tick
  (`tick.ts:109`), which checks the cash equality; the full hub runs at Night and
  when `validate` is on (`tick.ts:122`, `facade.ts:337`).
- Dispatcher guard: `assertStateInvariants(nextState)` runs after every
  state-changing tool call (`dispatcher.ts:1660`).

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `nightReconciliation`:

| Step | Clock | Postings | Cash | Ledger cash | Reconciled | Hub |
|---|---|---|---|---|---|---|
| Before | day 14 morning | 33 | 11,792,664 | 11,792,664 | true | ok |
| 1 | day 14 afternoon | 34 | 11,792,664 | 11,792,664 | true | ok |
| 2 | day 14 evening | 35 | 11,792,664 | 11,792,664 | true | ok |
| 3 (night close) | day 15 morning | 42 | 11,791,064 | 11,791,064 | true | ok |
| 4 | day 15 afternoon | 43 | 11,791,064 | 11,791,064 | true | ok |

- Night close added seven postings (interest accrual, term-loan interest, daily
  obligations) and updated `term_loan` 800,000 → 800,263 and `debtCents`
  500,120 → 500,240. Cash moved down 1,600c, and ledger cash moved with it.
- `assertStateInvariants` passed at every sampled phase (`hub.ok === true`).

## What works

- The Night batch is ledger-based, ordered and hash-order stable; each posting is
  individually balance-checked.
- Cash equality is enforced at tick and tool boundaries, so the Night cannot
  leave a stale `finance.cashCents` silently.
- Interest accrual and term-loan balances stayed reconciled across the close.

## Gaps

- The per-tick cheap tier `assertSummaryInvariants` checks cash equality but
  does not re-check the full journal-to-account projection; only the full hub
  (Night / validate) and `postLedgerEntry` do. This is by design for performance
  but means a direct forge of a ledger account row would not be caught until the
  next Night or validate. See F-03.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

