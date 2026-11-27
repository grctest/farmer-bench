# Findings and fixes — ecosystem-credit-integrity farmer

Severity-ranked, source-first. The clawback/expiry "paper-only" hypothesis was explicitly tested against current source and rejected.

## Medium — counterfactual uses a proxy seam

`runner/lifecycle-drivers-environmental.ts:1014-1021` registers the lens as a `verificationLens` on `verification.traceabilityCreditCents`, not on `ecosystemCreditPaymentCents` or the ecosystem program NAV. A verified-vs-unverified traceability delta does not prove ecosystem credit integrity.
**Fix:** add a lens whose careful arm enrolls a real program and verifies with logged practice via `verifyEcosystemCreditsFromState`, and whose neglect arm enrolls without evidence (rejected), reading `nav`/`cash`.

## Low — two easily confused enrollment paths

`enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1385`) issues credits, while `enrollLandEnterprise` (`engine/land-enterprises.ts:132`, tool at `tools/registry/land-enterprises.ts:44`) books a separate annual land-enterprise payment with no credits.
**Fix:** add a `programKind` discriminator to both tool descriptions/results.

## Low — free-text "credits settled" marker guards NAV

`ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` filters on `note !== 'credits settled'`; a settlement path that omits the note would double-count NAV.
**Fix:** add typed `settledYearIndex/settledDay` to `EcosystemMarketRecordState` (`engine/state/advanced-systems-state.ts`) and filter on it.

## Low — verification contract-year base can diverge from season horizon

`verifyEcosystemCredits:261-265` uses `record.contractYears ?? program.contract_years` (3–5 years), so a full-season realization requires the one-season enrollment option (`ecosystemEnrollmentRecordForSeason`).
**Fix:** default the verify tool to one-year accrual within a 365-day run or surface `contractYears` in the verification result (`tools/registry/advanced-systems.ts:1514`).

## Low — accepted action labels not surfaced on rejection

`loggedActions` are agent-supplied strings; rejection gives `reasons:['invalid_evidence']` but not the expected vocabulary.
**Fix:** echo accepted action labels in the verification tool result (`tools/registry/advanced-systems.ts:1557`, `engine/ecosystem-markets.ts#ecosystemEvidenceValid`).

## Non-findings (verified working)

Rate/accrual authority (`ecosystemCreditUnits`, R-verified), practice-gated enrollment (`ecosystemPracticeEligible`), evidence-backed year-scoped verification with a live tool caller, single payment authority, **live clawback caller** (`cancelEcosystemEnrollmentRecord` via `programs.ts:940`), **live expiry/settlement caller** (`expireEcosystemRecordsForState` via `compliance.ts:250`), manual settlement, and NAV inclusion (`scoring.ts:154,677,722,1041`) are all live and functional.
