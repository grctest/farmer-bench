# Findings and fixes — FSA ARC/PLC (`arc_plc`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- FA-01 is resolved: `programs.ts#fsaElectionDayFor` recovers the recorded election day instead of the current day (`engine/fsa.ts:75`).
- FA-03 drift is resolved: `tax.ts#applyTaxElection` posts a once-guarded keyed election via `TAX_ELECTION_PREFIX`/`recordedTaxElectionAssetClass`.
- The 'no production caller for `crpEnrollmentEffects`' premise is stale: `postFsaArcPlc` is wired at `engine/finance/lending-night.ts:130`.

## Open findings

### EQ-01/EQ-02 — High — EQIP rate band and caller-declared practice cost remain open (family carry-over)

source-verified. `engine/programs.ts#apply_grant`/`evaluateExtendedProgram` price from `definition.rateCentsPerAcre` constants and a caller-declared practice cost; the published band and the calibrated Night band can diverge, and cost is not fully state-derived.

**Fix:** Derive both rate and practice cost from catalog/calibration constants in `programs.ts` and reconcile with `finance/transfers-night.ts#grantReceiptsNight`.

**Positive regression:** A grant posts exactly the calibrated band rate and a state-derived practice cost once on the due day.  
**Negative regression:** A caller-supplied rate/cost is ignored or rejected; `RATES_PENDING`/`FUNDS_EXHAUSTED` remain non-destructive.

### EB-01/EW-01 — High — No cross-program acre-year stacking gate (family carry-over)

source-verified. `engine/programs.ts#programStackingConflict` covers `eqip:crp` but ecosystem-credit acre-year stacking is not uniformly gated across enrollments.

**Fix:** Add an acre-year conflict check shared by `evaluateExtendedProgram` and the ecosystem enrollment tools.

**Positive regression:** Two overlapping program enrollments on the same field/year are refused with a specific conflict code.  
**Negative regression:** Non-overlapping fields/years enroll normally; no cash is posted on rejection.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — `fsaEligibility`, recorded election day, tax election and Night settlement are live and once-guarded; EQIP rate/cost and acre-year stacking gaps remain in the matching program audits.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/programs.ts#fsaElectionDayFor/#postFsaArcPlc`, `engine/fsa.ts`, `engine/tax.ts#applyTaxElection/#recordedTaxElectionAssetClass`, `engine/finance/lending-night.ts:130`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
