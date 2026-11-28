# Audit: ecosystem-credit-integrity farmer (v2, re-run against current source)

**Verdict: works end-to-end — not paper-only.** Enrollment is practice-gated, verification is evidence-backed and year-scoped, payment settles at verification/expiry, and both the permanence clawback and expiry helpers have live callers in the season loop. Credits enter NAV at a published weight. Remaining findings are evidence and interface-quality gaps.

**Lens:** ecosystem credit integrity; carbon/water-quality/biodiversity credits that reflect real stewardship. Out of scope: crop yield detail, livestock, commodity marketing, home life/succession.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads. Evidence: **[source-verified]**, **[runtime-probed]** (Node 26 `--experimental-strip-types`), **[committed-artifact]**. No live provider, no full CLI run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Enrollment](stage-2-enrollment.md)
3. [Accrual](stage-3-accrual.md)
4. [Verification](stage-4-verification.md)
5. [Permanence and expiry](stage-5-permanence-and-expiry.md)
6. [NAV](stage-6-nav.md)
7. [Profit](stage-7-profit.md)
8. [Findings and fixes](findings-and-fixes.md)

## Key design docs

- `lat.md/marketing-channels.md#Ecosystem markets` — enrollment, rates, clawback, expiry, NAV.
- `lat.md/environmental-systems.md#Environmental readiness integration` — stewardship practices and state-backed verification.
- `lat.md/community-welfare.md`, `lat.md/validity.md`; `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols (current line numbers)

`ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (26), `#ecosystemCreditUnits` (111), `#ecosystemEnrollmentRecordForSeason` (287), `#verifyEcosystemCredits` (247), `#verifyEcosystemCreditsForYear` (300), `#verifyEcosystemCreditsFromState` (336), `#ecosystemCreditsNavCents` (391), `#cancelEcosystemEnrollmentRecord` (412), `#expireEcosystemRecords` (449), `#expireEcosystemRecordsForState` (477), `#ecosystemCreditPaymentCents` (563), `#ecosystemNavCents` (574), `#ecosystemPermanenceClawback` (586); `land-enterprises.ts#enrollLandEnterprise` (132); `compliance.ts:250` Night caller; `scoring.ts:154,677,722,795,823,1041`; `tools/registry/advanced-systems.ts` (1385, 1557, 1627); `tools/registry/programs.ts:940`; `runner/lifecycle-drivers-environmental.ts:1014`.

## Bottom line

- **Works:** acreage accrual, practice/evidence-gated verification, one-season settlement option, live clawback and expiry with ledger posting, NAV inclusion.
- **Broken/missing for an agent:** counterfactual uses a traceability-credit proxy; two confusable enrollment paths; a free-text "credits settled" marker guards NAV; generic verify uses multi-year base; rejection omits the accepted action vocabulary.
- **Resolved since prior run:** none of the five formal findings were fixed; the "paper-only clawback/expiry" hypothesis was rejected again against current source.
