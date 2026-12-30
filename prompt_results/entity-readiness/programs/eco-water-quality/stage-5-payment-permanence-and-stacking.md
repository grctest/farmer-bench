# Stage 5 — Payment, permanence and stacking

Status: **Blocked by stage 4 (source-verified)**. The payment, clawback and
stacking seams exist and are state-bound, but no record can reach `verified`
(EWQ-01), so no payment is reachable today. Structural defects in this stage:
multi-year re-settlement (EWQ-04), overlap/once-key semantics (EWQ-03),
silent non-call on a post-permanence cancel (EWQ-09), duplicate Night
authorities (EWQ-10), and two NAV edge cases (EWQ-12, EWQ-13).

## Evidence matrix

| Check | Source symbol / path | Evidence class |
|---|---|---|
| Payment priced from the catalog, no caller price | `ecosystemSettlementCents(record, program)` → `ecosystemCreditPaymentCents(program, creditsIssued)` = `round(credits × credit_price_cents)` | source-verified |
| Program's own unit preserved | `creditUnit: program.credit_unit` (`lb-N-reduced`) stored at enrollment and on verify; payment is the unit-price conversion | source-verified |
| Explicit settle path | `settle_ecosystem_credits` requires `verified`, not already settled, no CRP conflict, no existing once key, positive payment | source-verified |
| At-most-once ledger posting | `ecoSystemSettlementOnceKey` + `hasLedgerOnceKey`; `postLedgerEntry(..., onceKey)` | source-verified |
| Marker shared by all settle paths | `ecosystemSettlementMarker` writes `note: 'credits settled'` + `settledYearIndex/Day` | source-verified |
| Wired Night settlement (catalog runs) | `advanceFinancialLifecycles` (`engine/financial-lifecycle.ts`) settles verified records at contract end when `ecosystemPrograms` is supplied (catalog runs via `catalogSystemOptions`) | source-verified |
| Second Night settlement hook | `expireEcosystemRecordsForState` called from `sweepComplianceFilings` (`engine/compliance.ts`) → `settlementSweepsNight` (`engine/finance/lending-night.ts`) | source-verified — **EWQ-10** |
| Settlement marker blocks later years | `ecosystemCreditsSettled` stays true after re-verification (marker is never cleared) | source-verified — **EWQ-04** |
| Permanence clawback | `ecosystemPermanenceClawback`: `< permanenceYears` → `2 × paid`, status `cancelled`; reversal percentage → proportional | source-verified |
| Clawback is a real cash/AP posting + standing hit | `cancel_ecosystem_enrollment` posts `fines` debit with `cash`/`accounts_payable` credit and calls `recordProcessorStanding` | source-verified |
| Permanence years | annual: `min(3, 3) = 3`; season: `min(3, 1) = 1` (EWQ-02) | source-verified |
| `yearsHeld` day-accurate | `ecosystemYearsHeld` subtracts a year when `clock.day < startedDay` | source-verified |
| Post-permanence cancel without reversal is a no-op | `ecosystemPermanenceClawback` returns `status: 'verified'`, `reason: 'none'`; `cancelEcosystemEnrollmentRecord` leaves the record `verified` while the tool returns `OK` with `cancelled: false` | source-verified — **EWQ-09** |
| Stacking across programs | `ecosystemStackingConflict` blocks same field + same *start year* only; `programStackingAllowed` gates FSA/CRP/disaster applications, not ecosystem records | source-verified — **EWQ-03** |
| Settlement once key field-year guarantee | `ecosystemSettlementOnceKey` includes `record.id`, so two records on one field-year do not share a key | source-verified — **EWQ-03** |
| NAV includes verified unsettled credits | `ecosystemCreditsNavCents` (scoring) excludes `ecosystemCreditsSettled` and once-key-settled; `ecosystemNavCents` (tool) checks only the marker | source-verified — **EWQ-12** |
| NAV fallback without catalog program | `defaultEcosystemCreditsCents` fallback checks only `note === 'credits settled'` | source-verified — **EWQ-13** |
| Pending clawback preview | `ecosystemPendingClawbackCents` in `get_ecosystem_markets` | source-verified |
| Contract-end alert / opportunity | `ecosystem_contract_end` in `observe-alerts.ts`; `sell_ecosystem_credits` opportunity (`profit-opportunities.ts`) | source-verified |
| Invariants | `assertEcosystemRecord` validates settlement fields, quote and term bounds | source-verified |

## Complete trace

1. **Verification quote.** On `verifyEcosystemCreditsForYear`, the record gets
   `creditsIssued = ecosystemCreditUnits(program, acres, 1, uncertainty)` and
   `settlementQuoteCents = ecosystemCreditPaymentCents(program, creditsIssued)`.
2. **Explicit settlement.** `settle_ecosystem_credits` (phase `*`, no
   prerequisite) checks `status === 'verified'`, `ecosystemCreditsSettled`,
   `crpConservationConflict`, `hasLedgerOnceKey(onceKey)` and
   `ecosystemSettlementCents > 0`, then posts `cash` debit / `other_income`
   credit with the once key, updates `finance.cashCents` from the ledger and
   writes `ecosystemSettlementMarker` on the record.
3. **Night settlement (path A).** `financialLifecyclesNight` →
   `advanceFinancialLifecycles` (with `ctx.ecosystemPrograms` from
   `catalogSystemOptions` in standard runs) settles a verified expiring record
   at `ecosystemSettlementCents(record, program)` with
   `ecosystemSettlementOnceKey(record)` and marks it `expired`; without the
   programs option it expires the record *without* payment.
4. **Night settlement (path B).** `settlementSweepsNight` →
   `sweepComplianceFilings` → `expireEcosystemRecordsForState` settles from
   `record.settlementQuoteCents` and posts `ECOSYSTEM_CREDITS_SETTLED` /
   `ECOSYSTEM_RECORD_EXPIRED` notices. Both paths share the once key, so the
   same record cannot double-pay.
5. **Permanence / clawback.** `cancel_ecosystem_enrollment` computes
   `yearsHeld = ecosystemYearsHeld(record, clock)`, calls
   `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback`, and
   posts `fines` debit with `cash`/`accounts_payable` credit plus a processor
   standing hit. `get_ecosystem_markets` previews the liability through
   `ecosystemPendingClawbackCents`.
6. **NAV.** `scoring.assembleNav` sums `ecosystemCredits` from
   `ecosystemCreditsNavCents` (catalog programs) or the quote fallback. Verified
   unsettled credits appear in NAV; settled records are cash.
7. **Observability.** `get_ecosystem_markets` returns each record with
   `navCents` and `pendingClawbackCents`; the sales slice publishes
   `settlementQuoteCents` and `terms`; a contract-end alert names
   `settle_ecosystem_credits`.
8. **Repeatability.** Once EWQ-01 is fixed, a second annual cycle would hit
   EWQ-04: after the first settlement, the record's settled marker persists and
   blocks the next year's settlement and NAV.

## Source-derived economics (not runtime)

- Registry fee: 250¢/acre (one-time).
- Credit rate: 12 units/acre-year; price 900¢/unit → 10,800¢/acre-year
  (≈ $108/acre) at 0% uncertainty.
- A 3-year contract: ≈ 32,400¢/acre gross (≈ $324) less 250¢ (≈ $2.50).
- A 1-year season contract: 10,800¢/acre gross less 250¢; early-exit clawback
  is 2× the paid amount while inside the (now 1-year) permanence window.
These are catalog arithmetic only and assume the verification gate can pass;
no observed settlement is claimed.
