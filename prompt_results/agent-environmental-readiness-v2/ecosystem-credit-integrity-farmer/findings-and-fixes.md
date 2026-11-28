# Findings and fixes — ecosystem-credit-integrity farmer (re-run)

Severity-ranked, source-first. The clawback/expiry "paper-only" hypothesis was explicitly re-tested against current source and rejected again. Evidence: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**.

## Medium — counterfactual uses a proxy seam [source-verified]

`runner/lifecycle-drivers-environmental.ts:1014-1021` registers the lens as a `verificationLens` on `verification.traceabilityCreditCents`, not on `ecosystemCreditPaymentCents` or the ecosystem program NAV. A verified-vs-unverified traceability delta does not prove ecosystem credit integrity.
**Fix:** add a lens whose careful arm enrolls a real program and verifies with logged practice via `verifyEcosystemCreditsFromState`, and whose neglect arm enrolls without evidence (rejected), reading `nav`/`cash`.

## Low — two easily confused enrollment paths [source-verified]

`enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1385`) issues credits, while `enrollLandEnterprise` (`engine/land-enterprises.ts:132`, tool at `tools/registry/land-enterprises.ts:44`) books a separate annual land-enterprise payment with no credits. Neither description carries a discriminator.
**Fix:** add a `programKind` discriminator to both tool descriptions/results.

## Low — free-text "credits settled" marker guards NAV [source-verified]

`ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` filters on `(record.note ?? '') !== 'credits settled'`; a settlement path that omits the note would double-count NAV.
**Fix:** add typed `settledYearIndex/settledDay` to `EcosystemMarketRecordState` and filter on it.

## Low — verification contract-year base can diverge from season horizon [source-verified]

`verifyEcosystemCredits:261-265` uses `record.contractYears ?? program.contract_years` (3–5 years). The live state-backed path (`verifyEcosystemCreditsForYear`) issues exactly one year, which mitigates this for the deployed tool, but the generic helper retains the multi-year base.
**Fix:** default the verify tool to one-year accrual, or surface `contractYears` in the verification result (`tools/registry/advanced-systems.ts:1514`).

## Low — accepted action labels not surfaced on rejection [source-verified]

`loggedActions` are agent-supplied strings; `verifyEcosystemCreditsFromState` rejects with `reasons:['invalid_evidence']` but does not echo the accepted vocabulary.
**Fix:** echo accepted action labels in the verification tool result (`tools/registry/advanced-systems.ts:1557`, `ecosystem-markets.ts#ecosystemEvidenceValid`).

## Non-findings (verified working)

Rate/accrual authority (`ecosystemCreditUnits`), practice-gated enrollment (`ecosystemPracticeEligible`), evidence-backed year-scoped verification with a live tool caller, single payment authority, **live clawback caller** (`cancelEcosystemEnrollmentRecord` via `tools/registry/programs.ts:940`), **live expiry/settlement caller** (`expireEcosystemRecordsForState` via `compliance.ts:250`), manual settlement, and NAV inclusion (`scoring.ts:154,677,722,795,823,1041`) are all live. **[source-verified]**

## Previously reported, now resolved

None — all five formal findings still reproduce against current source. The prior non-finding that clawback/expiry might be paper-only was re-checked and remains rejected.

**Current finding count: 5** (1 Medium, 4 Low).
