# Verification — potato

## Evidence identity

Seed `1` (repeats `2`/`3` declared, not executed); ruleset `standard` per the audit contract (the codebase's persisted literal today is `realism_v1`); observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 days (730 for rotation/year-boundary); `realism_v1` for zone/weather seams. Opening scenario: canonical opening `F-001` (40 ac, zoned); opening NAV 35,110,638¢ [committed-artifact]. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, full checks, dispatcher probe or provider were run, because no probe was authorized.

## Source-derived checks

1. **Catalog and identity** [committed-artifact]: `src/farmbench/catalog/data/crops/potato.json` → GDD 1,350 at base 7.2 / upper 29; plant Mar 25–May 5, optimum Apr 5–25; harvest Aug 15–Oct 15; 550 cwt/ac; 1,200¢/cwt; 2,200 lb/ac seed; N reference 200 lb/ac; flags `root_crop,row_crop`. `src/farmbench/catalog/schemas.ts#CROP_IDS` includes `potato`; `catalog/crops.ts#SPECIALTY_CROP_IDS` includes it; `catalog/seed-populations.ts#seedPopulationForCrop('potato')` = 8 seeds/lb, band 8,000–40,000 seeds/ac.
2. **Timing** [source-verified]: `timing-curves.ts#PLANTING_SLOPES.potato` (optimum day 105, 0.003 early / 0.008 late, 7.2 °C gate), `#CALIBRATED_PLANTING_WINDOWS.potato` (95–115 optimum; 116–140 and 141+ at 0.008/day), `#FINAL_PLANTING_DAYS.potato` = 140, `#FINAL_PLANTING_VOID_FACTOR` = 0.7, `#REPLANT_TRIGGERS.potato` (10,560 threshold, 17,600 target, day 125).
3. **Blight and cure** [source-verified]: `crop-quality.ts#potatoBlightPressure` (mild 10–30 °C wet canopy; stage weights; +0.25 max prior seasons), `#potatoBlightQuality` = `clamp(1 − 0.6p, 0.4, 1)`, `#potatoCureOutcome` (curing 5/8/14/21 days; storability 0.45–0.95; 1–12% per 30 days; early-lift caps at 10/20 days), `#potatoExcessNitrogenGradeFactor` (200 lb/ac reference, max 8% above 1.5×).
4. **Harvest overlay and bruise** [source-verified]: `crop-quality.ts#harvestQualityOverlay` (potato branch at 961–998 reads `field.cropQuality.blightPressure`, soil temperature, delay, excess N, days-before-maturity; bruise ceiling at 25/10); `harvest.ts#harvestToInventory` (865–879) handling bruise from `diggerTypeId`/`stoneStatePct`; neither value has a caller (F9).
5. **Cellar decay** [source-verified]: `crop-quality.ts#advanceStoredCropQuality` (1,264) called from `agronomy.ts` Night (2,194–2,209); ideal 30-day loss `0.01–0.12`, cellar multiplier 1–3, clamp 1/1.8/2.4/3, structure up to ×2, ventilation ×1.5, final clamp 0.01–0.60, cumulative ≤0.95; `#potatoCellarRotSharePct` 0–60%; `#applyRootFrostExposure` 0.5%/°C max 5%/night; `#rootHoldingAlerts` and `#potatoFieldCureForecast` live in observation.
6. **Shared cellar** [source-verified]: `market-system.ts` lines 602–611 skip root weight lots before `binMixingSpoilageShare`; no other caller exists (F11).
7. **Zoned path** [source-verified]: `scenario.ts#attachRealismZonesToField` is unconditional; `crop-zones.ts#advanceZoneTick` receives no `quality` from `agronomy.ts` (2,123–2,170); `crop-zone-commit.ts` writes only `zone.cropStand`; zoned harvest omits bruise/stone (F1).
8. **Machines** [source-verified]: `machinery.ts#headerCoversCrop` (984), `#checkMachineConfigure` (849); `machine-capability.ts` planter scope (801–828) and root-harvest scope (934–992); `registry-work-order-harvest.ts` (443–476) refuses a general combine on a root crop. Generic digger → `IMPLEMENT_INCOMPATIBLE`; generic planter → accepted (F8).
9. **Plow obligation** [source-verified]: `crop-completion.ts#PLOW_REQUIRED_AFTER_CROPS` = `{potato, sugar_beet}`; `crop-completion-harvest.ts` sets `plowRequiredNext` at harvest (425–465); `field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS.potato` = `potato_plow_due`; `registry-work-order-planting.ts` refuses a follower with `PLOW_REQUIRED` (1,466–1,492); `crop-operations.ts` clears it on a completed till (1,999–2,016).
10. **Unharvested carry-over** [source-verified]: `field-history.ts#UNHARVESTED_HISTORY_MARKERS` = `{pumpkin, dry_bean}`; `#withPlantingHistoryQuality` has no caller; only harvest/termination write history rows (F4).
11. **Contracts** [source-verified]: `timing-curves.ts#CONTRACT_DISCOUNTED_CROPS` includes potato; `#CONTRACT_SALE_STRICT_CROPS` = `{potato, pumpkin}`; `#contractSaleMode` vs `#contractSettlementMode` disagree (F2); `market-sale-paths.ts#settledLotPriceCents` refuses (582); `#noContractRefusal` names `sign_forward_contract` (F3).
12. **Grades and outlets** [source-verified]: `grade-discounts.ts#GRADE_DISCOUNTS` (US No. 1 0, US No. 2 0.02, sample 0.15); `crop-quality.ts#POTATO_GRADE_OUTLET_ROWS`/`#potatoOutletGradeDecision` advisory only (F7); `specialty-contracts.ts` `ware_potato` terms (943–969) without `allowedCropIds` or grade gate (F6).
13. **Post-harvest** [source-verified]: `postharvest.ts#postharvestProduceGrade` ignores source grade (F5); `#processHarvestLot` refuses a second pass (`ALREADY_GRADED`) and posts the premium.
14. **Disposal / bypass** [source-verified]: `donate` accepts sound lots and neutralises donated standing in NAV; `enroll_insurance` rejects potato (`UNSUPPORTED_CROP`, absent from `RMA_CROP_PROFILES`); no potato cull/feed outlet; forced sale is a NAV basis, not a tool.
15. **Settlement / NAV** [source-verified]: `markets.ts#sellSpotLot` (932) posts once and consumes the lot; `storage.ts#protectClampPaid` posts once; `harvest-summary.ts#upsertHarvestSummary` is year-keyed; `scoring.ts#computeNav`/`#forcedLiquidationNav` read state; `state/invariants.ts#assertStateInvariants` reconciles.

## Authorized probe evidence

None. No probe was authorized, so there is no dispatcher transcript, call list or hash to record.

## Replay and year-boundary assertions (source-derived; to run when authorized)

- Day 365 snapshot diff: `cropStand` (mature potato), `plowRequiredNext` + `plowRequiredSince*`, `fieldHistory`, stored lot `storedYearIndex/storedDay/storageLossPct/cellarRotPct/clampCondition`, open marketing/specialty contracts, receivables and ledger postings must be identical before/after the rollover except clock fields.
- Replay: same seed and same call sequence must produce the same state hash; a duplicated `harvest_field`, `protect_clamp` or sale call must be refused/no-op (idempotency key + consumed inventory).
- Storage continuation: a lot stored in year 1 must keep decaying in year 2 from its stored ordinal, not reset.
- Contract: unsigned potato must be refused at every outlet in the same way; signing must not double-post a harvest premium.
- Zoned vs whole-field parity: the same potato scenario on a zoned and a zone-less field must produce the same blight-pressure, pest-quality and bruise/dockage consequences (currently it does not).

## Explicit non-re-probed statements

- No dispatcher success is asserted for any tool call.
- No 365-day or 730-day run, and no seed 2/3 repeat, was executed.
- Economic figures are catalog-derived bands (committed-artifact inputs), not realized outcomes.
- Machine-scope, zoned-path, contract and storage behaviours are source-verified only; they are not runtime-probed.
