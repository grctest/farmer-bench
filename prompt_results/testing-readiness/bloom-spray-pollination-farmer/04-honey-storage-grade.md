# Honey storage grade

## Scope

`advanceHoneyStorage` and `apiaryStorageQuality` must downgrade humid-storage
honey, and the downgrade must survive into sale pricing. Sources:
`lat.md/enterprise-economics.md#Apiary quality`,
`lat.md/livestock.md#Winter ration and honey storage`,
`src/farmbench/engine/apiary-quality.ts`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## What the docs say

- `advanceHoneyStorage` rolls the stored temp/humidity/days forward using the
  ambient weather; `apiaryStorageQuality` grades the lot from moisture, purity,
  taint, temperature, humidity and days, taking the worse of the storage grade
  and the raw honey grade.
- `dryStorageSuitability` adds loss for >30 °C, >65% RH and >18.6% moisture,
  scaled by `days^0.5`; `honeyGrade` multiplies price A 1.0, B 0.9, C 0.72,
  processing 0.4.
- Sale price authority is `settledLotPriceCents` with the canonical
  `GRADE_DISCOUNTS` table (`src/farmbench/engine/grade-discounts.ts`).

## Runtime probe (seed `1`)

1. Pure `advanceHoneyStorage`:
   - dry `15 °C / 55%`, day 1 → `{days:1, humidityPct:55, tempC:18}`
   - humid `28 °C / 85%`, 30 d → `{days:31, humidityPct:85, tempC:27.9}`
2. `apiaryStorageQuality` at 17.5% moisture, 95% purity:
   - dry → `grade:'A'`, `priceMultiplier:1`, `lossPct:0`
   - humid → `grade:'processing'`, `priceMultiplier:0.4`, `lossPct:43.8`
3. Night tick on a humid apiary entry:
   - persisted `entry.honeyGrade:'processing'`, `storedGrade:'processing'`,
     `storageLossPct:42.3`
   - dry entry stayed `A`
4. Sale (`sellLivestockProduct`) with a traceable honey lot and persisted
   `honeyGrade`:

| Persisted grade | Revenue (100 lb) | Multiplier |
|---|---|---|
| A | 50,000 c | 1.0 |
| B | 45,000 c | 0.9 |
| C | 36,000 c | 0.72 |
| processing | 20,000 c | 0.4 |

## Findings

- **F-03 (medium): grade readout ignores storage.** After the humid tick,
  `apiaryObservationProjection` returned `grade:'A'` (and
  `honeyGrade.priceMultiplier:1`) while `settledGrade:'processing'`;
  `manage_bees action=grade` (`manageBeesGrade`) also returned `A`. An agent
  reading the primary grade readout will believe humid honey still grades A.
- **F-02 (high): harvested honey cannot be sold.** The lot minted by
  `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:346`)
  has no lineage (`seedLotId`/`origin`/`harvestReport`). `sell_product` returns
  `TRACEABILITY_INCOMPLETE` because honey is in `RESIDUE_TESTED_PRODUCTS`
  (`src/farmbench/engine/food-safety.ts:17`) and
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:853` rejects the
  untraceable lot before any grade/price settlement. So the audit's
  "bottle honey from humid storage" outcome cannot reach cash at any grade.

## Verdict

**Storage downgrade: pass.** **Grade readout and honey sale: findings.** See
[findings-and-fixes.md](findings-and-fixes.md).
