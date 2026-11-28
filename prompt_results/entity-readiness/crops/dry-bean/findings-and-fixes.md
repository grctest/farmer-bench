# Findings and fixes: Dry beans (`dry_bean`)

Severity rubric: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localised schema/document/helper drift).
Every current finding is **source-verified** against the checked-out source; no finding depends on a runtime probe that was not run. Items previously reported but now fixed are listed at the end and are not counted as current findings.

## F-BEAN-02 - Sclerotinia memory is live but the Ky stage key does not match the catalog peak

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: ROTATION_PATHOGEN_HOST_GROUPS maps sunflower and dry_bean to 'sclerotinia' with a 3-year interval. WATER_STRESS_KY.dry_bean uses 'pod_fill' while crops/dry_bean.json#water_sensitivity_peak='pod set'.

**Fix**: Align the catalog label or the Ky stage key (and waterStressStageFor mapping) so the published peak and the applied band share one name.

**Regression scenarios**:

- Positive: drought at pod set applies the 1.15 Ky
- Negative: the legume-credit and rotation paths remain unchanged

## F-BEAN-03 - No specialty programme entry despite contract-gated membership

**Severity**: Medium. **Evidence class**: source-verified.

**Evidence**: specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS has no dry_bean programme while timing-curves.ts#CONTRACT_GATED_CROPS (CONTRACT_DISCOUNTED_CROPS) includes dry_bean and catalog/crops.ts#SPECIALTY_CROP_IDS includes dry_bean.

**Fix**: Add a dry-bean food-grade programme with identity/quality gates and a price spread, or remove dry_bean from the contract-gated set.

**Regression scenarios**:

- Positive: an in-spec contracted lot earns the contracted band
- Negative: an unsigned lot takes the 0.8x fallback and cannot earn the premium

## F-BEAN-04 - Storage-sensitive branch and 18% gate not runtime-probed

**Severity**: Low. **Evidence class**: source-verified.

**Evidence**: isStorageSensitiveCrop is consumed by crop-quality.ts#advanceStoredCropQuality; the severe gate is in grain-handling.json and read by elevator.ts#elevatorReceivingGateFor. No dispatcher probe was run.

**Fix**: Run an authorised fixed-seed playthrough asserting accelerated rot under warm/wet holding and rejection above the severe gate.

**Regression scenarios**:

- Positive: a hot/wet bin loses more bushels than a cool/dry one
- Negative: a wet lot above the severe gate is rejected rather than settled

## Now-fixed items (removed from the current finding count)

- F-BEAN-01: Advertised 35 C drying-air ceiling has no live enforcement — RESOLVED — **fixed at current source**: drying.ts#MAX_DRYING_AIR_TEMP_C=35 with #effectiveDryingAirTempC (state-derived, not caller-named) and #heatDamageShare; tools/registry/storage.ts#dryingHeatDamageApplies stamps the heat_damaged grade with live callers (~662, ~731, ~816).
- The 35 C drying-air ceiling is NOW enforced via drying.ts#MAX_DRYING_AIR_TEMP_C / #heatDamageShare / #dryingHeatDamageApplies with live callers in tools/registry/storage.ts (previous High finding F-BEAN-01 resolved).
- Shared Sclerotinia pressure with sunflower is explicit in ROTATION_PATHOGEN_HOST_GROUPS with a 3-year dry-bean interval.
- The 60 lb/bu grain profile, 15% safe moisture and storage_sensitive branch are live.
