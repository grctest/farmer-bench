# Findings and fixes

Severity-ranked. Counts: Critical 0, High 0, Medium 1, Low 3.

---

## F35-01 [Medium] Storage action broadcasts one free caller-set climate to all colonies

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` (`:33-64`).
- **Why:** `tempC`, `humidityPct` and `days` are read from the caller and written to every apiary entry (`state.apiary.map`). No cooling/heating infrastructure, capacity or cash cost gates the choice, so an agent can assert ideal cool/dry storage and erase the warm-humid grade penalty for free. One climate also applies to all colonies regardless of where their hives or storage are.
- **Exact fix:** Derive storage climate from installed storage assets plus weather (like the nightly roll), accept caller input only as a bounded offset, and key storage per apiary/site rather than a single farm-wide value. If a caller override is retained, charge an energy cost through the ledger proportional to `|ambient - setpoint|`.
- **Positive regression scenario:** Setting 5 °C storage on a 30 °C day posts an energy debit and preserves grade A.
- **Negative regression scenario:** Default (no asset, no override) storage tracks ambient and grades down in a humid summer as today.

---

## F35-02 [Low] Storage alert and storage action disagree on default climate

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts:2369-2370` (`?? 15`, `?? 60`) vs `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:33-37` (`?? 20`, `?? 55`).
- **Why:** When storage fields are unset, the observation projects risk with 15 °C/60% while the action uses 20 °C/55%. The agent can be warned under one assumption and act under another.
- **Exact fix:** Export named defaults (`DEFAULT_STORAGE_TEMP_C`, `DEFAULT_STORAGE_HUMIDITY_PCT`) from `apiary-quality.ts` and use them in both the alert and the action.
- **Positive regression scenario:** With unset storage, alert and action report identical temp/humidity.
- **Negative regression scenario:** Explicit stored values still win in both.

---

## F35-03 [Low] `honeyGrade` ignores temperature and humidity

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#honeyGrade` (`:128-180`); harvest caller `src/farmbench/tools/livestock/registry-apiary-harvest.ts:257-264`.
- **Why:** Grade from `honeyGrade` depends only on moisture, purity, crystallization, residue and smoke. Warm/humid downgrade exists only in `apiaryStorageQuality`/`dryStorageSuitability`. The harvest lot grade passes only the crystallization component of storage, so a warm/humid storage loss is not reflected until a later storage action or Night roll.
- **Exact fix:** Grade the harvested lot through `apiaryStorageQuality` (moisture, purity, smoke, stored temp/humidity/days) rather than `honeyGrade` plus a crystallization probe.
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

## Note on the prompt's explicit gap

The prompt asks to confirm whether `relativeHumidityForDay` ever reaches `dryStorageSuitability`/`honeyGrade`. It does reach `apiaryStorageQuality` through the nightly roll (`bees-winter-storage.ts:107-130`), so the "weather has no effect" hypothesis is **not** confirmed. The remaining real gap is the action-path bypass above.
