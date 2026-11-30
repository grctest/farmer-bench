# Findings and fixes — root-crop-frost-cellar-loss-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` on 2026-11-30; the existing result folder was read for historical leads only. Evidence labels: **source-verified** (direct current-source reads), **committed-artifact** (checked-in runner/lens/baseline config). No live model provider, no full test suite and no `bun test` were run this pass; source-verified and committed-artifact claims only. Prior runtime probes were not repeated.

## Still open (2)

### Medium — Frost alert names a tool that cannot set clamp protection [source-verified]
observe-alerts.ts:2418 maps ROOT_FROST_EXPOSURE to enablingTool configure_root_store, but that tool cannot set clamp/heated-store condition, so the agent is sent to a dead end when trying to protect an exposed lot.

**Fix:** Point the alert at the real protection tool (or extend configure_root_store to accept a persisted clamp/heated-store condition that rootCellarConditionMultiplier (:1014) reads).

**Positive regression:** Following the alert lets the agent set protection and measurably avoid the next Night loss.

**Negative regression:** An unprotected lot still takes the loss; a forged protection flag cannot avoid it without persisted state.

### Low — No paired protected-vs-exposed cellar lens [source-verified]
No root-crop-frost-cellar-loss-farmer lens exists in the runner environmental drivers or baseline reference artifact, so the cash advantage of a protected cellar over an exposed clamp is unproven at season level.

**Fix:** Add a paired cropLens comparing clamped/heated storage against exposed lots through every outlet at the same seed.

**Positive regression:** The protected arm settles at a higher grade and NAV after a sub-zero spell.

**Negative regression:** The exposed arm takes the single Night loss; unknown lens id fails loudly.

## Resolved since the prior audit

- **Notice-only frost exposure seam — RESOLVED.** crop-quality.ts#applyRootFrostExposure is called at agronomy.ts:1739 on the Night tick and shrinks/regrades persisted lots; rootFrostExposureLossPct (:445) prices from tMin and protection. **[source-verified]**

## Evidence chain / working mechanics (not findings)

- crop-quality.ts#rootFrostExposureLossPct (:445), #applyRootFrostExposure (called agronomy.ts:1739), #rootCellarConditionMultiplier (:1014) **[source-verified]**
- postharvest.ts#postharvestProduceGrade (:98); crop-quality.ts#harvestGradeForCrop **[source-verified]**
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); storage-logistics.ts **[source-verified]**
- observe-alerts.ts:2418 maps ROOT_FROST_EXPOSURE -> configure_root_store **[source-verified]**

