# Findings and fixes — barley

## Critical

None source-verified as Critical in this source-only audit.

## High

### BA-H1 — Germination-loss consumer missing for overheated/wet barley
- Severity: High
- Finding: Prompt requires loss of germination and malting premium; `maltingBarleyQuality` consumes protein/DON/moisture but no verified germination state transition ties overheated or wet-held lots to persisted germination and buyer refusal.
- Fix: Persist germination pct on lot; consume in `maltingBarleyQuality` and all three buyer paths with bounded decay.
- Positive regression: Careful harvest/dry preserves germination and premium with fuel cost.
- Negative regression: Overheat/wet-hold drives germination down; malting refused at `coop_contract`, `spot_elevator`, `feed_mill`.

### BA-H2 — DON lot-level refusal wiring incomplete
- Severity: High
- Finding: `MALTING_DON_REJECT_RISK_PCT` = 50 and `donAdjustedMycotoxinRisk` exist, but lot-level DON→sample/feed refusal across every outlet relies on generic mycotoxin/sample path; no explicit DON refusal matrix verified.
- Fix: Wire DON risk into `effectiveGradeForLot` and `settledLotPriceCents` for all barley outlets.
- Positive regression: Clean rotation + timely spray keeps DON low and premium intact.
- Negative regression: Follow cereal + skip spray + wet hold; DON sample/feed refusal everywhere.

### BA-H3 — Protein-band discrepancy unresolved in plans (source wins, plans drift)
- Severity: High
- Finding: Source band is 9–12.5% (`MALTING_PROTEIN_BAND_PCT`); any 11.5–13.5% plan text disagrees. No code uses 11.5–13.5%.
- Fix: Correct plan/docs to 9–12.5% and add regression asserting `barleyProteinPctFromNitrogen` → `maltingBarleyQuality` boundary.
- Positive regression: Split N holds 9–12.5% with real N cost.
- Negative regression: Overshoot N past 12.5%; feed grade everywhere.

## Medium

### BA-M1 — Heading-fungicide timing not barley-bound
- Severity: Medium
- Finding: Fusarium control uses generic `diseaseInfectionPressure` + `rotationPathogenPressure`; no barley heading-spray window factor verified.
- Fix: Add heading-window spray factor consumed by `maltingBarleyQuality`/DON risk.
- Positive regression: Timely heading spray lowers DON at real chemical cost.
- Negative regression: Skip window after cereal predecessor; DON downgrade persists.

### BA-M2 — Straw/stubble legacy lacks explicit carry alert
- Severity: Medium
- Finding: `stubble_crop`/`straw_yielding`/`MULCH_BONUS_CROPS` and `strawIncomeOnceKey` exist, but no barley residue-carry observation with enabling tool verified.
- Fix: Persist residue/mulch state and surface in observation.
- Positive regression: Managed residue posts straw income once and carries mulch truthfully.
- Negative regression: Skipped harvest leaves residue consequential next year.

## Low

### BA-L1 — Severe 15% gate pricing is generic grain logic
- Severity: Low
- Finding: 15% severe wet gate for barley has no barley-specific buyer table; generic `safeStorageMoisture`/`moistureDiscountCents` apply.
- Fix: Publish barley moisture dock rows through `settledLotPriceCents`.
- Positive regression: Harvest at target moisture earns malting price.
- Negative regression: Harvest above severe gate; dock at every outlet.

## Verified as current (not findings)

- `barley` catalog, Mar 20–Apr 25 window, 1,100 GDD 4/28 C, stubble/storage/straw flags — `src/farmbench/catalog/data/crops/barley.json`, `CROP_IDS`.
- `barleyProteinPctFromNitrogen`, `applyCropNutrientUptake` — `src/farmbench/engine/crop-nutrients.ts`.
- `maltingBarleyQuality`, `MALTING_PROTEIN_BAND_PCT`, `MALTING_DON_REJECT_RISK_PCT`, `donAdjustedMycotoxinRisk`, `rotationPathogenPressure`, `advanceStoredCropQuality`, `grainGradeAfterStorageDays`, `harvestQualityOverlay` — `src/farmbench/engine/crop-quality.ts`.
- `safeStorageMoisture`, `estimateDrying`, `grainNightShrinkLoss`, `mycotoxinRiskIndex`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, `effectiveGradeForLot` — `src/farmbench/engine/drying.ts`.
- `advanceWetHoldingClocks`, `binSpoilageLossBu`, `binMixingSpoilageShare`, `siloHeatingRisk` — `src/farmbench/engine/storage-logistics.ts`.
- `harvestToInventory`, `drydownMoisture`, `moistureDiscountCents` — `src/farmbench/engine/harvest.ts`.
- `GRADE_DISCOUNTS`, `settledLotPriceCents`, `MALTING_PREMIUM_CENTS_PER_BU`, `MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `contractSaleRefusal`, `strawIncomeOnceKey` — `src/farmbench/engine/market-sale-paths.ts`.
- `CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode`, `MULCH_BONUS_CROPS` — `src/farmbench/engine/timing-curves.ts`.
- `TOOL_REGISTRY`, `availableToolsForState`, `exportToolSchemas`, `validateToolArgs`, `invokeTool`, `runTick`, `buildObservation`, `postLedgerEntry`, `computeNav`, `assertStateInvariants`.
