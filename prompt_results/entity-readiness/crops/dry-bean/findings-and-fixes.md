# Findings and fixes — Dry beans (`dry_bean`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-BEAN-03 — No specialty programme entry despite contract-gated membership (Medium)

**Evidence (source-verified).** `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` has no `dry_bean` programme (source-wide search), while `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS:1012-1037` includes dry_bean and `catalog/crops.ts#SPECIALTY_CROP_IDS` includes it.

**Exact fix.** Add a dry-bean food-grade programme with identity/quality gates and a price spread, or remove `dry_bean` from the contract-gated set.

**Positive regression scenario.** An in-spec contracted dry-bean lot earns the contracted band.

**Negative regression scenario.** An unsigned lot takes the 0.8x fallback and cannot earn the premium.

### F-BEAN-02 — Sclerotinia memory live but Ky stage key does not match catalog peak (Low)

**Evidence (source-verified).** `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` groups sunflower and dry_bean under 'sclerotinia' with a 3-year interval; `dry_bean.json:70#water_sensitivity_peak = 'pod set'` while `yield.ts#WATER_STRESS_KY.dry_bean:205` uses `pod_fill`.

**Exact fix.** Align the catalog label or the Ky stage key (and `waterStressStageFor`) so the published peak and applied band share one name.

**Positive regression scenario.** Drought at pod set applies the 1.15 Ky.

**Negative regression scenario.** The legume-credit and rotation paths remain unchanged.

### F-BEAN-04 — Storage-sensitive branch and 18% gate not runtime-probed (Low)

**Evidence (source-verified).** `isStorageSensitiveCrop` is consumed by `crop-quality.ts#advanceStoredCropQuality` / `grainGradeAfterStorageDays`; `grain-handling.json` dry_bean severe moisture is read by `elevator.ts#elevatorReceivingGateFor`. No dispatcher probe was run.

**Exact fix.** Run an authorised fixed-seed playthrough and assert the hot/wet bin regrade outcome.

**Positive regression scenario.** A hot/wet bin loses more bushels than a cool/dry one.

**Negative regression scenario.** A wet lot above the severe gate is rejected rather than settled.

## Resolved since the prior audit

- **F-BEAN-01 — Advertised 35 C drying-air ceiling had no live enforcement** — closed by `engine/drying.ts#MAX_DRYING_AIR_TEMP_C:1030 / #heatDamageShare:1053 / #dryingHeatDamageApplies:1082`. Live callers in `tools/registry/storage.ts`; the ceiling now stamps heat damage.
- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
