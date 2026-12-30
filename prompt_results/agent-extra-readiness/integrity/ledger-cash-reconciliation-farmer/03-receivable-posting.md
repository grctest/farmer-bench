# 03 — Receivable posting

## Question

Does a deferred payment post a receivable without disturbing cash, then settle it
into cash at Night?

## Verdict

**Pass.** A `deferred_pay` marketing contract delivered grain into
`receivables` with cash unchanged, and the payment-day evening tick settled the
receivable into cash and cleared the contract.

## Source trace

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:862`)
  creates a `deferred_pay` contract.
- Contract delivery runs in the live market tick:
  `src/farmbench/engine/market-system.ts:569` calls
  `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:973`)
  on every phase with `context.completedClock`.
- For a `deferred_pay` contract, delivery settles the lot to
  `proceedsAccountId 'receivables'` (`marketing-contracts.ts:1431`), so the
  delivery posting debits `receivables` and credits `crop_sales`; cash is not
  touched.
- On `paymentDay` during the evening tick (`marketing-contracts.ts:1004-1014`),
  the settlement posting debits `cash`, credits `receivables`, carries the
  `DEFERRED-PAY:<contractId>` once-key, and marks the contract `settled`
  (`marketing-contracts.ts:1030-1055`).
- Both postings go through `postLedgerEntry`, which calls
  `assertLedgerBalanced` (`ledger.ts:264`).

## Runtime probe evidence (`--seed 1`)

From `probes/probe-ledger-cash.seed1.out` → `receivablePosting`,
`receivableSettlement`:

Setup: the probe added one synthetic 5,000 bu corn lot (no finance/ledger edit).

| Step | Cash | Ledger cash | Receivables | Reconciled |
|---|---|---|---|---|
| After sign (day 1 morning) | 10,312,375 | 10,312,375 | 0 | true |
| After delivery (day 1 evening) | 10,312,375 | 10,312,375 | 460,000 | true |
| After settlement (day 6 morning) | 10,694,268 | 10,694,268 | 0 | true |

- Delivery posting `POST-000005`:
  - debit `receivables` 460,000
  - credit `crop_sales` 460,000
  - `cashUnchangedOnDelivery: true`
- Settlement posting `POST-000009` (`Deferred payment received: FWD-0-1-0001`):
  - debit `cash` 460,000
  - credit `receivables` 460,000
- Contract `FWD-0-1-0001` status: `settled`; `receivableCents: 0`.

Note: the probe field `cashIncreasedByReceivable` compares `afterSettlement` to
`afterDelivery` across several intervening days, so it is `false` because normal
daily postings also moved cash. The settlement posting itself is exactly
+460,000c to cash, as shown in `POST-000009`.

## What works

- Receivable creation has zero cash impact; the `receivables` asset balance
  carries the deferred revenue.
- Settlement is live, automatic, once-keyed and ledger-balanced.
- The contract state (`settled`, `receivableCents: 0`) matches the ledger.

## Gaps

- Receivables are not exposed in `get_observation.finance`, so the agent cannot
  see an open deferred payment without reading `get_balance_sheet` (F-02).
- The obligation to reach `paymentDay` evening is not surfaced as an upcoming
  obligation action; settlement is silent unless the agent reads notices or the
  balance sheet.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`.

