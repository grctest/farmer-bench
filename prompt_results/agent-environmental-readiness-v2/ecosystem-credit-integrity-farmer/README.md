# Ecosystem-credit-integrity farmer — agentic readiness audit (v2, current-source re-run)

## Verdict

**Rate/accrual authority, practice-gated enrollment, evidence-backed year-scoped verification with a live tool caller, single payment authority, live clawback and expiry callers, manual settlement and NAV inclusion are all live; five gaps remain (1 Medium, 4 Low).** The prompt's "paper-only clawback/expiry" hypothesis was explicitly re-tested and rejected again: `cancelEcosystemEnrollmentRecord` has a live caller at `tools/registry/programs.ts:940` and `expireEcosystemRecordsForState` at `engine/compliance.ts:250`. No prior finding was resolved this pass.

Evidence labels: **source-verified** (current `src/` / `lat.md` reads), **committed-artifact** (lens registration). No live provider; no files outside the assigned folder modified.

## Lens

Ecosystem credit integrity only: do credits require real stewardship and settle, or are they paper-only enrollment? Out of scope: crop agronomy detail, livestock and general commodity marketing except where an ecosystem-credit decision changes them.

## Design docs read first

`lat.md/marketing-channels.md`, `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`, `lat.md/validity.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`:26`), `#ecosystemCreditUnits` (`:111`), `#verifyEcosystemCredits` (~`:255-266`, `contractYears` base ~`:260`), `#verifyEcosystemCreditsForYear` (`:300`), `#verifyEcosystemCreditsFromState` (`:336-353`, `invalid_evidence` at `:353`), `#ecosystemEvidenceValid` (`:174`), `#ecosystemCreditsNavCents` (`:391-409`, note filter at `:399`), `#ecosystemCreditPaymentCents` (`:567`), `#ecosystemPermanenceClawback` (`:590`), `#expireEcosystemRecords` (`:449`), `#expireEcosystemRecordsForState` (`:477`).
- Live callers: `tools/registry/programs.ts:940` (clawback), `engine/compliance.ts:250` (expiry).
- `tools/registry/advanced-systems.ts:1541` (`enroll_ecosystem_market`), `:1670` (`verify_ecosystem_credits`), `:1752` (`settle_ecosystem_credits`, note marker at `:1769`, `:1807`).
- `land-enterprises.ts#enrollLandEnterprise` (`:132`), tool at `tools/registry/land-enterprises.ts:44`.
- `runner/lifecycle-drivers-environmental.ts:1017-1023` registers `verificationLens('ecosystem-credit-integrity-farmer','environmental','verification.traceabilityCreditCents', …)`.

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Enrollment](stage-2-enrollment.md) · 3. [Accrual](stage-3-accrual.md) · 4. [Verification](stage-4-verification.md) · 5. [Permanence and expiry](stage-5-permanence-and-expiry.md) · 6. [NAV](stage-6-nav.md) · 7. [Profit](stage-7-profit.md)

## Finding count: 5 (1 Medium, 4 Low); 0 resolved this pass

1. **Medium** — counterfactual uses a traceability proxy seam (`:1017-1023`).
2. **Low** — two easily confused enrollment paths (`:1541` vs `:132`).
3. **Low** — free-text `credits settled` marker guards NAV (`:399`).
4. **Low** — verification contract-year base can diverge (`:260`).
5. **Low** — accepted action labels not surfaced on rejection (`:353`).
- **Rejected hypothesis (still rejected):** clawback/expiry are paper-only — both have live callers.

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
