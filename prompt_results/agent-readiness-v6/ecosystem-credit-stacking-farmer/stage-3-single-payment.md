# Stage 3 — Single payment

## Scope

`verifyEcosystemCreditsForYear` and `ecosystemCreditPaymentCents` pay once per
verified program-year with no caller price and no cross-program duplicate.

## Verdict

**Fully functional at source level for one season.** Payment pricing is engine-
derived, verification is once-per-crop-year per record, cross-program stacking
is blocked by the shared enrollment guard, and settlement is once-only through
a ledger once-key. One cross-year stacking weakness remains (F5, Medium).

## Evidence matrix

| Gate | Public tool / action | Exact schema keys | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Verify once/year | `verify_ecosystem_credits` (`verify`) | `recordId` (required), `field_id`, `loggedActions`, `practice` | registry 1; phase `*`; no predicate | `verifyEcosystemTool` (`advanced-systems.ts:2299`) | `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:651`) returns the record unchanged when `lastVerificationYearIndex === yearIndex` | n/a | `lastVerificationYearIndex`/`lastVerificationDay` typed marker | `already_verified_this_year` | no payment at verify | `ecosystem-markets.ts:651–756` | source-verified |
| No caller price | `settle_ecosystem_credits` (`settle`) | `record_id` | registry 1; phase `*`; no predicate | `settleEcosystemTool` (`advanced-systems.ts:2398`) | `ecosystemCreditPaymentCents(program, credits)` (`:1070`) uses `program.credit_price_cents`; no price argument on the tool or record | explicit tool; Night expiry caller `expireEcosystemRecordsForState` (`:973`) and `advanceFinancialLifecycles` (`financial-lifecycle.ts:246`) | `settlementQuoteCents` fixed at verify; `ecosystemSettlementMarker` sets typed year/day + note | `ECOSYSTEM_CREDITS_SETTLED` notice | `cash` debit / `other_income` credit with once-key; NAV excludes settled | `ecosystem-markets.ts:532`, `:1070`, `:550` | source-verified |
| Once-only settlement | `settle_ecosystem_credits` | `record_id` | same | same | checks `ecosystemCreditsSettled(record)` and `hasLedgerOnceKey` on `ecosystemSettlementOnceKey` | same | typed `settledYearIndex`/`settledDay` | `ALREADY_SETTLED` | one posting per `ecosystem:<id>:<field>:<year>` | `ecosystem-markets.ts:516`, `:573`; `advanced-systems.ts:2423–2490` | source-verified |
| Cross-program duplicate | both enroll tools | see stage 1 | both call `ecosystemEnrollmentGuards` | — | `ecosystemStackingConflict` (`:398`) blocks a second active record on the same field/start year | n/a | active record set | `PROGRAM_CONFLICT` | no fee on reject | `ecosystem-markets.ts:398–470` | source-verified |

## Full trace

1. **Verify once.** `verifyEcosystemCreditsForYear` (`:651`) requires mandatory
   evidence, checks CRP conflict, cross-record stacking conflict, soil-test
   evidence, and returns the existing record unchanged when
   `record.lastVerificationYearIndex === input.yearIndex`. `verifyEcosystemCreditsFromState`
   also refuses with `FIELD_YEAR_SETTLED` when the settlement once-key already
   exists for the current year.
2. **Pricing.** `verifyEcosystemCredits` (`:591`) computes
   `creditsIssued = ecosystemCreditUnits(program, acres, 1, uncertainty)` and
   stores `settlementQuoteCents = ecosystemCreditPaymentCents(program, creditsIssued)`.
   `ecosystemCreditPaymentCents` (`:1070`) multiplies by
   `program.credit_price_cents` and throws on negative/NaN credits. No public
   tool accepts a price or credit quantity.
3. **Settlement.** `settle_ecosystem_credits` requires `status === 'verified'`,
   rejects a conflict with a filed CRP conservation record, refuses when a
   once-key is already in the ledger, then posts
   `cash` (debit) / `other_income` (credit) with the once-key and writes
   `ecosystemSettlementMarker` (note plus typed year/day).
4. **Night settlement.** Both
   `expireEcosystemRecordsForState` (`:973`, called by
   `settlementSweepsNight` → `sweepComplianceFilings`) and
   `advanceFinancialLifecycles` (`financial-lifecycle.ts:246`, called by
   `financialLifecyclesNight`) auto-settle an expiring verified record with the
   same once-key and marker, so a second caller cannot pay twice.
5. **No cross-program duplicate (in-season).** Both enrollment paths call
   `ecosystemEnrollmentGuards`; a verified record remains `active`
   (`ecosystemRecordActive` includes `verified`), so a second program on the
   same field-year is refused while it is active.

## Gaps

- **F5 (Medium):** the stacking guard keys on `startedYearIndex === yearIndex`.
  An active record enrolled in year 0 (e.g. a multi-year catalog contract, or a
  one-year record not yet expired) is not seen as a conflict when a new record
  starts in year 1, and `verifyEcosystemCreditsFromState` also scans
  `state.clock.yearIndex`. Both records can verify and settle in year 1 for the
  same field-year. Scenario: year 0 enroll+verify+settle A on F-001, do not
  cancel; year 1 re-enroll B on F-001 (allowed because A's `startedYearIndex`
  is 0); verify B and re-verify A before A's `endsDay` — two payments for the
  same field-year. Fix `ecosystemStackingConflict` to match active records
  whose term covers `yearIndex` (or `startedYearIndex <= yearIndex`).

## Economic arithmetic (source-verified, not a probe)

For the opening 40-acre field (`F-001`) on the standard ruleset:

| Program | Credits (40 ac, 1 yr) | Price | Gross | Registry fee | Gross margin |
|---|---|---|---|---|---|
| carbon cover | 14 | 1800 c/tCO2e | 25,200 c | 14,000 c | +11,200 c ($112) |
| water quality | 480 | 900 c/lb-N | 432,000 c | 10,000 c | +422,000 c ($4,220) |
| biodiversity | 40 | 2200 c/ac-yr | 88,000 c | 16,000 c | +72,000 c ($720) |

These are engine-derived from catalog constants; input (seed/fertilizer) costs
are not included. Water-quality dominates the enterprise, and its price/source
is only low-confidence (F9).

## Confidence

`source-verified` for verification, pricing, settlement and idempotency; the
fixed-seed 365-day dispatcher run was not executed.
