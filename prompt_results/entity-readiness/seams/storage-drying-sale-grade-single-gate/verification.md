# Verification

## Fixed evidence setup

- Seed: **42**, ruleset: **current**, opening scenario: **standard diversified farm**, horizon: **365 days**.
- Runtime: **not re-probed**.

## Verified (source-verified)

- `binMixingDecision` `src/farmbench/engine/storage-logistics.ts:1158-1201`, caller `src/farmbench/tools/registry/storage.ts:2087-2110`.
- `advanceStoredCropQuality` `src/farmbench/engine/crop-quality.ts:1218`, Night caller `src/farmbench/engine/agronomy.ts:2137-2144`.
- `dryGrainLot` `src/farmbench/engine/drying.ts:450-499`, handler `storage.ts:900-1119`.
- `effectiveGradeForLot` `drying.ts:970-1064`; callers `markets.ts:785`, `:946`, `market-channels.ts:146`, `logistics.ts:1693`.
- `buildSettlementTicket` `src/farmbench/engine/elevator.ts:916-1015`; callers `logistics.ts:866`, `:1942`, `community.ts:704`, `:1066`.
- Specialty bypass `src/farmbench/tools/registry/markets-specialty.ts:1261-1305`.
- `recordWarehouseReceipt`/`warehouseReceiptKey` `src/farmbench/engine/lender.ts:156-189`; eligible collateral `:236-239`.
- NAV inventory fold `src/farmbench/engine/scoring.ts:565-573`.
- `publishedTestWeightBandForCrop` and `postharvestProduceGrade` have live callers (`crop-quality.ts:2657`, `:2678`, `postharvest.ts:585`), so they are not dead.

## Not verified

- Whether every other sale outlet (community programmes, direct channels beyond
  `market-channels.ts`, contract delivery) applies the gate. Only spot,
  elevator, direct `sell_direct` and the specialty contract were inspected.
- Runtime economic impact of F1 (not probed).
- Whether every stored lot receives a `storageQuality` record for Night decay.

## Queries used

`rg` is unavailable here; equivalent searches:

```text
dryGrainLot|effectiveGradeForLot|binMixingDecision|advanceStoredCropQuality|buildSettlementTicket
dryingFeePaidCents
postharvestProduceGrade|publishedTestWeightBandForCrop
lot.grade  (in sale-path files)
effectiveGradeForLot  (callers)
grep -n 'export function' src/farmbench/engine/drying.ts
```

## Evidence classes

| Class | Use |
|---|---|
| source-verified | all stage facts and all three findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | none relied on |

## lat.md

No `lat.md/` change (reports only). `lat check` not run: the brief forbids the
lat CLI and it is not installed.
