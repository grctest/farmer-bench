# Stage 9 - Profit, invariants and repeatability

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## No executed run

No fixed-seed 365-day year was run (source-only rules). The persona is recorded as **not
executed**; no committed forward-specific artifact exists to reconcile against.

## Invariants

- Every posting (delivery revenue, deferred receivable, shortfall buyback, fee, haircut)
  goes through `postLedgerEntry`, which rejects unbalanced entries; the branches reconcile
  (stage 3).
- `finance.cashCents` is re-derived from the ledger after each posting.
- `assertMarket` validates contract shape: unique ids, positive quantity/price, bounded
  dates, status-specific fields (`open` has zero delivery/settlement; `pending_payment` is
  deferred-pay and fully delivered with a positive receivable; `settled` is fully delivered
  with a settlement; `defaulted` has a shortfall and a settlement; excused statuses are
  handled), and gross - shrink = delivered within 1e-8.
- Deferred-pay receivable is a `receivables` ledger asset included in `computeNav` at par.
- The buyer-default branch writes `receivableCents: 0` and a settled status, so it cannot
  pay twice - if it were reachable.
- Year boundary: delivery/payment year indices are explicit; the deadline wall uses absolute
  ordinals.

## Repeatability

- A second contract cycle is possible: contracts are retained and new ids keep growing.
- Guard paths fail safely (stage 8).
- A terminal state is reachable in principle; no harness fault was found on the static path.

## Economics

- Technical support: partially supported.
- Economic viability: **not established**. The forward premium (+4.5% over spot) and the
  0.8 fallback for uncontracted discounted crops give a structural incentive to contract,
  but shortfall buyback, fees and standing effects can reverse it; no run or reference
  artifact proves a positive expected result, and one seed would not establish it.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Balanced postings | `#postLedgerEntry`; settlement branches | source-verified |
| Contract invariants exist | `invariants.ts#assertMarket` | source-verified |
| Receivable in NAV | `scoring.ts` `receivables` bucket | source-verified |
| No forward economics artifact | absence in `docs/reference` | source-verified (absence) |

## Verdict

Partially functional: settlement and NAV reconciliation are durable, repeatability is open,
but the dead buyer-default branch and mispriced roll limit the instrument. Economics not
established.
