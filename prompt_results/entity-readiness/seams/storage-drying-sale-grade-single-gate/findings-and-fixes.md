# Findings and fixes — Storage → drying → sale-grade single-gate seam (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- Shared FSA/tax/eco resolved items hold (`fsaElectionDayFor`, `applyTaxElection`, `certificationHabitatWorkRecorded`, `activeHazardCount`); no runtime probe was performed.
- SD-01 is resolved: `lender.ts#recordWarehouseReceipt/#warehouseReceiptKey` stamp a single gate-bound receipt and the grade gate is shared by spot, elevator, logistics and Night outlets; `crop-quality.ts#publishedTestWeightBandForCrop` is the catalog-derived test-weight authority used by `harvestGradeForCrop`.

## Open findings

### CLN-01 — High — Overdraft distress fee compounds nightly

source-verified. The overnight distress-fee path can re-apply a fee on each Night tick to the same already-charged balance, so the advertised single fee compounds across days.

**Fix:** Guard the fee with a state-bound once-per-overdraft-episode marker in `engine/credit.ts` (keyed by the episode/date), reused by the Night caller.

**Positive regression:** One fee posts for an overdraft episode; a subsequent Night tick adds no second fee.  
**Negative regression:** A cleared-and-reopened overdraft charges once for the new episode; no cash mint.

### SM-03 — Medium — Advertised NAV delta does not match `computeNav`

source-verified. The seam's advertised NAV delta is computed on a different basis than `engine/scoring.ts#computeNav`, so the published figure and the scored bucket can disagree.

**Fix:** Compute the advertised delta from `computeNav` before/after the settlement and publish that figure.

**Positive regression:** The published delta equals the `computeNav` before/after difference.  
**Negative regression:** A caller-supplied delta is ignored; no bucket is invented.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — the seam's authority, gates, settlement and observation paths are source-present and once-guarded; the cross-cutting CLN-01 distress-fee and SM-03 NAV-delta gaps remain.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/lender.ts#recordWarehouseReceipt/#warehouseReceiptKey`, `engine/crop-quality.ts#publishedTestWeightBandForCrop/#harvestGradeForCrop/#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingDecision`, `engine/drying.ts#dryGrainLot`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
