# Gate 3 — Progressive and bounded

Verdict: **Pass with caveats** (source-verified).

Litter decay, health debit, lay loss and uncollected-egg accrual grow under clamps with integer dozens and cents.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `perform_species_chore` (`manage_litter`, `check_brooder`, `collect_eggs`), `manage_livestock action=feed`/`water`/`microclimate`, `manage_poultry action=light`/`molt`. |
| Registration / availability predicate | Livestock domain present; `speciesDetail` must exist for litter/brooder Night mechanics. |
| Handler | `performSpeciesChore`; `registerSpeciesDetail`; `updateLivestock`; `advanceSpeciesChoresNight`; `advanceLayerProgramNight`. |
| Engine mutation | `advanceSpeciesChoresNight`: `litterConditionPct = max(0, litter - LITTER_DECAY_PER_NIGHT 2)` per night; `< LOW_LITTER_PCT 40` ⇒ `healthPct - LOW_LITTER_HEALTH_PENALTY 2`; brooder out of 24–35 °C ⇒ `-1`; brooder temp expires after 7 d. `floorEggDegradationFor` clamps broken to `FLOOR_EGG_MAX_BROKEN_PCT 60` and contamination to `FLOOR_EGG_MAX_CONTAMINATION_PCT 50`, with a union `lossPct`. `collectableEggUnits` floors (`Math.floor`) and never rounds up. |
| Scheduler / Night caller | `runNightDomainPasses` → `advanceLayerProgramNight`, `advanceSpeciesChoresNight`. |
| Persisted state | `speciesDetail.litterConditionPct`, `brooderTempC`, `floorEggAgeDays`, `floorEggBrokenPct`, `floorEggContaminationPct`, `floorEggNightYearIndex/Day`, `broodyHead`; `productUnits`; lot `grade`, `storageQuality`. |
| Observation / alert | `SPECIES_CHORE_MISSED` notice (when `daysSince % intervalDays === 0`), `FLOOR_EGG_DEGRADED` notice with the lost-unit count, `speciesChoreAlerts` due rows, `poultryAlerts` shell/light. |
| Recovery action | `manage_litter` (+20 litter, 1 400 c), `check_brooder` (900 c), `collect_eggs` (700 c), `manage_livestock action=feed`/`water`. |
| Buyer / disposal gate | `eggLotShellMultiplier` (B 0.6, C 0.5) and `eggShellQualityMultiplier` read the persisted shell/grade; contamination refuses via `lotGradeHoldQuarantineBlock`. |
| Ledger / NAV settlement | Integer cents per `postLedgerEntry`; `valueCents = dozens * EGG_CENTS_PER_DOZEN` (320) on a collected lot. |

## Bounds verified

- Litter 60 → hits 40 after 10 nights (`-2`/night); the health debit starts below 40, not at it.
- Floor eggs: grace `FLOOR_EGG_GRACE_DAYS = 2`, full age `FLOOR_EGG_MAX_AGE_DAYS = 21`, scale `FLOOR_EGG_AGE_SCALE_DAYS = 14`; wet litter ×1.5, warm coop ×0.5 acceleration; `BROODINESS_MAX_SUPPRESSION = 0.5`.
- Collection cap per call: `min(floor(stockUnits/12), floor(layingHead*0.08))` dozens, so 60 head can collect at most 4 dozen (48 units) per call.

## Caveat

**Shell quality never degrades from feed, water, litter or age** (F-04): `shellQualityPct` is only written by `registerPoultryCycle` (100), `placeChicks` (96), `startForcedMolt` (−6, floor 60) and molt recovery (+4, cap 100). The prompt's "stale feed and water reduce lay and shell quality" is true for lay only.

Evidence class: source-verified.
