# Findings and fixes — ecosystem-credit-integrity farmer (current-source re-run)

Severity-ranked, source-first. The clawback/expiry "paper-only" hypothesis was explicitly re-tested against current source and rejected again. Evidence: **[source-verified]**, **committed-artifact**.

## Medium — counterfactual uses a proxy seam [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:1017-1023` registers the lens as a `verificationLens` on `verification.traceabilityCreditCents`, not on `ecosystemCreditPaymentCents` or the ecosystem program NAV. A verified-vs-unverified traceability delta does not prove ecosystem credit integrity.
**Fix:** add a lens whose careful arm enrolls a real program and verifies with logged practice via `verifyEcosystemCreditsFromState`, whose neglect arm enrolls without evidence (rejected), reading `nav`/`cash`.

## Low — two easily confused enrollment paths [source-verified]

`enroll_ecosystem_market` (`tools/registry/advanced-systems.ts:1541`) issues credits, while `enrollLandEnterprise` (`engine/land-enterprises.ts:132`, tool at `tools/registry/land-enterprises.ts:44`) books a separate annual land-enterprise payment with no credits. Neither description carries a discriminator.
**Fix:** add a `programKind` discriminator to both tool descriptions/results.

## Low — free-text "credits settled" marker guards NAV [source-verified]

`ecosystem-markets.ts#ecosystemCreditsNavCents:391-409` filters on `(record.note ?? '') !== 'credits settled'` (`:399`); settlement writes that literal note (`advanced-systems.ts:1807`). A path that omits the note would double-count NAV.
**Fix:** add typed `settledYearIndex`/`settledDay` to `EcosystemMarketRecordState` and filter on it.

## Low — verification contract-year base can diverge from season horizon [source-verified]

`verifyEcosystemCredits:260` uses `input.record.contractYears ?? input.program.contract_years` (3–5 years). The live state-backed path (`verifyEcosystemCreditsForYear`, `:300`) issues exactly one year, mitigating this for the deployed tool, but the generic helper retains the multi-year base.
**Fix:** default the verify tool to one-year accrual, or surface `contractYears` in the verification result (`advanced-systems.ts:1670`).

## Low — accepted action labels not surfaced on rejection [source-verified]

`loggedActions` are agent-supplied strings; `verifyEcosystemCreditsFromState:336-353` rejects with `reasons:['invalid_evidence']` (`:353`) but does not echo the accepted vocabulary from `ecosystemEvidenceValid`.
**Fix:** echo accepted action labels in the verification tool result (`advanced-systems.ts:1670`, `ecosystem-markets.ts#ecosystemEvidenceValid`).

## Non-findings (verified working)

Rate/accrual authority (`ecosystemCreditUnits:111`), practice-gated enrollment (`ecosystemPracticeEligible`), evidence-backed year-scoped verification with a live tool caller (`verify_ecosystem_credits`, `advanced-systems.ts:1670`), single payment authority (`ecosystemCreditPaymentCents:567`), **live clawback caller** (`cancelEcosystemEnrollmentRecord` via `tools/registry/programs.ts:940`), **live expiry/settlement caller** (`expireEcosystemRecordsForState` via `compliance.ts:250`), manual settlement (`settle_ecosystem_credits`, `advanced-systems.ts:1752`) and NAV inclusion (`scoring.ts`) are all live. **[source-verified]**

## Previously reported, now resolved

None — all five formal findings still reproduce against current source. The prior non-finding that clawback/expiry might be paper-only was re-checked and remains rejected.

## Fix order

Ecosystem-credit lens → enrollment discriminator → typed settlement stamp → contract-year base → rejection vocabulary.
