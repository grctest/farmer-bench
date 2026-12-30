# Stage 5 — Alerts and Night effects

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Alert surfaces and their sources

| Surface | Source | Row shape | Notes | Evidence |
|---|---|---|---|---|
| `speciesChoreAlerts` | `species-husbandry.ts:669-782` | `{ id, kind:'event', message, severity, enablingTool?, dueDay?, choreId?, herdId? }` | one due row per compatible chore; a second `:missed` row when `daysSince >= 2 * interval`; also pen-cleaning (`penCleaningDueDays`) and neglect (`herdIsNeglected`) rows; working-dog `yard_siting` row lists the missing siting flags | source-verified |
| `get_species_status` | `registry/species-husbandry.ts:81-108` | `{ herds[], due: number, contaminatedEggLots? }` | `due` is a count only; `herds` are filtered to `speciesDetail !== undefined`, so an unregistered herd is invisible to this tool | source-verified |
| `get_observation.alerts` | `observe-views.ts:7617` (fan-in) then `mergeAlertsById` (`:7670`) | full alert rows | species alerts are not sliced before merging; no cap found on the alerts array | source-verified |
| `get_observation.speciesChoreView` | `observe-views.ts:8845-8848` | `{ due: number, chores: [...] }` | `speciesChoreProjection` slices to `MAX_SPECIES_CHORE_PROJECTION = 8` (`species-husbandry.ts:784-808`) with no ordering by severity or due day | source-verified |
| `observe-alerts` poultry view | `observe-alerts.ts:5241-5292` | brooder temp/target/code, litter condition/threshold/decay | reads `speciesDetail` only | source-verified |
| `observe-alerts` guardian walk | `observe-alerts.ts:5313-5330` | `recorded`, `lastYearIndex`, `lastDay`, `daysSince` | reports the species-detail stamp, not the effective reduction (`manage_predation action=risk` carries `guardianWalkEfficacyPct`) | source-verified |

## Night pass trace

| Step | Caller | Mutation | Notes | Evidence |
|---|---|---|---|---|
| Entry | `labor-system.ts:580` inside `runNightDomainPasses` | advances all herds | called from owner-only `:658-671` and hired-crew `:1210-1218`; phase `night` required (`species-husbandry.ts:951-953`), so a non-night call returns state unchanged | source-verified |
| Litter decay | `species-husbandry.ts:966-971` | `litterConditionPct = max(0, prev-2)`; `healthDelta -= 2` when `< 40` | poultry only | source-verified |
| Brooder expiry | `:972-997` | removes `speciesDetail.brooderTempC` once `now - lastBrooderCheck >= 7`; applies −1 health when the persisted temp is outside 24–35 °C | top-level `herd.brooderTempC` is never cleared | source-verified |
| Missed notices | `:998-1013` | `SPECIES_CHORE_MISSED` once per interval multiple; `collect_eggs` once at `daysSince === 1` | only fires when a last stamp exists; a never-performed chore never emits a missed notice | source-verified |
| Floor-egg aging | `:876-943` | ages uncollected `productUnits`; writes `floorEggAgeDays`, `floorEggBrokenPct`, `floorEggContaminationPct`, `floorEggNightYearIndex/Day`, `broodyHead`; deducts broken units and publishes `FLOOR_EGG_DEGRADED` | runs for layer herds even without `speciesDetail` | source-verified |
| Egg cold chain | `:1014-1050` | steps `grade` down for warm/stale lots, publishes `EGG_COLD_CHAIN`/`EGG_STALE` | warm branch unreachable for lots without `holdingTempC` (SC-08) | source-verified |
| Care-neglect delivery | `livestock-tick.ts:566-583` (not in the species pass) | `beddingStalenessPenaltyPerDay` and `careStatus().healthPenaltyPerDay` reduce `healthPct` on the Night tick | this is the live consumer of `manage_litter`'s `bedding` care stamp and of the care ledger generally | source-verified |
| Duty-of-care alert | `speciesChoreAlerts` `:712-719` | `herdIsNeglected(herd, clock)` (`care.ts:453-455`) | only fires when a care ledger exists and feed/water age > 1 day | source-verified |

## Checks

- **`advanceSpeciesChoresNight` has a live caller on owner-only and hired-crew farms.** `runNightDomainPasses` is the single collector (`labor-system.ts:551-598`), invoked from the owner-only branch when `state.labour === undefined` (`:658-671`) and from the hired-crew branch (`:1210-1218`). **Source-verified.**
- **Litter decay, brooder expiry and missed-chore notices run.** All three are inside the mapper at `species-husbandry.ts:961-1007`, and the pass returns the same state when nothing changed (`:1052-1057`). **Source-verified.**
- **Neglect penalties actually run.** `careStatus().healthPenaltyPerDay` and `beddingStalenessPenaltyPerDay` are consumed in `livestock-tick.ts:566-583` and folded into `adjustedHealthPct`. This is the live end-to-end consumer of the bedding stamp written by `manage_litter` and the water stamp written by `water_yard`. **Source-verified.**
- **`speciesChoreAlerts` and `get_species_status` disagree in shape.** `get_species_status` returns `{ due: number }` only and hides unregistered herds (`registry/species-husbandry.ts:95-107`), while the alert engine knows all species-compatible herds including unregistered ones (`species-husbandry.ts:702-765`). The agent sees a nonzero `due` for a herd absent from `herds`, with no chore list. **SC-10 (Low).**
- **The dedicated projection can drop due chores.** `speciesChoreProjection` takes the first 8 rows of `speciesChoreAlerts` filtered to rows with `choreId` (`species-husbandry.ts:787-808`). With two poultry herds (3 chores each), a sheep herd (2) and a dog herd (6) the projection exceeds 8; the cut is order-based, not severity- or due-date-based. The full `alerts` fan-in still carries them, so this is friction, not concealment. **SC-10 (Low).**
- **Missed-chore notices never fire for a chore that was never performed.** `lastChoreOrdinal` returns `undefined` and the loop `continue`s (`:1005-1007`). A steward who registers and then silently ignores `hoof_check` (60 d) gets only the recurring "due" alert, which is fine, but the `SPECIES_CHORE_MISSED` code is not a reliable indicator of a never-done chore. **Source-verified (behaviour note).**
- **Interval-based due alerts are correct while execution is not.** `speciesChoreAlerts` computes `dueDay = last + intervalDays` (`:750-751`) and the missed row fires at `2 * interval` (`:765-778`); this is why the advisory-execution gap (SC-03) is visible as an inconsistency between alert cadence and the acceptance gate.
- **Missed-chore and floor-egg notice ids are unique.** `uniqueNoticeId` is used with year/day/herd/chore or lot id (`:793`, `:868`, `:1029`), so a retry or replay does not duplicate. **Source-verified.**
- **No duplicate `NOTICE-SPECIES-*` from the routine path.** There is no other writer of species-chore notices outside `speciesHusbandry`/`observe`. **Source-verified.**

## Stage verdict

The alert and Night layers are wired end to end: due/missed alerts, litter-decay and brooder-expiry penalties, floor-egg degradation, cold-chain grading, and the care-ledger health penalties all run on both labour paths. The gaps are the advisory interval enforcement (SC-03), the low-information `get_species_status` due readout and the capped `speciesChoreView` projection (SC-10).
