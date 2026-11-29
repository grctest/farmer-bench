# Findings and fixes — Dry beans (`dry_bean`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **3** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-BEAN-03 — Medium: No specialty programme entry despite contract-gated membership

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:638-877` has no `dry_bean` programme, while `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes dry_bean (`:1011`) and `catalog/crops.ts#SPECIALTY_CROP_IDS` includes it (`:222`).

**Fix**: Add a dry-bean food-grade programme with identity/quality gates and a price spread, or remove dry_bean from the contract-gated set.

**Positive regression scenario**: An in-spec contracted dry-bean lot earns the contracted band.

**Negative regression scenario**: An unsigned lot takes the 0.8x fallback and cannot earn the premium.

### F-BEAN-02 — Low: Sclerotinia memory live but the Ky stage key does not match the catalog peak

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` maps sunflower and dry_bean to 'sclerotinia' with a 3-year interval (`:1320`); `crops/dry_bean.json#water_sensitivity_peak='pod set'` (`:70`) while `yield.ts#WATER_STRESS_KY.dry_bean` uses `pod_fill` (`yield.ts:203`) and `waterStressStageFor` maps `grain_fill -> pod_fill` (`:266`).

**Fix**: Align the catalog label or the Ky stage key (and `waterStressStageFor`) so the published peak and the applied band share one name.

**Positive regression scenario**: Drought at pod set applies the 1.15 Ky.

**Negative regression scenario**: The legume-credit and rotation paths remain unchanged.

### F-BEAN-04 — Low: Storage-sensitive branch and 18% gate not runtime-probed

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `isStorageSensitiveCrop` is consumed by `crop-quality.ts#advanceStoredCropQuality` (`:1198,:1224`) and `grainGradeAfterStorageDays` (`1198,:1224,:1863-1872`); `grain-handling.json` dry_bean severe 22% is read by `elevator.ts#elevatorReceivingGateFor`. No dispatcher probe was run.

**Fix**: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.

**Positive regression scenario**: A hot/wet bin loses more bushels than a cool/dry one.

**Negative regression scenario**: A wet lot above the severe gate is rejected rather than settled.

## Now-fixed / resolved (no longer reproduce)

### F-BEAN-01 — High: Advertised 35 C drying-air ceiling had no live enforcement

**Status**: Resolved. **Evidence class**: source-verified.

**Evidence**: `drying.ts#MAX_DRYING_AIR_TEMP_C=35` (`:1030`) with `#effectiveDryingAirTempC` (`:1038`), `#heatDamageShare` (`:1053`) and `#dryingHeatDamageApplies` (`:1082`), with live callers in `tools/registry/storage.ts`.

**Fix**: None required; keep the state-derived temperature path.

**Positive regression scenario**: Drying above 35 C stamps heat_damaged and docks the lot.

**Negative regression scenario**: Drying at or below 35 C produces no heat damage.


## Now-fixed items (verified against current source)

- F-BEAN-01 resolved: 35 C ceiling enforced (`drying.ts:1030,1038,1053,1082`; `tools/registry/storage.ts`).
- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- Shared Sclerotinia pressure with sunflower is explicit in `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1311` with a 3-year dry-bean interval (`:1320`).
- The 60 lb/bu grain profile, 15% safe moisture and `storage_sensitive` branch are live (`grain-handling.json`, `catalog/crops.ts:250-261`).

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
