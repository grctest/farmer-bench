# Stage 4 — Weather linkage (honey-humidity storage)

**Intent.** Actual daily weather (humidity/temperature) should drive storage conditions, not only caller defaults (`lat.md/weather.md#Daily weather`).

**Source-verified chain [S].** `weather.ts#relativeHumidityForDay:413` → `weatherForRunDay:1586` → `bees-winter-storage.ts#settleApiaryWinterAndStorage:107-130` reads `wx.relativeHumidityPct` and `wx.tMaxC`, calls `advanceHoneyStorage` (`apiary-quality.ts:270`) to roll `storageTempC`/`storageHumidityPct`, then `apiaryStorageQuality:123-130` grades the lot.

**Explicit gap check result:** the prompt's suspected gap ("weather has no effect on stored honey") **no longer reproduces** — weather is wired end to end and confirmed live this run. This corrects the older audit framing.

**Findings.**
- **Low (F35-02, partially resolved) [S]** — only the *action* path can override weather truth: `manageBeesStorage` caller args replace accumulated conditions on all colonies. The automatic nightly path remains weather-authoritative. **Fix:** treat `advanceHoneyStorage` output as authoritative in the action path too.

**Resolved (verified):** `relativeHumidityForDay` reaches `dryStorageSuitability`/`honeyGrade` via the settlement path; no dead link.
