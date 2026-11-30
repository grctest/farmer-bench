# Findings and fixes — postharvest-don-mycotoxin-sample-grade-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (3)

### High — Spot sale prices with a profile-free index while reporting the profile-aware grade [source-verified]
tools/registry/markets-tool-sell-spot.ts computes mycotoxinRisk from a bare mycotoxinRiskIndex (:533) for price/dockage but derives spotGrade from the profile-aware grade path (:545-556), so the cash dockage and the reported grade can disagree on the same lot.

**Fix:** Use one profile-aware index (crop-quality.ts#donAdjustedMycotoxinRisk :1591 with publishedTestWeightBandForCrop :1830) for both the spot price dockage and the reported grade in markets-tool-sell-spot.ts.

**Positive regression:** A warm wet lot is docked once to sample grade in both cash and readout.

**Negative regression:** A cool dry lot keeps its grade and price; a caller price label is still ignored (spot price engine-controlled).

### Medium — Lot readout hardcodes 20 C and no catalog profile [source-verified]
The lot readout feeds a fixed 20 C into the index and does not select the catalog handling profile, so displayed risk can diverge from the settlement-time temperature/profile composition.

**Fix:** Read persisted lot temperature and resolve the crop's grainHandling profile in the readout, mirroring the settle path.

**Positive regression:** A hot lot shows a higher index than a cool one before sale.

**Negative regression:** Missing temperature/profile falls back to one documented value in both readout and settlement.

### Low — No paired cool-dry-bin counterfactual lens [source-verified]
No postharvest-don-mycotoxin-sample-grade-farmer lens exists in the runner environmental drivers/baseline reference artifact, so the cash advantage of a cool dry bin over warm wet holding is unproven.

**Fix:** Add a paired cropLens comparing cool dry holding against warm wet holding at the same seed, asserting sample-grade dockage and NAV delta.

**Positive regression:** The cool dry arm avoids sample dockage and nets more cash.

**Negative regression:** The warm wet arm is docked exactly once; lens id drift fails loudly.

## Resolved since the prior audit

- **Advisory-only mycotoxin seam — RESOLVED.** drying.ts#effectiveGradeForLot (:805) is called by markets.ts and markets-tool-sell-spot.ts:550, and crop-quality.ts#donAdjustedMycotoxinRisk (:1591) composes field DON into the index; the gate runs at every outlet. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- drying.ts#mycotoxinRiskIndex, #effectiveGradeForLot (:805) **[source-verified]**
- crop-quality.ts#donAdjustedMycotoxinRisk (:1591), #publishedTestWeightBandForCrop (:1830), #harvestGradeForCrop **[source-verified]**
- elevator.ts#buildSettlementTicket (:874) **[source-verified]**
- postharvest.ts#postharvestProduceGrade (:98); tools/registry/markets-tool-sell-spot.ts:533-556 **[source-verified]**

