# 03 — Storage conditions

## Scope

`manage_bees action:storage|dry_storage`, `dryStorageSuitability`, `apiaryStorageQuality`, `advanceHoneyStorage`, `honeyStorageTempC`. Does warm/humid storage downgrade honey, and does cool storage crystallize it?

## What is exposed today

- `dryStorageSuitability` ([apiary-quality.ts:298](../../../src/farmbench/engine/apiary-quality.ts)) takes `moisturePct`, `tempC`, `humidityPct`, `days` and returns `keepable`, `lossPct`, `gradeAfterDays`, `issues`:
  - warm `tempC > 30` adds up to 10 loss points and `storage too warm`;
  - humid `humidityPct > 65` adds up to 15 points and `storage too humid`;
  - high moisture `moisturePct > 18.6` adds up to 20 points and `high moisture honey`;
  - the sum is scaled by `sqrt(days)`, capped at 60; `gradeAfterDays` is `projected`/B/C/processing at <=2/<=8/<=20/>20 loss.
  - projected crystallization is `tempC < 10 && days > 90`.
- `apiaryStorageQuality` ([apiary-quality.ts:413](../../../src/farmbench/engine/apiary-quality.ts)) combines `dryStorageSuitability` with `honeyGrade` and returns the worse grade, `priceMultiplier` (1 / 0.9 / 0.72 / 0.4), `crystallized` and `issues`.
- `advanceHoneyStorage` ([apiary-quality.ts:376](../../../src/farmbench/engine/apiary-quality.ts)) rolls the stored climate forward on a Night tick: storage humidity is the running average of ambient RH, and storage temperature moves toward `honeyStorageTempC(wx.tMaxC) = 15 + (tMax - 15) * 0.6` ([apiary-quality.ts:356](../../../src/farmbench/engine/apiary-quality.ts)).
- Night settlement calls it from `settleApiaryWinterAndStorage` ([bees-winter-storage.ts:112](../../../src/farmbench/engine/bees-winter-storage.ts)) and writes `storageTempC`, `storageHumidityPct`, `storageDays`, `honeyGrade`, `storedGrade` and `storageLossPct` back to the apiary entry ([bees.ts:1649](../../../src/farmbench/engine/bees.ts)).
- `manage_bees action:storage|dry_storage` is routed at [registry-livestock-bees.ts:310](../../../src/farmbench/tools/livestock/registry-livestock-bees.ts) to `manageBeesStorage` ([registry-livestock-bees-storage.ts:34](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)). It reads the persisted storage fields for the first honey-bearing colony, echoes caller climate/quality args as `ignoredArgs`, reports the grade and loss, and posts the weekly honey carryover cost once per `(year, week)` ([registry-livestock-bees-storage.ts:66](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)).

## What works

- Humidity and moisture are live and consequential: at 35 °C / 85 % RH for 30 days, `apiaryStorageQuality` returns `processing` with `lossPct: 57.5`; at 12 °C / 45 % RH it returns `A` with `0` loss (runtime-probed).
- Cold crystallization is implemented: `tempC < 10 && days > 90` returns `B` (in our probe, 5 °C / 50 % RH / 120 days gave stored grade `B` and lot value 29,700 vs 33,000 for `A`).
- Harvest applies the storage grade and price multiplier to the minted lot ([registry-apiary-harvest.ts:231](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)), so stored-honey quality is not cosmetic.
- Caller-supplied temperature/humidity/moisture/purity/days are now rejected as `ignoredArgs`; a caller cannot forge a better stored grade.
- The `storage` action posts a real weekly carryover ledger debit when the weekly key is not yet present.

## What is broken or missing for an agent

1. **Warm-temperature penalty is effectively unreachable.** Because storage temperature is a 0.6-attenuated running average from a 15 °C baseline, a seed-1 year's storage temperature ranges only ~15.9–21.3 °C once honey is present from the nectar season (probed with the exact `advanceHoneyStorage` chain over 365 days). It never exceeds the 30 °C `storage too warm` threshold, and it never falls below the 10 °C crystallization threshold for 90 days. For seed 1 the only active downgrade driver is the `>65 %` humidity rule (which fires 224/365 days; average ambient RH 68 %), pushing a late-season lot from A to C by day 300 and processing by day 360. "Cool storage crystallizes" is therefore structurally coded but practically unreachable in a normal year.
2. **There is no storage choice to make.** The agent cannot choose a cool store, dry store, dehumidifier or cellar: `action:storage` is a readout plus carryover charge. The persona's "chooses cool and dry storage" has no tool lever; the only levers are harvest timing and `clean_storage` (smoke taint only).
3. **The storage action summarizes one colony.** `manageBeesStorage` takes `state.apiary.find(entry => entry.colony.honeyKg > 0)` ([registry-livestock-bees-storage.ts:39](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)) and broadcasts that one colony's moisture, purity, climate and grade to the response. With several divergent colonies, the returns are not per-colony.
4. **Carryover cost is opt-in.** The weekly `storageCostCents` is posted only when the agent calls `manage_bees action:storage`; the harvest action stamps `storageCostCents: 0` ([registry-apiary-harvest.ts:369](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)) and the Night path never settles it. An agent that never calls storage pays no carryover, making neglect cheaper than careful storage.
5. **`revaluedLots` is hardcoded 0** ([registry-livestock-bees-storage.ts:119](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)); harmless today because no lot revaluation exists, but it would mask a future revaluation.

## Fixes

- Calibrate temperature sensitivity: either lower the `storage too warm` onset from 30 °C ([apiary-quality.ts:314](../../../src/farmbench/engine/apiary-quality.ts)) to a realistic ~25 °C, or raise the transfer factor in `honeyStorageTempC` / allow nightly cold swings so cold storage can actually fall below 10 °C for 90 days. Add a seed-1 regression test asserting both a warm-storage grade drop and a cold-storage crystallization path.
- If the design intends agent choice, add a paid `manage_bees action:store`/conservation lever that sets a bounded `storageClimateOffset` (cool/dry) with a weekly cost; otherwise document `action:storage` as observation-only and reword the prompt expectation.
- Make `manageBeesStorage` accept an optional `colonyId` and return a per-colony array (or aggregate), rather than the first honey colony.
- Move the weekly honey carryover charge to the Night apiary settlement (once-keyed `honey-carryover:<year>:<week>`), or have the harvest/sale path charge elapsed weeks, so the cost is compulsory.
- Compute `revaluedLots` from the actual lot revaluation count or omit the field.

## Evidence

- `source-verified`: functions, thresholds, route, settlement write-back and call sites in `apiary-quality.ts`, `bees-winter-storage.ts`, `bees.ts`, `registry-livestock-bees-storage.ts`, `registry-livestock-bees-actions.ts`.
- `runtime-probed` (seed 1): `dryStorageSuitability`/`apiaryStorageQuality` for cool-dry, warm-humid and cold; the 365-day weather→storage chain; `manage_bees storage` response; `advance_one_day` showed storage moved to 11.8 °C / 83 % RH.
- Lat reference: [lat.md/livestock.md](../../../lat.md/livestock.md) ("Winter ration and honey storage"); [lat.md/enterprise-economics.md](../../../lat.md/enterprise-economics.md).

