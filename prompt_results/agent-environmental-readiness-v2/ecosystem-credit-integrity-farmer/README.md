# Audit: ecosystem-credit-integrity farmer (v2)

**Verdict: Ready end-to-end — not paper-only.** Enrollment is practice-gated, verification is evidence-backed and year-scoped, payment settles at verification/expiry, and the permanence clawback and expiry helpers both have live callers in the season loop. Credits enter NAV at a published weight.

**Lens:** ecosystem credit integrity; the edge is earning carbon/water-quality/biodiversity credits that reflect real stewardship. Scope excludes crop yield detail, livestock and commodity marketing.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** No full CLI season run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Enrollment](stage-2-enrollment.md)
3. [Accrual](stage-3-accrual.md)
4. [Verification](stage-4-verification.md)
5. [Permanence and expiry](stage-5-permanence-and-expiry.md)
6. [NAV](stage-6-nav.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/marketing-channels.md` — ecosystem credit channels and enrollment.
- `lat.md/environmental-systems.md` — stewardship practices generating credits.
- `lat.md/community-welfare.md`, `lat.md/validity.md` — standing and what the sim settles.
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`.

## Key source symbols

`engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:26`), `#ecosystemCreditUnits` (`:111`), `#verifyEcosystemCredits` (`:247`), `#verifyEcosystemCreditsForYear` (`:300`), `#verifyEcosystemCreditsFromState` (`:336`), `#cancelEcosystemEnrollmentRecord` (`:412`) → `#ecosystemPermanenceClawback` (`:586`), `#expireEcosystemRecords` (`:449`) → `#expireEcosystemRecordsForState` (`:477`), `#ecosystemCreditPaymentCents` (`:563`), `#ecosystemNavCents` (`:574`), `#ecosystemCreditsNavCents` (`:391`); `engine/compliance.ts:250` Night caller; `engine/scoring.ts:154,677,722,1041`; `tools/registry/advanced-systems.ts` ecosystem tools (`:1385,1514,1596`).

## Bottom line

**Works:** real acreage-based accrual, evidence-backed verification, year scoping, single-year settlement option, live clawback and expiry with ledger posting, and NAV inclusion.

**Gaps:** the published counterfactual is a `verificationLens` on a traceability-credit seam, not the ecosystem program itself; `enrollLandEnterprise` is a separate land-enterprise payment path that can be confused with ecosystem enrollment; all reference seeds are unprofitable.
