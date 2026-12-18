# Stage 3 — Single payment

**Verdict: Partially functional.** Verification is capped at one year per record, and every payment path writes one typed settlement marker plus one ledger once-key `ecosystem:<fieldId>:<year>`. The remaining gap is that two Night authorities decide independently which record settles and at what price (EC-05, Medium).

## Intent from the design docs (source-verified)

`lat.md/marketing-channels.md#Ecosystem markets` says settlement "stamps typed year/day fields alongside the note once-guard", that `ecosystemCreditPaymentCents` settles cash with no caller price, and that `ecosystemStackingConflict`/`ecosystemEnrollmentDuplicate` "guard one claim per field-year and one enrollment per program-field-year". `lat.md/enterprise-economics.md#Chains and sale paths` establishes the general rule that the engine quote, not a caller price, is authoritative.

## Evidence matrix

| Item | Public tool / action + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Per-year verify | `verify_ecosystem_credits` | order 124, phase `*` | `verifyEcosystemCreditsForYear` | writes `lastVerificationYearIndex/Day`, one year of credits, quote | — | record + invariant | result reasons | no cash | `ecosystem-markets.ts#verifyEcosystemCreditsForYear` (L535-626) | source-verified |
| Price | none (engine helper) | engine | `ecosystemCreditPaymentCents(program,credits)` | none | — | `credit_price_cents` from catalog; caller cannot pass a price | — | `round(credits × credit_price_cents)` | `ecosystem-markets.ts#ecosystemCreditPaymentCents` (L931-939) | source-verified |
| Explicit settle | `settle_ecosystem_credits` — `recordId` (schema key present) | order 125, phase `*` | `settleEcosystemTool` | marker `settledYearIndex/Day` + note | none | `ecosystemCreditsSettled`, once-key | `NOTICE-ECOSYSTEM-SETTLED-<id>` only on auto paths | debit `cash`, credit `other_income`, once key | `advanced-systems.ts#settleEcosystemTool` (L2294-2396) | source-verified |
| Night settle A | engine-side | `expireEcosystemRecordsForState` via `sweepComplianceFilings` (`compliance.ts:321`) | auto-settle at term end | same ledger post + notice | **yes (compliance Night)** | marker + once-key | `ECOSYSTEM_CREDITS_SETTLED` | same | `ecosystem-markets.ts#expireEcosystemRecordsForState` (L834-928) | source-verified |
| Night settle B | engine-side | `advanceFinancialLifecycles` (`financial-lifecycle.ts:246-315`) | auto-settle at term end | same ledger post + notice | **yes (finance Night)** | marker + once-key | `ECOSYSTEM_CREDITS_SETTLED` | same, but price from `program` and **no CRP check** | `financial-lifecycle.ts:246-315` | source-verified |
| Once-key | none (engine helper) | engine | `ecosystemSettlementOnceKey(record,year)` | none | — | `ecosystem:<fieldId>:<year>` (falls back to `record.id` when no field/year) | — | `postLedgerEntry` refuses a repeated key | `ecosystem-markets.ts#ecosystemSettlementOnceKey` (L457-472), `ledger.ts:169-174` | source-verified |
| NAV carry | scoring | `ecosystemCreditsNavCents` (read) | `defaultEcosystemCreditsCents` / pricers | read only | — | verified, unsettled, not ledger-settled | `get_nav_breakdown` | holding at par, forced-liquidation haircut 0.5 | `ecosystem-markets.ts#ecosystemCreditsNavCents` (L747-766), `scoring.ts:279-310,820-822` | source-verified |

## Full trace (source-verified)

1. `verifyEcosystemCreditsForYear` guards `lastVerificationYearIndex === input.yearIndex` (L599-601) so one record issues one year's credits. It rejects cross-program conflicts (L566-581), missing soil test (L583-594), and sets advisory uncertainty for missing imagery (L595-609).
2. `ecosystemCreditPaymentCents` (L931) is the single price authority: `round(credits × program.credit_price_cents)`. No handler arg carries a price.
3. Every payment path writes `ecosystemSettlementMarker` (typed `settledYearIndex`/`settledDay` + note mirror, L434-444) and posts the ledger with `ecosystemSettlementOnceKey`. The explicit tool (`advanced-systems.ts:2347-2352`) checks `ecosystemCreditsSettled`, CRP conflict, once-key, and `paymentCents>0` before posting. The compliance-Night path repeats all of those (`ecosystem-markets.ts:850-869`). `postLedgerEntry` itself refuses a duplicate key, so cross-path double payment is impossible.
4. Multiple records on the same field-year still cannot pay twice: the once-key uses `fieldId:year`, not `record.id`. `ecosystemCreditsNavCents` filters any record whose field-year key is already in the ledger (L751-757), so NAV also drops both after one payment.

## Resolved item (do not re-report)

- **Settlement once-guard is a note marker** — resolved. The note is now only a legacy mirror; dedupe is the typed ledger once-key `ecosystemSettlementOnceKey` used by all three paths (`ecosystem-markets.ts:400-408,457-472`; `advanced-systems.ts:2347-2372`; `ecosystem-markets.ts:868-883`; `financial-lifecycle.ts:279-280`). Current source confirmed.

## Open finding

**EC-05 (Medium): two Night authorities disagree.** `advanceFinancialLifecycles` (`financial-lifecycle.ts:246-315`) and `expireEcosystemRecordsForState` (`ecosystem-markets.ts:834-928`) both run each Night and both settle/expire ecosystem records. They differ:
- price: financial-lifecycle uses `ecosystemSettlementCents(record, program)` with `options.ecosystemPrograms ?? []`; the ecosystem pass uses the quote fixed at verification (`ecosystemSettlementCents(record)`).
- conflict: the ecosystem pass checks `crpConservationConflict` (L862-867); financial-lifecycle checks none.
- ordering: whichever runs first decides. If financial-lifecycle sees a verified record with no program, it marks it `expired` without paying (L298-313); the ecosystem pass then sees the previous status `expired` and refuses to pay (L850-856). The shared once-key prevents double pay, but it cannot resurrect a missed payment. The source comment "One settlement price shared by the explicit tool and both Night passes" (`ecosystem-markets.ts:410-415`) is not accurate today.

Fix/regressions: `findings-and-fixes.md#EC-05`.

## Gate assessment

- **Exposed/Reachable/Executed:** pass — one explicit settle tool, two Night callers, single price function, single once-key.
- **Effective:** partial — price and conflict truth differ by caller (EC-05).
- **Settled/durable:** pass — one ledger post per field-year; NAV reads the same marker.

**Evidence class:** all rows source-verified; no runtime probe. `docs/reference/**` artifacts were not consulted as proof of today's behaviour.
