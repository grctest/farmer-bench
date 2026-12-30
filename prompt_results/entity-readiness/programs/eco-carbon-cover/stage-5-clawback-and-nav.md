# Stage 5 — Clawback and NAV

## Scope

`ecosystemPermanenceClawback` debits a later reversal and credit value lands in
NAV once with a visible verification deadline.

## Verdict

**Partially functional.** The clawback helper, the cancel tool that posts it,
the NAV fold and the contract-end deadline alert all exist with live callers.
Three defects remain: the clawback charges 2× a quote that was never settled
(EC-03), the settlement once key is record-scoped not field-year-scoped
(EC-02), and no in-horizon verification/settlement deadline is surfaced
(EC-05/EC-08).

## Evidence matrix

| Check | Evidence | Anchor | Result |
|---|---|---|---|
| Permanence breach computes 2× the credit quote | `source-verified` | `ecosystemPermanenceClawback` → `paid * 2`, `status: 'cancelled'` | Pass |
| Reversal clawback applies a percentage | `source-verified` | `ecosystemPermanenceClawback` reversal branch | Pass |
| Clawback is debited as a real posting | `source-verified` | `cancel_ecosystem_enrollment` → `fines` debit / `cash` credit / `accounts_payable` credit | Pass |
| Clawback idempotency | `source-verified` | handler refuses `record.status === 'cancelled'`; no ledger once key | Partial — idempotent via status only |
| Clawback only charges settled credits | `source-verified` | `ecosystemPermanenceClawback` reads `creditsIssued`, not the settlement marker | **Fail (EC-03)** |
| Verified-unsettled credits land in NAV at par (holding) | `source-verified` | `scoring.ts#defaultEcosystemCreditsCents` → `ecosystemCreditsNavCents` → `ecosystemNavCents` | Pass (holding 1.0) |
| Forced-liquidation NAV haircuts the bucket at 0.5 | `source-verified` | `FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits = 0.5` | Pass |
| Settled records leave NAV | `source-verified` | `ecosystemCreditsNavCents` excludes `ecosystemCreditsSettled` and ledger once-key records | Pass |
| NAV reconciles and labels the bucket | `source-verified` | `NAV_BUCKET_BASES`, `reconcileNavBreakdown`, `get_nav_breakdown` (`observability.ts`) | Pass |
| Verification/settlement deadline visible | `source-verified` | `observe-alerts.ts` pushes `ecosystem_contract_end` at `endsYearIndex/endsDay` | Partial — end is ≥1 year out, outside the 60-day horizon; no verify deadline |
| Pending clawback is a projection only | `source-verified` | `ecosystemPendingClawbackCents` (no mutation) used by `get_ecosystem_markets` | Pass, but the projection also assumes paid |
| Multi-year NAV/receivable lifecycle | `source-verified` | one settled marker disables all later years | **Fail (EC-06)** |

## Full trace

- **Exposed** — `cancel_ecosystem_enrollment` (programs, order 24.5, `M/A/E`)
  with `recordId`/`record_id` and `reversalPct`; the cancel handler reads them.
- **Reachable** — requires a record that exists and is not already `cancelled`.
  No phase lock issue during the interactive phases.
- **Executed** — `ecosystemYearsHeld(record, state.clock)` →
  `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback` → if
  `clawbackCents > 0` posts `fines` debit and `cash`/`accounts_payable` credit,
  then records a processor standing hit.
- **Effective** — `record.status = 'cancelled'`, `creditsIssued = 0`,
  `ecosystemNavCents` becomes 0 immediately; a clawback above available cash
  spills to `accounts_payable`.
- **Observable** — `get_ecosystem_markets` returns `pendingClawbackCents` for
  every verified record (also when unsettled); the deadline alert names
  `settle_ecosystem_credits` even for `enrolled` records (EC-08).
- **Settled and durable** — the ledger posting is balanced; the cancelled
  record survives the invariant gate; `assertLedgerBalanced` runs from the hub.
- **Repeatable** — a second cancel returns `ALREADY_SETTLED`; the record never
  re-enters the active set.

## Clawback defect (EC-03)

`ecosystemPermanenceClawback` computes `paid` as
`ecosystemCreditPaymentCents(program, record.creditsIssued ?? 0)` and returns
`paid * 2` for a permanence breach — regardless of whether the record was ever
settled. A verified-but-unsettled record that is cancelled therefore charges
`2 × 25,200 = 50,400 c` even though the agent received `0 c`. The doc contract
says "claws back twice the paid amount".

The same issue appears in the read-only `pendingClawbackCents` projection in
`get_ecosystem_markets`, so clients show the overstated liability too.

## NAV chain

`verified` (unsettled) → `ecosystemNavCents` = credits × price → folded by
`computeDetailedNav` into `ecosystemCredits` (holding 1.0, forced 0.5), and
mirrored in `get_nav_breakdown` (`observability.ts`) and
`scoring.ts#defaultEcosystemCreditsCents`'s quote fallback.

`settled` → excluded from NAV because `ecosystemCreditsSettled(record)` is true;
cash is already posted. If a state carries the ledger once key but not the
marker, the fallback branch in `defaultEcosystemCreditsCents` ignores the key
and can double-count the receivable (EC-13).

## Next

Findings and fixes: [findings-and-fixes.md](findings-and-fixes.md).
