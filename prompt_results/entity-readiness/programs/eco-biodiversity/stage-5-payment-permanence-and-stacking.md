# Stage 5 — Payment, permanence and stacking

`ecosystemCreditPaymentCents` must pay once in `habitat-acre-year` units with no
caller price; `ecosystemPermanenceClawback` must debit a reversal inside the
five-year term; `ecosystemStackingConflict` must prevent the same acre-year from
also earning carbon or water-quality credits, the same habitat acre must not
also earn a pollinator-friendly certification, and `programStackingAllowed` must
stay confined to FSA/CRP/disaster programs (not ecosystem records).

## Evidence matrix

| Item | Source symbol / location | Behaviour | Evidence class |
|---|---|---|---|
| Payment formula | `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` (line 1070) | `round(credits × program.credit_price_cents)`; no caller price; `credits` below 0 or non-finite throws | source-verified |
| Unit | `creditsIssued` in `habitat-acre-year` (catalog `credit_unit`) via `ecosystemCreditUnits` (line 165) | rate `biodiversity = 1` credit/ac-yr; net of uncertainty | source-verified |
| Settlement price selection | `#ecosystemSettlementCents` (line 532) | explicit tool prices with the catalog; Night falls back to the verification quote; no caller amount | source-verified |
| Explicit settle | `advanced-systems.ts` `settle_ecosystem_credits` (line 2398) | `NOT_VERIFIED` if not verified, `ALREADY_SETTLED` if marker or ledger once key exists, `NOTHING_TO_SETTLE` if quote ≤ 0; posts `cash` debit vs `other_income` credit; writes settlement marker | source-verified |
| Night auto-settle | `#expireEcosystemRecordsForState` (line 973), called by `compliance.ts#sweepComplianceFilings` (line 346); and `financial-lifecycle.ts:250-300`, called by `lifecycle-night.ts#financialLifecyclesNight` | on a verified record whose end date passed, posts once via `ecosystemSettlementOnceKey`, stamps marker and notice, sets status `expired` | source-verified |
| Once key | `#ecosystemSettlementOnceKey` (line 573) | `ecosystem:<recordId>:<fieldId>:<verificationYear>` → **per record**, so two records on one field-year produce distinct keys (EB-01) | source-verified |
| Settlement marker | `#ecosystemSettlementMarker` (line 550); `#ecosystemCreditsSettled` (line 516) | note `'credits settled'` + `settledYearIndex/Day`; once set it is never cleared on re-verification (EB-04) | source-verified |
| Clawback math | `#ecosystemPermanenceClawback` (line 1094) | verified + `yearsHeld < permanenceYears` → `2 × paid`, `status cancelled`, reason `permanence_breach`; `reversalPct > 0` → `paid × pct / 100` | source-verified |
| Clawback posting | `programs.ts` `cancel_ecosystem_enrollment` (line 1701, ledger at 1764) | posts `fines` debit vs `cash`/`accounts_payable` credit, then a processor standing hit; uses `ecosystemYearsHeld` (line 1138) | source-verified |
| Clawback preview | `#ecosystemPendingClawbackCents` (line 1148) → `get_ecosystem_markets` | read-only projection, no mutation | source-verified |
| Ecosystem stacking | `#ecosystemStackingConflict` (line 398), `#ecosystemEnrollmentDuplicate` (line 412) | matches only `startedYearIndex === yearIndex`, so a multi-year record is invisible to a later-year claim (EB-06) | source-verified |
| Cross-program CRP | `programs.ts#crpConservationConflict` at enroll, verify, settle, expiry | blocks ecosystem claim on a CRP parcel/year | source-verified |
| FSA/CRP/disaster stacking | `programs.ts#programStackingAllowed` (line 108) | conflict set is arc/plc/crp/eqip only; never called for ecosystem records | source-verified |
| Certification overlap | `certifications.ts#certificationHabitatWorkRecorded` (line 423) | accepts any active ecosystem record whose practice contains `habitat` on a covered crop as pollinator-friendly habitat evidence (EB-07) | source-verified |
| NAV | `ecosystem-markets.ts#ecosystemNavCents` (line 1085), `#ecosystemCreditsNavCents` (line 882), `scoring.ts` (bucket haircut 0.5) | verified-unsettled record valued at credit payment; drops to 0 after settlement or ledger once key; doc says "net of the registry fee" but code does not subtract it (EB-11) | source-verified |

## End-to-end trace

- **Public tool / action**: `settle_ecosystem_credits` (domain `ecosystem_markets`, phase `*`; required `recordId`/`record_id` via alias), `cancel_ecosystem_enrollment` (domain `programs`, phase `M/A/E`), `get_ecosystem_markets` (read).
- **Registration / availability**: provider-visible; no state predicate or prerequisite.
- **Handler**: settle `advanced-systems.ts:2402-2500`; cancel `programs.ts:1720-1820`; Night expiry `compliance.ts:346` and `financial-lifecycle.ts:250`.
- **Engine mutation**: settle posts cash/other_income and writes the settlement marker; cancel updates record status/credits and posts the clawback fine; Night expire transitions status and auto-settles once.
- **Scheduler / Night caller**: `finance-system.ts` composes `financialLifecyclesNight` (line 158) and `settlementSweepsNight` (line 181); both call the ecosystem expiry path, deduped by the same once key.
- **Persisted state / invariants**: `assertEcosystemRecord` validates the settled pair, `creditsIssued`, `permanenceYears` and `settlementQuoteCents`; there is no invariant forbidding two active records on one field-year.
- **Observation / alert**: `get_ecosystem_markets` reports `navCents`, `pendingClawbackCents`, totals; `buildSalesObservationSlices` reports `settlementQuoteCents` and `enablingTool` (always settle). Settlement emits `ECOSYSTEM_CREDITS_SETTLED`; expiry emits `ECOSYSTEM_RECORD_EXPIRED`.
- **Ledger / NAV settlement**: `other_income` credited by payment; clawback debits `fines` with cash/AP credit; NAV bucket drops when settled (`ecosystemCreditsNavCents` checks marker and once key).
- **Exact source symbols**: `ecosystemCreditPaymentCents`, `ecosystemSettlementCents`, `ecosystemSettlementOnceKey`, `ecosystemSettlementMarker`, `ecosystemCreditsSettled`, `expireEcosystemRecordsForState`, `ecosystemPermanenceClawback`, `ecosystemYearsHeld`, `cancelEcosystemEnrollmentRecord`, `ecosystemStackingConflict`, `ecosystemEnrollmentDuplicate`, `ecosystemNavCents`, `ecosystemCreditsNavCents`, `programStackingAllowed`, `certificationHabitatWorkRecorded`.

## Stage verdict

**Partially functional.** The price arithmetic, unit, explicit and Night
settlement, once-guard and permanence clawback are real and state-bound; there is
no caller price. It is not fully functional because: the once key is per record
while the stacking guard only checks the start year, allowing the same field-year
to be paid twice (EB-01/EB-06); a settled record can never settle later
contract years (EB-04); and the same habitat acre can also satisfy the
`pollinator_friendly` certification (EB-07).

