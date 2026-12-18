# Stage 5 · Malting band

## Scope

Find live callers of `maltingBarleyQuality` and decide whether a malting-qualifying protein band pays more at
settlement.

Design references: `lat.md/crops.md#Crop quality and rotation memory`,
`lat.md/crop-operations.md#Nutrient uptake and settlement`,
`lat.md/compliance-trade.md#Specialty contracts and identity preservation`,
`lat.md/marketing-channels.md#Elevator and freight`.

## Trace

`src/farmbench/engine/crop-quality.ts#maltingBarleyQuality` (crop-quality.ts:1930-1979):

- band `MALTING_PROTEIN_BAND_PCT = {min:9, max:12.5}` (:1903), moisture ≤ 13.5, germination ≥ 95,
  `cumulativeQuality ≥ 0.75`, DON risk < 50;
- accepted → `grade:'malting'`, `valueFactor ∈ [0.95, 1.08]`;
- rejected → `grade:'feed'`, `valueFactor ∈ [0.65, 0.8]`.

Live callers (grep-verified):

1. `crop-completion-harvest.ts:992` in `applyHarvestCompletion` (whole-field harvest).
2. `crop-quality.ts:2387` inside `#cropQualityRefusal` (crop-quality.ts:2365-2404), reached from
   `market-sale-paths.ts#settledLotPriceCents` (market-sale-paths.ts:526-551) and from
   `drying.ts#effectiveGradeForLot` (drying.ts:1413-1426).
3. `specialty-contracts.ts:481` inside `#maltingContractClaimStatus` (specialty-contracts.ts:456-495),
   called by `tools/registry/logistics.ts` (elevator, logistics.ts:1833) and
   `tools/registry/markets-specialty.ts` (specialty settlement, markets-specialty.ts:1455).

Settlement premiums:

- Elevator: `settle_elevator` selects the malting branch only when
  `cropId === 'barley' && (lot.grade === 'malting' || lot.grade === 'feed')`
  (logistics.ts:1826-1829), then `price + 150` if spec met, else `price − 40`
  (`MALTING_PREMIUM_CENTS_PER_BU` / `MALTING_FEED_DISCOUNT_CENTS_PER_BU`,
  market-sale-paths.ts:721-722; logistics.ts:1850-1865).
- Specialty: `settle_specialty_contract` selects `wantsMalting` only for a **signed** contract with
  `programmeId === 'malting_barley'` (markets-specialty.ts:1410-1411), requires
  `lot.harvestReport.proteinPct` (:1430-1431), `specsMet`, `lot.grade === 'malting'`, quality ≥ 0.75 and
  identity gates (:1476-1480), then settles `price + 150` vs `price − 40` (:1525-1548).
- Programme terms exist: `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` has `malting_barley`
  (specialty-contracts.ts:719-743) with the same 150 c/bu premium and the 9–12.5% band.

## What works

- The band math is real and monotone within its window: 9% → 12.5% accepted; below/above → feed. The
  `get_quality_schedule` probe publishes `maltingPremiumCentsPerBu: 150` and `malting:0` grade discount.
- Elevator and specialty settlement both implement the premium and the feed fallback from engine tables,
  ignoring caller `maltingPriceCentsPerBu`/`feedPriceCentsPerBu` (echoed in `ignoredArgs`,
  markets-specialty.ts:1511-1524; logistics.ts:2108-2113).

## What is broken or missing

### 5.1 The premium is unreachable on every zoned field (critical)

Chain:

`scenario.ts:729-750` (all opening fields zoned) → `registry-work-order-planting.ts#createPlantingWorkOrder`
:826-840 routes to `createZonedPlantingWorkOrder` → `crop-zones.ts#plantZone` writes only
`zone.cropStand` → zoned N fertilize never writes `field.proteinInputs` (stage 3) →
`registry-work-order-harvest.ts#createHarvestWorkOrder` :258-263 routes to `createZonedHarvestWorkOrder` →
`crop-zone-commit.ts#settleZonedHarvest` :307-679 has no protein/malting term →
`scheduler/index.ts:2677` skips `applyHarvestCompletion` →
`harvestZone` mints a lot whose `harvestReport` has no `proteinPct`/`germinationPct`
(crop-zones.ts:1414-1424).

Settlement consequences:

- `settle_specialty_contract` returns `MALTING_SPEC_REQUIRED` (markets-specialty.ts:1430-1455) even with a
  signed malting contract and perfect N management.
- `settle_elevator` never enters its malting branch: the lot grade is `US No. 1/2`, `high moisture` or
  `sample`, never `malting`/`feed` (logistics.ts:1826-1829).
- `sell_spot` never pays the 150 c/bu premium at all (stage 6), only the 12% feed-vs-par grade difference if
  the grade were malting vs feed.

### 5.2 A malting lot can lose the premium to test weight or moisture before settlement (medium)

The whole-field lot grade is `worstGrade(...)`; a `US No. 2` (test weight) or `high moisture` result beats
`malting` because both carry a positive discount. Once the grade is no longer `malting`/`feed`, the elevator
branch is skipped. Drying a `high moisture` lot regrades it to `US No. 1/2/3`
(`crop-quality.ts#grainGradeAfterDrying`, crop-quality.ts:2812-2830), and no later step restores a malting
designation.

### 5.3 `cropQualityRefusal` defaults a missing protein to 11% (low-medium)

`crop-quality.ts:2388` passes `refusalShare(input.proteinPct ?? 11)` into `maltingBarleyQuality`. A
malting-grade lot with no protein evidence therefore passes the refusal matrix (11% is in band) instead of
failing closed; only the contract claim later catches the missing spec.

## Fix

- Make the zoned harvest produce the same malting inputs as the whole-field harvest: record protein in the
  zone N path, grade `malting`/`feed` in `harvestZone`, and stamp `proteinPct`/`germinationPct` into the lot's
  harvest report.
- Preserve the malting designation through drying when protein/germination remain in band (or let the
  elevator/specialty branches accept `US No. 1` lots carrying a valid malting spec report).
- `crop-quality.ts#cropQualityRefusal`: fail closed when `proteinPct` is missing for a `malting` grade.

## Evidence

- File/symbol: `crop-quality.ts#maltingBarleyQuality`, `#MALTING_PROTEIN_BAND_PCT`,
  `#cropQualityRefusal`; `specialty-contracts.ts#maltingContractClaimStatus`,
  `#maltingBarleySettlementCents`, `#SPECIALTY_PROGRAMME_TERMS`; `logistics.ts#settle_elevator` handler;
  `markets-specialty.ts#settle_specialty_contract` handler; `crop-zone-commit.ts#settleZonedHarvest`;
  `scheduler/index.ts#createSchedulerSystem`.
- Probe: `get_quality_schedule` → `maltingPremiumCentsPerBu:150`, `malting:0`, `feed:0.12`.
