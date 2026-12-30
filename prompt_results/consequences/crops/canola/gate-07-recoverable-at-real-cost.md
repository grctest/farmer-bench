# Gate 7 — Recoverable at real cost — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days; `realism_v1` for storage. Evidence: **source-verified**; no runtime probe.

**Verdict: Pass (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` with `replant:true`; `spray_field`; `manage_storage` (`dry`, `dry_batch`, `aerate`, `move`); `terminate_crop`; `harvest_field`; `sell_spot`/`settle_elevator`/disposal. |
| Registration and availability predicate | `TOOL_REGISTRY`; `plant_field` `'*'`, `spray_field`/`manage_storage` `M/A/E`. |
| Handler | `applyPlantCompletion` (replant guard), `createSprayWorkOrder`, `manage_storage` invoke, `dryGrainLot`, `aerateLot`, `applyCropWorkOrderCompletion` (terminate), `applyHarvestCompletion`. |
| Engine mutation | Replant replaces `field.cropStand` and consumes seed; spray persists `spray` work-order + `field.sprayDamage`/residue; `manage_storage` dry persists `lot.moisturePct` and draining `wetHoldingHours`; aerate persists equilibriums; terminate clears stand. |
| Scheduler/Night caller | `scheduler/index.ts` completes work orders; `market-system.ts` Night; `agronomy` tick. |
| Persisted state | `field.cropStand`, `workOrders`, `inventory` lot `moisturePct`/`wetHoldingHours`/`storageQuality`, `ledger` (charges), `state.cash`. |
| Observation/alert | `crop:replant`/`crop:crust`/`crop:canola_crust` → `plant_field`; `crop:water_stress` → `irrigate_field` (when a water system exists); `storage:aeration` → `manage_storage`. |
| Recovery action | Replant (`REPLANT_TRIGGERS.canola` threshold 270,000/@ target 393,250, deadline DOY 115); spray only if a label window/profile exists (see gate 4: no canola profile for disease); dry/aerate to safe storage (8–10%); disposal. |
| Buyer/disposal gate | `settledLotPriceCents` uses post-recovery lot truth; refused lots route to `refusedSaleDisposal`/`donation`. |
| Ledger/NAV settlement | Replant charges seed again, once; drying charges `dryingCostCents` once; spray charges chemical/labour; `postLedgerEntry` once keys; `computeNav`. |
| Exact source symbols | `replantTriggered` (threshold 270,000, target 393,250, `deadlineDay:115`), `replantEconomics`, `replantFeasibleForDay`, `plantingSeedbedFactor`, `applyPlantCompletion` (`replant` guard, `replantRecommended`), `dryGrainLot` / `estimateDrying`, `clearWetClockIfDry`, `safeStorageMoisture`, `refusedSaleDisposal`. |
| Evidence class | source-verified. |

## Bounded recovery mechanics (source-verified)

- **Replant**: `applyPlantCompletion` allows a replant only when `effectData.replant === true` and the stand is `failed` or `replantRecommended`. The replant re-runs the normal seed/rate/population validation (so it consumes the 5.5 lb/ac again and charges seed once) and creates a fresh stand with a new planting day; it does not restore the failed stand's cumulative quality. `replantEconomics` bounds the recommendation to `replant` / `hold` / `abandon`.
- **Spray**: `spray_field` enforces label, PHI/REI, buffer, drift and rate gates; for canola there is **no live pest/disease profile** (F1), so a disease-triggered corrective spray has no profile to target and no `crop:head_rot` alert. Crop-protection label sprays still book with the normal cost and residue.
- **Drying/aeration**: `manage_storage` `dry`/`dry_batch` uses `estimateDrying` and `dryGrainLot`, conserving dry matter and posting a once-only fee; `aerate` uses `aerationEquilibriumMoisturePct` and `clearWetClockIfDry` to clear the wet clock when safe (≤10% for canola). `safeStorageMoisture` and `binEntryAllowed` gate the actions.
- **Disposal**: `refusedSaleDisposal` gives a zero-value fallback plus posted disposal cost; no free cash path.

## Limitation and residual damage

- Replant leaves the prior failed-stand damage in `field.cropQuality`/history (no reset); the fresh stand inherits `field.weedSeedbank` and `field.compaction` and pays real seed/fuel cost.
- A late replant gets `plantingDateYieldFactor`/`finalPlantingCoverage` pricing (canola final day DOY 140) — the recovery is bounded by the remaining season and GDD (`replantFeasibleForDay`).
- Because canola has no disease settlement (F1), "spray" is reachable but not a **recoverable consequence** for sclerotinia in canola; this is the one gate-7 limitation.

## Regression pair

- **Positive:** a crusted canola stand below 270,000 emerged plants on a field with `replantRecommended` can be replanted once with `plant_field` (replant true); seed is debited once more, a fresh stand is created and the failed history is preserved.
- **Negative:** replanting a healthy canola stand (not failed, not `replantRecommended`) is refused by `applyPlantCompletion` (`TypeError`), so a caller cannot mint a second stand or erase a good one.
