# 02 — Spot cash posting

## Question

Does a cash sale post to the ledger and move `finance.cashCents` by exactly the
same amount?

## Verdict

**Pass.** `sell_machine` (a cash asset sale on the public surface) moved
`finance.cashCents` by 312,375c and the ledger `cash` account by the same
312,375c in one balanced posting.

## Source trace

- `src/farmbench/tools/registry/machinery.ts:1503` (`sell_machine`) prices the
  machine from state and posts the cash proceeds.
- The engine's sale path uses `postLedgerEntry` and re-derives
  `finance.cashCents` with `accountBalanceCents(ledger, 'cash')`; every
  `postLedgerEntry` calls `assertLedgerBalanced` on the produced ledger
  (`src/farmbench/engine/ledger.ts:264`).
- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:123`) is
  the grain-specific spot outlet; the committed seed-1 `pulse_grain_sale`
  mechanic scenario exercises it (`sell_spot` code `OK`,
  `targetValueFlowCents: 46000`, `ledgerBalanced: true`).

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `spotCashPosting`:

| Field | Before | After |
|---|---|---|
| `financeCashCents` | 10,000,000 | 10,312,375 |
| `ledgerCashCents` | 10,000,000 | 10,312,375 |
| `reconciled` | true | true |
| `ledgerBalanced` | true | true |
| posting count | 1 | 2 |

- `sell_machine` returned `OK` with `proceedsCents: 312375`.
- `cashDeltaCents: 312375 === ledgerDeltaCents: 312375`.
- Posting `POST-000002` (`Equipment sale utility_tractor_75`) is balanced:
  - debit `cash` 312,375
  - credit `other_income` 312,375

## What works

- The cash leg and `finance.cashCents` move by the exact posting amount.
- The ledger stays balanced and the cash/journal projection is valid immediately
  after the tool call, because the dispatcher runs `assertStateInvariants` on the
  returned state (`dispatcher.ts:1660`).
- No caller-supplied price can overwrite the engine quote (the tool echoes
  `ignoredArgs`).

## Gaps

None for reconciliation. The only gap is observational: neither the tool result
nor the default observation exposes the resulting `ledgerCashCents` side by side
with `finance.cashCents` (F-01).

## Evidence class

`runtime-probed`, `source-verified`.

