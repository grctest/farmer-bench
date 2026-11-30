# Findings and fixes — Eco water-quality program (`eco-water-quality`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- FA-01 is resolved (`fsaElectionDayFor`) and `tax.ts#applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX`/`recordedTaxElectionAssetClass`. CRP/fsa resolved items hold: `crpEnrollmentEffects` has a production caller in `leases.ts` and Night cash posts under the calibrated band.
- Eco-program resolved items hold: `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded` bind habitat/drift evidence to state; hand-built flags and caller prices are rejected by `ecosystemEvidenceValid`.

## Open findings

### EW-01 — High — No acre-year stacking gate for ecosystem credits

source-verified. Water-quality credits can stack on the same acres/year as other ecosystem programs.

**Fix:** Add an acre-year conflict check shared by the ecosystem enrollment and settlement tools.

**Positive regression:** Overlapping acre-year claims are refused; no verification record is created.  
**Negative regression:** Distinct fields/years settle once at the catalog price.

### EW-02 — Medium — No one-enrollment-per-field/season dedupe

source-verified. A second enrollment on the same field/season is not refused.

**Fix:** Add a `(fieldId, season, practice)` dedupe key.

**Positive regression:** A repeat enrollment returns a specific code with no second record.  
**Negative regression:** Alias labels cannot bypass the dedupe.

### EW-03 — Medium — `soil_test` measurement is not backed by a soil-test record

source-verified. `remote_sensing`/`soil_test` evidence is an uncertainty default rather than a filed measurement authority for this practice.

**Fix:** Require a filed soil-test record (via `soil.ts#createSoilTestRecord`) for `soil_test` evidence.

**Positive regression:** A valid soil-test record backs the measurement and credits settle.  
**Negative regression:** A hand-built `soil_test` label is refused with `MISSING_DOCUMENT`.

### EW-04 — Medium — Season term keeps catalog 3-year permanence

source-verified. Season-term enrollment still reports catalog 3-year permanence.

**Fix:** Project the effective term from the enrollment record.

**Positive regression:** Season-term enrollment publishes the season term.  
**Negative regression:** A forged term label cannot extend the settlement window.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — water_quality catalog authority, state-backed verification, catalog-price settlement, clawback and NAV bucket are live; one-enrollment dedupe, acre-year stacking, evidence authority and term projection remain at issue.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState/#ecosystemEvidenceValid/#ecosystemCreditsNavCents`, `engine/certifications.ts#certificationHabitatWorkRecorded`, `tools/registry/advanced-systems.ts`, `engine/scoring.ts#computeNav`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
