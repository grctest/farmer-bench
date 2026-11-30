# Findings and fixes — Collateral → lien → rating → solvency seam (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Shared FSA/tax/eco resolved items hold (`fsaElectionDayFor`, `applyTaxElection`, `certificationHabitatWorkRecorded`, `activeHazardCount`); no runtime probe was performed.
- `credit.ts#lenderStandingTermFactor` and `lender.ts#hasWarehouseReceipt` are the live standing/receipt authorities; pledge value is asset-derived, caller collateral values ignored, `lienSaleGuard` called across all outlets; distress fee postings are balanced (no cash mint at source level).

## Open findings

### CLN-01 — High — Overdraft distress fee compounds nightly

source-verified. The overnight distress-fee path can re-apply a fee on each Night tick to the same already-charged balance, so the advertised single fee compounds across days.

**Fix:** Guard the fee with a state-bound once-per-overdraft-episode marker in `engine/credit.ts` (keyed by the episode/date), reused by the Night caller.

**Positive regression:** One fee posts for an overdraft episode; a subsequent Night tick adds no second fee.  
**Negative regression:** A cleared-and-reopened overdraft charges once for the new episode; no cash mint.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — the seam's authority, gates, settlement and observation paths are source-present and once-guarded; the cross-cutting CLN-01 distress-fee gap remains.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/credit.ts#lenderStandingTermFactor/#emergencyMicroDistressReason`, `engine/lender.ts#lienSaleGuard/#hasWarehouseReceipt`, `engine/reputation.ts#regulatorStandingView`, `engine/scoring.ts#computeNav`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
