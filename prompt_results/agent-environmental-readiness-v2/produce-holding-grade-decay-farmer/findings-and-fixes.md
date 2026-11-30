# Findings and fixes — produce-holding-grade-decay-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (5)

### Medium — Consolidated observation has no produce row/projected grade [source-verified]
The consolidated observation payload carries no perishable produce row with holding hours, clamp condition and projected grade; VALUE_ADDED_PENDING_EXPIRY_DAYS (:1516) alerts exist but the decay projection the agent needs before a sale decision is absent.

**Fix:** Mirror produceHoldingLoss (:721) projected grade and clamp condition into the consolidated observation rows with the storage enabling tool.

**Positive regression:** The agent sees the same projected grade the Night decay and sale will apply.

**Negative regression:** A non-perishable lot shows no produce row; a forged clamp label cannot change the projection.

### Medium — No paired clamp counterfactual lens [source-verified]
No produce-holding-grade-decay-farmer lens exists in the runner drivers/baseline artifact, so the grade/price advantage of a cool humid clamp over warm holding is unproven.

**Fix:** Add a paired cropLens comparing clamped vs warm-held perishable lots at the same seed, asserting grade and NAV delta.

**Positive regression:** The clamped arm preserves a premium grade and nets more.

**Negative regression:** The warm arm decays once; lens id drift fails loudly.

### Low — Clamp scoping is narrow [source-verified]
ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255) is keyed to root clamp conditions only, so some perishable profiles cannot benefit from a clamp even though produceHoldingProfileForCrop (:687) exists for them.

**Fix:** Extend the clamp multiplier table to every profile returned by produceHoldingProfileForCrop or define a documented neutral default.

**Positive regression:** A clamped perishable of any catalog profile shows reduced decay.

**Negative regression:** An unmapped profile uses the neutral default, never an accidental zero loss.

### Low — Grade-discount coverage incomplete [source-verified]
Some decayed produce grades are not present in the grade-discount table, so a lowered grade may not change price at every outlet despite the decay write.

**Fix:** Ensure every grade emitted by postharvestProduceGrade (:98) has a discount entry and a sale caller uses it once.

**Positive regression:** A decayed grade lowers cash at spot and specialty outlets alike.

**Negative regression:** A premium grade is not docked; no double dockage across outlets.

### Low — Static clamp temperature [source-verified]
The clamp effect uses a fixed temperature rather than seeded holding weather, so a hot spell does not raise the decay multiplier inside a cool store.

**Fix:** Feed dailyWeather holding temperature into ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255) as a bounded modifier.

**Positive regression:** A hot spell slightly raises decay even in a clamp; a cool spell lowers it.

**Negative regression:** The modifier stays within its published band; no weather means the baseline multiplier.

## Resolved since the prior audit

- **Decay-to-lot write / catalog profile / harvest overlay / cool-clamp effect — RESOLVED.** crop-quality.ts#produceHoldingLoss (:721) writes persisted grade, #produceHoldingProfileForCrop (:687) selects the catalog curve, #harvestQualityOverlay is applied in crop-completion-harvest.ts, and ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255) reduces the decay multiplier. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- crop-quality.ts#produceHoldingLoss (:721), #produceHoldingProfileForCrop (:687), #ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER (:255), #harvestQualityOverlay **[source-verified]**
- postharvest.ts#postharvestProduceGrade (:98); crop-completion-harvest.ts (overlay call site) **[source-verified]**
- observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS=7 (:1516); tools/registry/storage.ts; scoring.ts#computeNav **[source-verified]**

