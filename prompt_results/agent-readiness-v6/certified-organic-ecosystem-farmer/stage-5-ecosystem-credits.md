# Stage 5 — Ecosystem credits

## Scope and fixture

`enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, registry fees, state-backed field/practice evidence, measurement uncertainty, permanence clawback, expiry and NAV carry; exactly one registration per public name and no shadowing between the annual and season paths.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening `standard` (40 ac `F-001`, corn base acreage); horizon 365 days, year 0. No dispatcher probe; `source-verified`.

## Stage verdict

**Partially functional.** The ecosystem loop is exposed (one registration per name), state-backed, settles once and carries to NAV. Four defects remain: the stacking/duplicate guard ignores multi-year coverage in later years (COEF-03, Medium), the annual enrollment accepts forged acres / missing practice (COEF-04, Medium), malformed verification permanently rejects a paid enrollment (COEF-05, Medium), and the primary readout omits the program catalogue (COEF-06, Medium).

## Registration uniqueness and annual-vs-season separation (source-verified)

- `enroll_ecosystem_market` is registered once (advanced-systems, order 117, domain `ecosystem_markets`, phase `*`).
- `enroll_ecosystem_market_season` is registered once (programs, order 24.4, domain `programs`, phase `M/A/E`).
- `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, `get_ecosystem_markets` each register once; `rg` over top-level `name:` lines shows no duplicate names anywhere in `src/farmbench/tools`.
- The two enrollment tools are distinct names; neither shadows the other. They share `ecosystemEnrollmentGuards` (duplicate + stacking) and `allocateEcosystemRecordId`, so a program-field-year cannot be enrolled twice across the two paths. The season tool sets `contractYears = ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (1); the annual tool keeps catalog `contract_years` (5/3/5).

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All six tools declared once with closed hand-written schemas; `verify_ecosystem_credits` requires `recordId`, `settle_ecosystem_credits` accepts `recordId`/`record_id`, `cancel_ecosystem_enrollment` accepts `recordId`/`record_id` + optional reversalPct. |
| Reachable | Pass | Opening field `F-001` has 40 acres; `ecosystemFieldPracticeEligible` accepts the required practice action once a completed `plant`/`fertilize` work order exists; fees are affordable at standard cash. |
| Executed | Pass | Enrollment charges the registry fee to `professional_fees`/`cash`, appends the record and advances the sequence; verification writes the state-derived credits; settlement posts `cash`/`other_income` once. |
| Effective | Partial | Evidence is field-bound and year-bound; credit math is correct and bounded; but the annual path accepts `acres_exceed_field`/missing practice as soft reason (COEF-04) and verification rejects permanently on a typo (COEF-05). |
| Observable | Partial | `get_observation.sales.ecosystem` publishes status, credits, terms, `evidenceLogged`, `settlementQuoteCents`, enabling tool; `get_ecosystem_markets` omits programs/terms (COEF-06). |
| Settled/durable | Pass | `ecosystemSettlementOnceKey` ledger guard + typed `settledYearIndex`/`settledDay` + note mirror; `assertEcosystemMarkets` bounds records, unique ids, dates; NAV bucket includes verified unsettled credits (forced haircut 0.5). |
| Repeatable | Partial | A second season is blocked from re-using the same field-year but the multi-year guard does not fire in year 1 (COEF-03); the one-year contract supports one verification per year. |

## Trace matrix

| Step | Tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol — evidence |
|---|---|---|---|---|---|---|---|---|---|
| Enroll (annual) | `enroll_ecosystem_market` — `programId`, `fieldId`, `cropId`, `practice`, `acres` (>0), `loggedActions` (echoed), `recordId` (echoed) | order 117, domain `ecosystem_markets`, phase `*` | annual handler | validates program/field/acres/practice; `ecosystemEnrollmentGuards`; `ecosystemEnrollmentRecord` (catalog contract years); CRP conflict; registry fee; record id from `allocateEcosystemRecordId` | none | `ecosystemMarkets.records` + `nextRecordSequence`; `assertEcosystemMarkets` | record appears in `get_ecosystem_markets`/observation | debits `professional_fees`, credits `cash` | `tools/registry/advanced-systems.ts#enroll_ecosystem_market` (2089); `ecosystem-markets.ts#ecosystemEnrollmentRecord` — `source-verified` |
| Enroll (season) | `enroll_ecosystem_market_season` — `programId`, `fieldId`, `cropId`, `practice`, `acres`, `measurementUncertaintyPct`; `recordId` echoed | order 24.4, domain `programs`, phase `M/A/E` | season handler | full `ecosystemFieldPracticeEligible` gate (incl. `acres_exceed_field`), CRP conflict, shared guards, `ecosystemEnrollmentRecordForSeason` (1 year) | none | same record array + sequence | same | same fee | `tools/registry/programs.ts#enroll_ecosystem_market_season` (1518); `ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` — `source-verified` |
| Verify | `verify_ecosystem_credits` — required `recordId`; `fieldId`/`field_id`, `loggedActions`, `practice` | order 124, domain `ecosystem_markets`, phase `*` | verify handler → `verifyEcosystemCreditsFromState` | evidence must resolve to a real field with `acres ≤ field.acres` and a same-year, work-order-bound log action; stacks/duplicate/CRP checked; `verifyEcosystemCreditsForYear` issues 1-year credits net of uncertainty; water requires current-year soil test, remote sensing adds +5% advisory if no fresh imagery | none | record `status: verified`, `creditsIssued`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`, `measurementAdvisory`; `assertEcosystemMarkets` bounds | result returns `accepted`, `reasons`; observation slice shows credits/terms | no cash at verify; NAV bucket includes verified unsettled | `tools/registry/advanced-systems.ts#verify_ecosystem_credits` (2299); `ecosystem-markets.ts#verifyEcosystemCreditsFromState` (758) — `source-verified` |
| Settle | `settle_ecosystem_credits` — `recordId`/`record_id` | order 125, domain `ecosystem_markets`, phase `*` | settle handler | requires `status === verified`, not settled, not CRP-conflicted, not already ledger-keyed; `paymentCents = ecosystemSettlementCents(record, program)`; marks `settled*` + note | explicit tool | `ecosystemMarkets.records` settlement marker + ledger once key | result `paymentCents`, notice `ECOSYSTEM_CREDITS_SETTLED` | debits `cash`, credits `other_income`; NAV bucket drops | `tools/registry/advanced-systems.ts#settle_ecosystem_credits` (2398) — `source-verified` |
| Auto-settle at contract end | no tool | `sweepComplianceFilings` invokes `expireEcosystemRecordsForState` every Night | `expireEcosystemRecordsForState` | records past `endsDay` become `expired`; verified/expired get auto-settled via the same quote and once-key; notice `ECOSYSTEM_RECORD_EXPIRED` | `engine/finance/lending-night.ts#settlementSweepsNight` → `compliance.ts#sweepComplianceFilings` (line 346) | same record + ledger | notices | cash/other_income once | `ecosystem-markets.ts#expireEcosystemRecordsForState` (973); `compliance.ts#sweepComplianceFilings` — `source-verified` |
| Cancel / clawback | `cancel_ecosystem_enrollment` — `recordId`/`record_id`, `reversalPct`/`reversal_pct` | order 24.5, domain `programs`, phase `M/A/E` | cancel handler | `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback`: verified record with `yearsHeld < permanenceYears` → clawback 2× paid (status cancelled); otherwise reversal % of paid; non-verified → plain cancel | none | record status `cancelled`, credits zeroed; fine ledger | result reports `clawbackCents`, `reason`, standing before/after | debits `fines`, credits cash/AP; standing hit | `tools/registry/programs.ts#cancel_ecosystem_enrollment` (1701); `ecosystem-markets.ts#ecosystemPermanenceClawback` — `source-verified` |
| NAV carry | none | `scoring.ts` | `computeDetailedNav` ← `ecosystemCreditsNavCents` (catalog) / fallback quote | sums verified, unsettled records; excluded after settlement; `ecosystemPendingClawbackCents` exposes liability separately | n/a | reads records + ledger once-keys | `get_ecosystem_markets` totals + pending clawback; observation `environmentalQuality.ecosystemCredits` | holding bucket basis (×1), forced ×0.5 | `ecosystem-markets.ts#ecosystemNavCents` (1085)/`#ecosystemPendingClawbackCents` (1148); `scoring.ts` — `source-verified` |

## Economies (source-derived, fixture)

Program terms (catalog): carbon cover-crop 0.35 credits/ac-yr @ 1,800c, fee 350c/ac; water-quality 12 @ 900c, fee 250c/ac (requires current-year soil test); biodiversity 1 @ 2,200c, fee 400c/ac (remote_sensing). On 40 acres, gross credit value is 25,200c (carbon), 432,000c (water), 88,000c (biodiversity); net after fees 11,200c / 422,000c / 72,000c. `ecosystemStackingConflict` allows only **one** active program per field-year, so on the single opening field the maximum in-season payoff is the water-quality program (subject to a soil test and a completed fertilize/cover-crop work order). Measurement uncertainty is capped at 100% and reduces credits linearly; remote sensing without fresh imagery adds a 5% advisory penalty.

## Findings

- COEF-03 (Medium): multi-year stacking guard ignores coverage.
- COEF-04 (Medium): annual enrollment accepts forged acres/missing practice.
- COEF-05 (Medium): malformed verification latches a year-long rejection.
- COEF-06 (Medium): `get_ecosystem_markets`/observation omit program terms and the season enabling tool.

