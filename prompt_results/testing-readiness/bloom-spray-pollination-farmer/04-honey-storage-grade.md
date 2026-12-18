# 04 - Honey storage grade

## Intent (docs)

- `lat.md/livestock.md#Apiary#Winter ration and honey storage`: `advanceHoneyStorage` rolls
  stored and ambient climate; the climate advances only on the Night pass and a daytime call
  echoes persisted values with `advanceDay: false`. `apiaryStorageQuality` scores the lot
  from moisture, purity, taint, temperature, humidity and days.
- `lat.md/enterprise-economics.md#Apiary quality`: `honeyGrade` assigns A/B/C/processing
  from moisture, floral purity, crystallization and residue/smoke taint; the multipliers
  1 / 0.9 / 0.72 / 0.4 make a downgrade cut payable cash.

## Source truth

- `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` (lines 353-387): with
  `advanceDay === false` it returns the persisted values unchanged; on a Night pass it
  increments `days` (capped 365, reset to 1 on day 1) and averages stored and ambient
  humidity and temperature by the day count. Ambient temperature is damped by
  `honeyStorageTempC` for a shaded insulated store.
- `src/farmbench/engine/apiary-quality.ts#apiaryStorageQuality` (lines 390-443): the
  storage suitability grade (`B`/`C`/`processing` once loss exceeds 2/8/20) is combined
  with the hive-state `honeyGrade` by taking the **worse** of the two; the price multiplier
  is read from the final grade.
- `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`
  (lines 107-131) calls `advanceHoneyStorage(..., advanceDay: night)` and writes the settled
  climate back to the apiary entry.
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`
  (lines 252-289) derives the harvested lot grade from `apiaryStorageQuality` and
  `honeyGrade`, takes the worst grade across colonies, and multiplies the lot value by the
  minimum storage price multiplier. Caller moisture/purity/taint/temp/humidity/days are
  echoed in `ignoredArgs` (lines 241-251).
- At sale, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`
  takes `worstGrade([lot grade, honeyStateGrade(state)])` (line 676) and feeds it to
  `settledLotPriceCents`.

## Runtime probe

`advanceHoneyStorage` with 30 stored days at 22 C / 75% humidity and a 30 C / 85% ambient
night returned `{"days":31,"humidityPct":75,"tempC":22.1}`; `apiaryStorageQuality` for
20% moisture honey at those conditions returned
`{"grade":"processing","lossPct":60,"priceMultiplier":0.4,"issues":["storage too humid","high moisture honey"]}`,
while 17% moisture at 15 C / 55% / 1 day returned `{"grade":"A","lossPct":0,"priceMultiplier":1}`.

## Assessment

Pass. Humid, warm storage measurably downgrades honey and cuts its multiplier, the
degradation is persisted per colony, and a caller-supplied grade or climate value cannot
upgrade it. One minor observation (P29-O1): the sale-side `honeyStateGrade` reads
`honeyGradeFromHiveState`, which does not include storage temperature/humidity/days itself;
it relies on the Night pass having written `entry.honeyGrade` first, so a same-phase sale
after a humidity jump can price one phase stale.
