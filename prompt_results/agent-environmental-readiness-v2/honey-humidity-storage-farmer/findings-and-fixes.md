# Findings and fixes

Severity-ranked. Counts after enhancement: Critical 0, High 0, Medium 2, Low 3.

---

## F35-01 [Medium] Storage action broadcasts one free caller-set climate to all colonies

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` (`:33-64`).
- **Why:** `tempC`, `humidityPct` and `days` are read from the caller and written to every apiary entry (`state.apiary.map`). No cooling/heating infrastructure, capacity or cash cost gates the choice, so an agent can assert ideal cool/dry storage and erase the warm-humid grade penalty for free. One climate also applies to all colonies regardless of where their hives or storage are.
- **Exact fix:** Derive storage climate from installed storage assets plus weather (like the nightly roll), accept caller input only as a bounded offset, and key storage per apiary/site rather than a single farm-wide value. If a caller override is retained, charge an energy cost through the ledger proportional to `|ambient - setpoint|`.
- **Positive regression scenario:** Setting 5 °C storage on a 30 °C day posts an energy debit and preserves grade A.
- **Negative regression scenario:** Default (no asset, no override) storage tracks ambient and grades down in a humid summer as today.
- Re-verified: `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:33-39` (caller climate), `:57-64` (`state.apiary.map` applies it to every entry); the only ledger charge is carryover storage economics (`:80-113`), not a climate-choice cost (source-verified).

---

## F35-02 [Low] Storage alert and storage action disagree on default climate

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts:2369-2370` (`?? 15`, `?? 60`) vs `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:33-37` (`?? 20`, `?? 55`).
- **Why:** When storage fields are unset, the observation projects risk with 15 °C/60% while the action uses 20 °C/55%. The agent can be warned under one assumption and act under another.
- **Exact fix:** Export named defaults (`DEFAULT_STORAGE_TEMP_C`, `DEFAULT_STORAGE_HUMIDITY_PCT`) from `apiary-quality.ts` and use them in both the alert and the action.
- **Positive regression scenario:** With unset storage, alert and action report identical temp/humidity.
- **Negative regression scenario:** Explicit stored values still win in both.
- Re-verified: `src/farmbench/engine/observe-alerts.ts:2369-2370` (`?? 15`, `?? 60`) versus `registry-livestock-bees-storage.ts:33-37` (`?? 20`, `?? 55`) (source-verified). The same alert also reads stale field names; see `NEW-01`.

---

## F35-03 (Low) [CORRECTED] - `honeyGrade` ignores temperature and humidity

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#honeyGrade` (`:128-180`); harvest caller `src/farmbench/tools/livestock/registry-apiary-harvest.ts:257-264`.
- **Why:** Grade from `honeyGrade` depends only on moisture, purity, crystallization, residue and smoke. Warm/humid downgrade exists only in `apiaryStorageQuality`/`dryStorageSuitability`. The harvest lot grade passes only the crystallization component of storage, so a warm/humid storage loss is not reflected until a later storage action or Night roll.
- **Correction (enhancement pass):** the function-level claim is confirmed (`honeyGrade` has no temperature/humidity input), but the harvest-path claim is wrong in the current tree: `harvestApiaryHoney` also computes `storageQualityForEntry` with the full `apiaryStorageQuality` and folds the stored grades and price multipliers into the lot (`registry-apiary-harvest.ts:248-284`). So warm/humid loss IS reflected at harvest, and the severity stays Low. What remains is that other `honeyGrade` callers (`apiary-quality.ts:703`; `observe.ts:582`) still see no storage climate.
- **Exact fix:** where `honeyGrade` is called outside `apiaryStorageQuality` for a stored lot, grade the lot through `apiaryStorageQuality` (moisture, purity, smoke, stored temp/humidity/days) rather than `honeyGrade`.
- **Positive regression scenario:** A lot held at 30 °C/70% for 120 days harvests at the downgraded grade.
- **Negative regression scenario:** A cool dry lot keeps grade A.

---

## F35-04 [Low] Storage action bypasses weather between Night rolls

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:33-39`; weather-driven roll `src/farmbench/engine/bees-winter-storage.ts:107-115`.
- **Why:** Weather does reach storage each Night (`advanceHoneyStorage` with `wx.relativeHumidityPct`/`wx.tMaxC`), but the action path uses caller/persisted values and never reads weather, so an agent can overwrite the weather-driven climate and the next Night only averages it back slowly (`apiary-quality.ts:322-335`).
- **Exact fix:** Have the action read the current day's weather and clamp the requested climate to what passive storage can achieve, or fold the weather average in immediately.
- **Positive regression scenario:** A humid day raises the storage humidity even if the caller passed a dry value.
- **Negative regression scenario:** Cool dry days keep storage humidity low.
- Re-verified: the action (`registry-livestock-bees-storage.ts:33-39`) never reads weather; the Night roll passes `wx.relativeHumidityPct`/`wx.tMaxC` into `advanceHoneyStorage` (`bees-winter-storage.ts:107-115`), whose running average dilutes a manual override over `days` (`apiary-quality.ts:322-335`) (source-verified).

## Note on the prompt's explicit gap

The prompt asks to confirm whether `relativeHumidityForDay` ever reaches `dryStorageSuitability`/`honeyGrade`. It does reach `apiaryStorageQuality` through the nightly roll (`bees-winter-storage.ts:107-130`), so the "weather has no effect" hypothesis is **not** confirmed. The remaining real gap is the action-path bypass above.

## New findings (enhancement pass)

## NEW-01 [Medium] The apiary storage alert reads field names that `ApiaryState` does not have

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts` (`:2353-2386`) versus `src/farmbench/engine/bees.ts#ApiaryState` (`:256-315`).
- **Why:** The alert casts each colony to a view reading `moisturePct`, `floralPurityPct` and `storedDays`. `ApiaryState` persists `honeyMoisturePct`, `honeyFloralPurityPct` and `storageDays` instead, so those reads are always `undefined` and the alert grades every colony from the defaults 18% moisture / 90% purity / 0 days. It can therefore report a taint grade and `settlementInput: true` that do not reflect the stored honey, and it never sees the persisted warm/humid downgrade. (The same alert's `storageTempC`/`storageHumidityPct` reads are correct names, which is why F35-02 only found the default mismatch.)
- **Exact fix:** read `honeyMoisturePct`, `honeyFloralPurityPct` and `storageDays` from `ApiaryState` (drop the `as unknown as` view and type the input against the persisted state), and share the default constants with the storage action per F35-02.
- **Positive regression:** a colony persisted with 22% moisture and 70% purity alerts at the same grade the storage action and Night roll compute.
- **Negative regression:** a colony with ideal persisted values still alerts grade A and posts no medium severity.

## Enhancement pass summary

- `F35-01` - Confirmed (Medium). Re-derived at `registry-livestock-bees-storage.ts:33-64`, `:80-113`.
- `F35-02` - Confirmed (Low). Re-derived at `observe-alerts.ts:2369-2370` and `registry-livestock-bees-storage.ts:33-37`.
- `F35-03` - Corrected (Low): `honeyGrade` still ignores storage climate, but the harvest lot does apply the full `apiaryStorageQuality` (`registry-apiary-harvest.ts:248-284`); the original "not reflected until later" scope was wrong.
- `F35-04` - Confirmed (Low). Re-derived at `registry-livestock-bees-storage.ts:33-39`, `bees-winter-storage.ts:107-115`, `apiary-quality.ts:322-335`.
- `NEW-01` - New (Medium): stale field names in `apiaryStorageAlerts`.
- Proposed fixes: `F35-01`, `F35-02`, `F35-04` and `NEW-01` fixes are valid as written; `NEW-01` and `F35-02` should land together because both touch the same defaults. `F35-01` must not remove the caller override without keeping the Night roll's persisted climate as the fallback (it feeds `F35-04` and the harvest grade read). No collision with another assigned report in this batch.
- Runtime: not re-probed (no dispatcher probe authorized).
- Counts: **3 confirmed, 1 corrected, 0 invalidated, 1 new**.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F35-01 | Medium | OPEN | `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:33-39` still takes caller climate and `:57-64` broadcasts it to every colony with no infrastructure or energy gate; no register fix. |
| F35-02 | Low | OPEN | `src/farmbench/engine/observe-alerts.ts:2369-2370` still defaults 15 °C/60% versus 20 °C/55% in `registry-livestock-bees-storage.ts:33-37`; no register fix. |
| F35-03 | Low | OPEN | `src/farmbench/engine/apiary-quality.ts:128-134` honeyGrade still has no storage-climate input; harvest is corrected (`registry-apiary-harvest.ts:248-284`) but `observe.ts:574-587` still grades from nonexistent fields; no register fix. |
| F35-04 | Low | OPEN | The storage action (`registry-livestock-bees-storage.ts:33-39`) still never reads weather while the Night roll does (`bees-winter-storage.ts:107-115`); no register fix. |
| NEW-01 | Medium | OPEN | `src/farmbench/engine/observe-alerts.ts:2356-2372` still reads `moisturePct`/`floralPurityPct`/`storedDays`; `ApiaryState` (`bees.ts:256-315`) persists `honeyMoisturePct`/`honeyFloralPurityPct`/`storageDays`; no register fix. |
<!-- closure-pass:end -->
