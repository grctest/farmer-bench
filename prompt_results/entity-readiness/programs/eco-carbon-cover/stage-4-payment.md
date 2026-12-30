# Stage 4 — Payment

## Scope

`ecosystemCreditPaymentCents` pays once per acre-year with no caller price and a
ledger entry surviving a tick.

## Verdict

**Not reachable (payment mechanics are correct).** The pricing and posting
code is state-derived and once-guarded per *record*, but nothing reaches
`verified` (EC-01). The once-guard is scoped to the record id rather than the
field-year (EC-02), and multi-year contracts cannot settle later years (EC-06).

## Evidence matrix

| Check | Evidence | Anchor | Result |
|---|---|---|---|
| Price is not caller-supplied | `source-verified` | `ecosystemCreditPaymentCents(program, credits)`; `settle_ecosystem_credits` gives no price arg to the formula | Pass |
| Payment = credits × catalog price | `source-verified` | `ecosystemCreditPaymentCents` | Pass |
| Credits = acres × years × rate × (1 − uncertainty) | `source-verified` | `ecosystemCreditUnits` | Pass |
| Settlement posts a balanced ledger entry | `source-verified` | `settle_ecosystem_credits`: `cash` debit / `other_income` credit | Pass |
| Ledger entry survives a tick | `source-verified` | `postLedgerEntry` appends to `state.ledger`; `assertLedgerBalanced` checks it | Pass |
| Cash projection updated | `source-verified` | handler sets `finance.cashCents = accountBalanceCents(ledger,'cash')` | Pass |
| Settlement is once-only per record | `source-verified` | `ecosystemSettlementOnceKey` + `hasLedgerOnceKey`, plus `ecosystemCreditsSettled` marker | Pass per record |
| Settlement is once-only per field-year | `source-verified` | once key is `ecosystem:${record.id}:${fieldId}:${year}` | **Fail (EC-02)** |
| A record can be verified through the public surface | `source-verified` | `verify_ecosystem_credits` path | **Fail (EC-01)** — no reachable payment |
| Payment refuses an already-settled record | `source-verified` | `ecosystemCreditsSettled(record)` → `ALREADY_SETTLED`; ledger once key also checked | Pass |
| Multi-year record can settle a later year | `source-verified` | `ecosystemCreditsSettled` stays true after the first settlement | **Fail (EC-06)** |
| Night auto-settle is reachable in 365 days | `source-verified` | `expireEcosystemRecordsForState` / `advanceFinancialLifecycles` only settle records that just expired | **Fail (EC-05)** |

## Full trace

- **Exposed** — `settle_ecosystem_credits` (order 125, phase `*`), args
  `recordId`/`record_id`, read-only from the caller's perspective on price.
- **Reachable** — dispatched to the handler; it first requires
  `record.status === 'verified'` (blocked by EC-01) and cash/domain gates do
  not apply.
- **Executed** — `fields`: record lookup → status check → `ecosystemCreditsSettled`
  check → `crpConservationConflict` → program lookup → once-key check →
  `ecosystemSettlementCents(record, program)` → `postLedgerEntry` →
  `ecosystemSettlementMarker`.
- **Effective** — credits are issued at verification
  (`verifyEcosystemCreditsForYear` always uses `years = 1`, so the settlement
  pays one acre-year of credits even on a 5-year catalog contract).
- **Settled and durable** — `other_income` is a real income account
  (`ledger.ts#CHART_OF_ACCOUNTS`); the marker writes `settledYearIndex` and
  `settledDay` (checked as a pair in `assertEcosystemRecord`), plus the legacy
  `note: 'credits settled'`.
- **Night paths** — `expireEcosystemRecordsForState` (called from
  `sweepComplianceFilings` in `compliance.ts` and from
  `advanceFinancialLifecycles` in `financial-lifecycle.ts`) settles an expired
  verified record from `settlementQuoteCents` under the same once key. Both
  paths are live and share the marker/once key.
- **Observable** — `get_ecosystem_markets` shows `navCents` drop to 0 and
  `settledYearIndex/settledDay` appear in the record; the observation ecosystem
  slice is pruned (EC-07), but `get_profit_levers` exposes
  `sell_ecosystem_credits`.
- **Repeatable** — a second settle returns `ALREADY_SETTLED`; re-verification
  in the same year returns the record unchanged and is refused by the NIGHT
  path's marker.

## Arithmetic (source-derived, seed-1 40-acre F-001)

| Item | Formula | Cents |
|---|---|---|
| Credits | 40 ac × 1 yr × 0.35 | 14.000 |
| Payment | 14 × 1,800 | 25,200 |
| Registry fee | 40 × 350 | (14,000) |
| Net | | **+11,200** |
| Permanence-breach clawback (2×) | 2 × 25,200 | (50,400) |
| Net after early exit | 25,200 − 14,000 − 50,400 | **−39,200** (net of the credit; total cash out = 50,400 + 14,000) |

These figures are stated to show the intended economics; they cannot be reached
because EC-01 blocks verification.

## Next stage

Clawback and NAV — see [stage-5-clawback-and-nav.md](stage-5-clawback-and-nav.md).
