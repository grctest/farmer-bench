# Findings and fixes — Eco carbon/cover program (`eco-carbon-cover`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- FA-01 is resolved (`fsaElectionDayFor`) and `tax.ts#applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX`/`recordedTaxElectionAssetClass`. CRP/fsa resolved items hold: `crpEnrollmentEffects` has a production caller in `leases.ts` and Night cash posts under the calibrated band.
- Eco-program resolved items hold: `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded` bind habitat/drift evidence to state; hand-built flags and caller prices are rejected by `ecosystemEvidenceValid`.

## Open findings

### EC-01 — Medium — No one-enrollment-per-field/season dedupe

source-verified. The carbon/cover enrollment path does not refuse a second enrollment for the same field and season.

**Fix:** Add a `(fieldId, season, practice)` dedupe key in the ecosystem enrollment authority.

**Positive regression:** A repeat enrollment returns `ALREADY_ENROLLED` with no second record.  
**Negative regression:** A different field or season enrolls normally; a forged key cannot bypass dedupe.

### EC-02 — High — No cross-program acre-year stacking gate

source-verified. Same acres can be claimed by more than one ecosystem program in a year.

**Fix:** Enforce an acre-year conflict check in `ecosystem-markets.ts` shared across program enrollments.

**Positive regression:** Overlapping acre-year claims are refused with a specific conflict code.  
**Negative regression:** Non-overlapping fields/years enroll and settle once.

### EC-03 — Medium — Short-term term keeps catalog 10-year permanence

source-verified. A season-term enrollment still reports the catalog 10-year permanence.

**Fix:** Project the effective term from the enrollment record rather than the catalog default.

**Positive regression:** A season-term enrollment publishes the season term and settles at term end.  
**Negative regression:** A forged term label cannot extend the payment window.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — carbon catalog authority, state-backed verification, catalog-price settlement, clawback and NAV bucket are live; one-enrollment dedupe, acre-year stacking, evidence authority and term projection remain at issue.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
