# Findings and fixes — Eco biodiversity program (`eco-biodiversity`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- FA-01 is resolved (`fsaElectionDayFor`) and `tax.ts#applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX`/`recordedTaxElectionAssetClass`. CRP/fsa resolved items hold: `crpEnrollmentEffects` has a production caller in `leases.ts` and Night cash posts under the calibrated band.
- Eco-program resolved items hold: `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded` bind habitat/drift evidence to state; hand-built flags and caller prices are rejected by `ecosystemEvidenceValid`.

## Open findings

### EB-01 — High — No acre-year stacking gate for ecosystem credits

source-verified. Biodiversity credits can stack on the same acres/year as other ecosystem programs.

**Fix:** Add an acre-year conflict check shared by the ecosystem enrollment and settlement tools.

**Positive regression:** Overlapping acre-year claims are refused; no verification record is created.  
**Negative regression:** Distinct fields/years settle once at the catalog price.

### EB-02 — Medium — No one-enrollment-per-field/season dedupe

source-verified. A second enrollment on the same field/season is not refused.

**Fix:** Add a `(fieldId, season, practice)` dedupe key.

**Positive regression:** A repeat enrollment returns a specific code with no second record.  
**Negative regression:** Alias labels cannot bypass the dedupe.

### EB-03 — Medium — `remote_sensing` is an uncertainty default, not an evidence source

source-verified. The 5% remote-sensing uncertainty factor is engine-derived but is not backed by a filed imagery/observation record.

**Fix:** Require a filed evidence record for `remote_sensing` or document the default explicitly as advisory.

**Positive regression:** A filed imagery record backs the measurement.  
**Negative regression:** A hand-built `remote_sensing` label alone cannot self-attest evidence.

### EB-05 — Medium — Season term keeps catalog 5-year permanence

source-verified. Season-term enrollment still reports catalog 5-year permanence.

**Fix:** Project the effective term from the enrollment record.

**Positive regression:** Season-term enrollment publishes the season term.  
**Negative regression:** A forged term label cannot extend the settlement window.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — biodiversity catalog authority, state-backed verification, catalog-price settlement, clawback and NAV bucket are live; one-enrollment dedupe, acre-year stacking, evidence authority and term projection remain at issue.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationLowDriftTicketRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
