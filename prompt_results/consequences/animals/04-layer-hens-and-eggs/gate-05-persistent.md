# Gate 5 — Persistent

Verdict: **Partial** (persistence of seams verified; year-boundary not re-probed).

| Trace field | Value |
|---|---|
| Persisted state | `floorEggAgeDays`, `floorEggBrokenPct`, `floorEggContaminationPct`, `broodyHead`, `floorEggNightYearIndex/Day`, `speciesDetail.litterConditionPct`, `brooderTempC`, `inventory[].grade`, `inventory[].storageQuality` (species-husbandry.ts:889-895, :1018-1063). |
| Monotonicity | cold-chain grade only steps **down**: a lot is returned unchanged when `current >= stepped` (:1045), so replay cannot re-fire the same step and re-grading cannot mint premium. **source-verified** |
| Year boundary | The code read uses absolute ordinals `yearIndex*365 + day` (:1028, :933), which is year-boundary safe by construction; no explicit year-rollover reset was found in the read sections. Full rollover behaviour **not re-probed**. |
| Quarantine/withdrawal/molt | persisted on herd seams (`quarantined`, treatments, `moltYearIndex/Day`); not re-read. |
| Evidence class | **source-verified** for grade monotonicity; **not verified** for full rollover. |
