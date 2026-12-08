# Enhancement - bee-foraging-weather farmer

Re-derived from current source. No original report, source, test, catalog or `lat.md` file was modified. Runtime not re-probed.

## Per-claim disposition

| ID | orig severity | disposition | corrected severity | evidence (file:line) | fix assessment | improved fix (short) |
|---|---|---|---|---|---|---|
| M1 | Medium | Confirmed | Medium | dead: `engine/agronomy.ts:403-407` (`resolvePollinationForageWeather` only at `:406`); live: `engine/agronomy-field-weather.ts:8-28`, callers `agronomy.ts:1347`, `crop-completion-harvest.ts:1198` | Valid as written | Delete the dead `pollinationForageWeather`/`resolvePollinationForageWeather` cluster (and the duplicated math at `agronomy.ts:346-358`), or make `canonicalPollinationFactor` its only caller; update docs to cite the live path. |
| M2 | Medium | Corrected | Low | grade inputs `engine/apiary-quality.ts:128-134`; bloom-derived purity and humidity-derived moisture `engine/bees-winter-storage.ts:107-122`; sale use `tools/livestock/registry-livestock-sales.ts:197-215` | Needs improvement | The premise "weather has no quality dimension" is wrong. Restate as "forage weather/dearth is not a grade input" and add a dearth/forage-history term at the storage settlement (purity or moisture) or document the exclusion; do not touch the pure `honeyGrade` signature. |
| L1 | Low | Confirmed | Low | `engine/apiary-quality.ts:421-427` (`tempScore` = 0.2 outside 12-35 C) | Valid as written | Return 0 outside the band or publish the floor as a named constant with a rationale. |
| L2 | Low | Confirmed | Low | `engine/apiary-quality.ts:398-448` vs `engine/bees.ts:724-748`; third copy `engine/agronomy.ts:346-358` | Valid as written, incomplete scope | Consolidate all three curves into one shared temperature/rain/wind helper; the agronomy duplicate also needs removal. |
| L3 | Low | Confirmed | Low | `engine/apiary-quality.ts:37-42` (comment says 38 C), `:36` (constant 35), `:425` (literal 18) | Valid as written | Correct the comment to 35 C and extract `FORAGE_OPTIMAL_MIN_TEMP_C = 18`. |
| NEW-BF-01 | - | New | Medium | `engine/observe-views.ts:2713-2717`, `:2757`, `:2801-2814` vs `engine/bees.ts:1165-1208`; tool projection `engine/apiary-quality.ts:1200-1240` | - | Build the observation's bloom/forage/nectar-window per colony from its seam field and cut blackout (reuse `apiaryObservationProjection`) instead of calendar bloom plus one global field. |

## Stage-level claims re-checked

| Claim | Disposition | Evidence |
|---|---|---|
| Forage index combines temperature bands, rain, wind, frost, smoke, drought | Confirmed | `engine/apiary-quality.ts:398-448` |
| Bands ordered 12 < 32 < 35 and calibrated | Confirmed | `apiary-quality.ts:29`, `:36`, `:42` |
| Daily honey gain is multiplied by forage weather | Confirmed | `engine/bees.ts:1210-1234` -> `updateColony` `:418-447` |
| Weather-depressed nectar reduces quantity, not grade | Corrected | Quantity yes; grade already moves with bloom/humidity (`bees-winter-storage.ts:107-122`) |
| `forageWeatherFactor` is live through the canonical pollination path | Confirmed | `agronomy-field-weather.ts:21-26` |
| Pollination settlement is weather-scaled with a 0.4 floor | Confirmed | `engine/bees.ts:1627-1648` |
| "Index is per apiary, not per hive" (stage 1) | Corrected (mechanism) | `get_apiary_quality` projects per colony (`registry-livestock-bees.ts:190`), but the general observation shares calendar bloom and one global `nectarWindow` (`observe-views.ts:2713-2717`, `:2757`) |

## What changed and why

- M1, L1, L2 and L3 reproduce exactly at their cited symbols.
- M2 was corrected: `settleApiaryWinterAndStorage` already derives `honeyFloralPurityPct` from bloom state (`blooming ? 92 : bloomActive ? 88 : 80`) and `honeyMoisturePct` from ambient humidity (`bees-winter-storage.ts:118-122`), and both flow into grade at harvest and sale. The defensible residue is narrower: flight weather/dearth history never enters grade. It is downgraded to Low because quantity already carries the dearth penalty and the quality channel has indirect weather inputs.
- New: the observation/live divergence. `get_apiary_quality` and the nightly loop resolve bloom from the colony's seam field, cut blackout and `WILDFLOWER_GAP_FACTOR`; `projectApiaryBlocks` uses `apiaryBloomActive(clock.day)` for every colony and attaches one `nectarWindow` computed from the most recently cut field (or `fields[0]`). An agent timing harvest from `get_observation` can therefore be misled in both directions (overstated during a cut blackout, understated during a field bloom outside the calendar).

## Cross-report notes

- Root causes: **RC1** (observation without enablement), **RC2** (quality/moisture not cascaded), **RC5** (two authorities for one value).
- Shares the bloom-authority problem with `bloom-calendar-farmer` (F33-01/F33-04): NEW-BF-01 and F33-04 are the same "calendar vs field" split seen from the observation and the nightly-flow side. Fix them together; the seam-field projection helper already exists.
- M1's dead-helper cluster is adjacent to `pollinationForageGrade`, a third copy of the forage-weather curve; a consolidation fix must update both the apiary and agronomy paths in one change.
