# 06 — Balance computation

## Question

Does `accountBalanceCents` compute the authoritative ledger cash sum that must
equal `finance.cashCents`?

## Verdict

**Pass.** `accountBalanceCents(ledger,'cash')` reads the `cash` account row's
normal-direction balance (`debitsCents - creditsCents` for an asset), and both
the hub and the summary tier compare that exact value to `finance.cashCents`.

## Source trace

- `src/farmbench/engine/ledger.ts#accountBalanceCents` (line 418) looks up the
  chart-of-accounts type and returns
  `account.debitsCents - account.creditsCents` for assets/expenses (the `cash`
  account is `type: 'asset'`), or the credit net for liabilities/equity/income.
- `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` (line 282)
  uses `accountBalanceCents(state.ledger,'cash') !== state.finance.cashCents`
  (line 286) as the cheap per-tick guard.
- `src/farmbench/engine/state/invariants.ts#assertLedger` (line 1310) uses the
  same comparison at line 1312, plus the term-loan and operating-line
  reconciliations.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (line 438) additionally
  re-derives each account row from the posting journal and rejects any mismatch,
  so the cash account balance is not an independent counter.

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `balanceComputation`:

| Field | Value |
|---|---|
| `directLedgerCashCents` | 11,791,064 |
| `financeCashCents` | 11,791,064 |
| `equal` | true |
| cash account `debitsCents` | 12,072,375 |
| cash account `creditsCents` | 281,311 |
| `debits - credits` | 11,791,064 |
| posting count | 43 |

## What works

- The authoritative balance is read from the account's normal direction, not
  from a separate cash counter.
- `assertLedgerBalanced` projects the journal into accounts and rejects any
  forged row, so the cash balance is always journal-derived.
- The equality check used by the hub is the same `accountBalanceCents` call the
  rest of the engine reads for cash.

## Gaps

None for computation. Note that `accountBalanceCents` throws on an unknown
account id and an unregistered account; that is fail-closed behavior, not a gap.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

