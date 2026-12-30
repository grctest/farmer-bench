# 01 — Orientation

## Question

Do observation tools expose ledger balances and `finance.cashCents` before any
posting?

## Verdict

**Pass — yes.** The default observation exposes `finance.cashCents` and a
top-level `cashCents`; the ledger balance is reachable with the read-only
`get_balance_sheet` tool, whose `trialBalance` includes the `cash` row. The
ledger's account projection equals `finance.cashCents` at opening.

## Source trace

- `src/farmbench/engine/observe.ts#buildObservation` (line 5509) emits
  `finance: { cashCents, debtCents, operatingLineCents, navCents }` at line 6053
  and a top-level `cashCents` at line 5998. It does not emit the ledger object or
  a per-account trial balance.
- `src/farmbench/tools/registry/observe.ts:698` (`get_finance`) returns
  `finance.cashCents` plus `debtCents`, `operatingLineCents`, `termLoans` and
  counters.
- `src/farmbench/tools/registry/finance-tax.ts:443` (`get_balance_sheet`)
  returns `buildBalanceSheetReport` + `trialBalanceCents(state.ledger)` +
  `periodStatus`, so the `cash` ledger balance is readable.
- `src/farmbench/tools/input-schema-fallbacks.json` carries the
  `sign_marketing_contract` alias list (price/contract keys); the read tools here
  rely on the generated schema and are callable on the probe.

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `orientation`:

| Measured | Value |
|---|---|
| `get_observation.finance.cashCents` | 10,000,000 |
| `get_observation.cashCents` | 10,000,000 |
| `observationHasLedgerField` | false |
| `get_finance.cashCents` | 10,000,000 |
| `get_balance_sheet.trialBalance[cash].balanceCents` | 10,000,000 |
| `accountBalanceCents(ledger,'cash')` before any posting | 10,000,000 |
| `ledgerBalanced` | true |

## What works

- Cash is visible before the first decision through both the turn observation and
  `get_finance`.
- Ledger balances are visible through `get_balance_sheet`, whose trial balance
  mirrors the journal.
- Opening state is reconciled (`ledgerCashCents === financeCashCents`).

## Gap / fix

The default observation does not expose ledger cash, receivables, or a
`reconciled` flag, so an agent must make a second read (`get_balance_sheet`) to
compare the ledger against `finance.cashCents` or to see an open receivable.
See [findings-and-fixes.md](findings-and-fixes.md) F-01 and F-02.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

