# Findings and fixes — weather-driven fly and lameness husbandry

Re-derived on 2026-12-28 from the current tree under `src/` and `lat.md/`. Runtime evidence is seed 1 through the engine/tool dispatcher (see [verification.md](verification.md)). Severity is ranked by impact on the agent's weather-fly-lameness loop.

## Summary

| ID | Severity | Title | Primary files |
|---|---|---|---|
| F1 | High | Footbath-only parasite programme suppresses fly-strike + notices | `livestock-husbandry.ts#herdDiscipline`, `#programmePenalties` |
| F2 | High | Per-tick health recovery cancels the nightly fly/lameness penalty | `livestock-tick.ts#advanceHerdForTick`, `livestock.ts#updateLivestock` |
| F3 | Medium | Wet-weather lameness/penalty notices truncated to three | `livestock-husbandry.ts#herdDiscipline` |
| F4 | Medium | Barn hygiene does not feed lameness; managed herds skip crowding/disease lameness | `livestock-husbandry.ts#lamenessScoreForHerd`, `#herdDiscipline` |
| F5 | Medium | No enabling-tool hints; `get_herd_status` omits fly/lameness/footbath state | `observe-views.ts#projectHerdBlocks`, `foundation.ts#herdStatus` |
| F6 | Medium | `SHEAR_HEAT_RECOVERY_SHARE` is a dead constant | `livestock-husbandry.ts`, `livestock-ration.ts#heatRecoveryShareFor` |
| F7 | Medium | Shear `heatRelief` advisory uses a wrong calendar month | `animal-care.ts#seasonalMonth` |
| F8 | Medium | Fly-control-only programme activates FEC + housing-check penalties | `livestock-husbandry.ts#herdDiscipline` |
| F9 | Low | Dead `manage_livestock action=shear` branch | `registry-livestock.ts` |
| F10 | Low | `flyRiskBand` freshness uses day-of-year (divergent authority) | `observe-views.ts#projectHerdBlocks` |
| F11 | Low | `dip_footbath` has no species gate, rotation stamp, or age readout | `animal-care.ts#dip_footbath`, `livestock-husbandry.ts` |

---

## F1 — [High] Footbath-only parasite programme suppresses the fly-strike hazard and its enabling notice

**Evidence:** `runtime-probed` + `source-verified`.

`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (line ~377) computes:

```ts
const programmeActive = programme !== undefined &&
  (programme.lastFecYearIndex !== undefined || programme.fecEpg !== undefined ||
   programme.drenchPlanId !== undefined ||
   programme.flyControlWindowId !== undefined || programme.flyControlDay !== undefined);
```

`dip_footbath` (`src/farmbench/tools/registry/animal-care.ts`, order 94.4) and `manage_livestock action=footbath` (`registry-livestock-parasites.ts`, ~line 205) call `recordFootbath`, which writes `parasiteProgramme` with only `lastFootbathYearIndex`/`lastFootbathDay`. That object makes `programme !== undefined` true and `programmeActive` false.

`herdDiscipline` then takes the `if (programme !== undefined)` branch and calls `programmePenalties({ activeProgramme: false, ... })`. In `#programmePenalties`:
- the FEC block is guarded by `programmeActive`,
- the **fly-strike block is guarded by `programmeActive`** (skipped),
- the lice/mange block is guarded by `programmeActive` (skipped),
- the wet-footbath block still runs (not guarded).

The `else if (unmanagedFlySeason)` branch (which emits the "fly season with no parasite programme: call manage_livestock action=fly_control" notice) is not reached because `programme !== undefined`.

**Probe (seed 1, day 81, fly season, 40-head sheep in a barn, no fly control):**

| Herd state | `herdDiscipline.healthPenalty` | `mortalityRate` | notices |
|---|---|---|---|
| no parasite programme | 0.65 | 0.001 | fly control not set / FEC / housing |
| footbath-only programme | **0** | **0** | **[]** |

**Impact:** one 1,000c footbath permanently immunises a flock against fly strike, lice/mange and the fly-control advisory — the agent has no incentive (or signal) to buy fly control. This is the remaining high-priority caveat named in the prompt notes.

**Fix:** decouple the footbath stamp from `programmeActive` and do not let a footbath-only programme mask the unmanaged fly path.

In `src/farmbench/engine/livestock-husbandry.ts`:
```ts
// herdDiscipline (~line 377)
const programmeActive =
  programme !== undefined &&
  (programme.lastFecYearIndex !== undefined ||
    programme.fecEpg !== undefined ||
    programme.drenchPlanId !== undefined ||
    programme.flyControlWindowId !== undefined ||
    programme.flyControlDay !== undefined ||
    programme.housingCheckYearIndex !== undefined);

const flyProgrammeActive =
  programme !== undefined &&
  (programme.flyControlWindowId !== undefined || programme.flyControlDay !== undefined);
```
Then change the `else if (unmanagedFlySeason)` at line 417 to `else if (unmanagedFlySeason || (programme !== undefined && !flyProgrammeActive))`, or better: drop the `programmeActive &&` guard in the fly block of `#programmePenalties` (~line 886) so a herd in fly season always pays the fly penalty until `flyControlFresh`/window matches:
```ts
if (input.flySeason && input.flyWindowId !== input.currentFlyWindowId && !flyControlFresh) { ... }
```
and gate only the FEC and housing checks on `programmeActive`.

---

## F2 — [High] Per-tick health recovery neutralises the nightly fly/lameness penalty

**Evidence:** `runtime-probed` + `source-verified`.

`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (line ~948):
```ts
const dHealth = night ? discipline.healthPenalty + parasite.healthPenaltyPerDay : 0;
```
so on the morning/afternoon/evening ticks the husbandry penalty is 0. `src/farmbench/engine/livestock.ts#updateLivestock` (line ~300):
```ts
const recovering = (update.healthPenalty ?? 0) <= 0 && !starved;
let healthPct = ... recovering ? Math.min(100, group.healthPct + 0.25) : group.healthPct;
```
That is `+0.25 × 3 = +0.75` health per day against a fly penalty of 0.4 (unshorn 0.65 with FEC/housing; 0.9 on wet fly days). `adjustedHealthPct` in `livestock-tick.ts` subtracts the penalty only on the night tick.

**Probe:** controlled seed-1 365-day discipline model (112 fly days, 20 wet days, using the engine's recovery cadence):
- fully managed: end health 100, condition 5, head 40
- shorn only: end health 100, condition 5, head 40
- unmanaged unshorn: end health 100, condition 5, head **39**
- footbath-only: end health 100, condition 5, head 40 (F1)

**Impact:** the fly/lameness/parasite loop is nearly cosmetic. Health never accumulates damage, condition never drops, welfare stays high, and the year-end mortality is ~1 head of 40. The 365-day NAV gradient between managed and unmanaged is dominated by the wool clip and costs, not by pressure.

**Fix:** make husbandry deductions persist across the day rather than being erased.

In `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`:
```ts
// Carry the night's husbandry debit into the day ticks so recovery cannot outrun it.
const dailyHusbandryDebit = night ? discipline.healthPenalty + parasite.healthPenaltyPerDay : 0;
```
Options (choose one, smallest first):
1. In `src/farmbench/engine/livestock.ts#updateLivestock`, cap recovery to `Math.max(0, 0.25 - (update.healthPenalty ?? 0))` and apply `update.healthPenalty` on every tick (change the `dHealth` in `advanceHerdForTick` to apply `dailyHusbandryDebit / 4` on all four ticks), or
2. Keep the night debit but delete/limit the `+0.25` recovery when the herd has an active `discipline.healthPenalty` on its last Night tick (persist a `husbandryDebt` seam), or
3. At minimum, reduce the day-tick recovery so the Night penalty exceeds it: e.g. `+0.1` per day tick (0.3/day) so a 0.4–0.9/night penalty leaves a real cumulative debit.

Regression to add: 112 fly days unmanaged must drop health below 90 and condition below 4.5 (currently 100/5).

---

## F3 — [Medium] Wet-weather lameness (and other) notices truncated to three

**Evidence:** `runtime-probed`.

`src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (line 611) returns `notices: notices.slice(0, 3)`.
On seed 1 day 97 (wet + fly), `herdDiscipline` returned `healthPenalty: 0.9` but only the first three notices:
`[fly season with no parasite programme…, no FEC-driven drench plan…, fly control not set…]`.
The footbath notice ("footbath rotation slipped in wet weather: lameness spreads") and housing-check notice were dropped.

**Impact:** a 0.25/day lameness penalty is applied with no agent-visible notice whenever fly/FEC notices fill the window. The agent cannot connect the health loss to the missing footbath.

**Fix:** in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, remove the hard `slice(0, 3)` (the tick already caps notices to the persisted list) or cap per channel and always keep the penalty-bearing notices:
```ts
const penaltyNotices = notices.filter((n) => /penalty|slipped|not set|overdue|strike/.test(n));
const other = notices.filter((n) => !penaltyNotices.includes(n));
return { ..., notices: [...penaltyNotices, ...other].slice(0, 8) };
```

---

## F4 — [Medium] Barn hygiene does not feed lameness; managed herds skip crowding/disease lameness

**Evidence:** `source-verified` (+ runtime `lamenessScoreForHerd` values).

`src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` (line 2168) reads only:
- stale footbath in wet (`input.wet`),
- density `> 1`,
- health `< 75` or active disease.

It does **not** read `herd.predation?.beddingConditionPct`, so `checkBarnHygiene` / `remediate_pen` cannot lower lameness. Hygiene reaches `herdDiscipline` only through `ammoniaPpmForHerd` (≥25 ppm) and the feedlot `penConditionGainFactor`.

Separately, `#herdDiscipline` (line ~541) gates the whole lameness block on `programme === undefined`; a herd with a parasite programme (fly control, footbath) skips the crowding and health/disease lameness points entirely.

**Impact:** the prompt's "wet months → footbath and board hygiene" loop is only half-wired; hygiene actions do not change the lameness score the agent sees.

**Fix:**
1. In `#lamenessScoreForHerd`, add the bedding leg:
```ts
const bedding = herd.predation?.beddingConditionPct ?? 90;
if (bedding < 60) score += 1;
```
2. In `#herdDiscipline`, instead of skipping lameness for managed herds, keep the wet-footbath leg in `#programmePenalties` (to avoid double counting) but always apply the non-footbath points from `#lamenessScoreForHerd` (crowding + health/disease), e.g. call a shared helper with the footbath point disabled when a programme is present.

---

## F5 — [Medium] No enabling-tool hints; `get_herd_status` omits fly/lameness/footbath state

**Evidence:** `source-verified` (probe: `get_herd_status` had no `lameness`/`fly` reference; observation `flyRiskBand`/`lamenessScore` had no hint).

- `observe-views.ts#projectHerdBlocks` (~line 6596) publishes `flyRiskBand` and `lamenessScore` as bare values; no `enablingTool` and no alert is emitted by `predationAlerts` or `observe-alerts`.
- `foundation.ts#herdStatus` has no fly/lameness/footbath fields (grep for `lameness|flyRisk|shear|footbath` returns nothing).

**Fix:**
- Add `flyRiskEnablingTool`/`lamenessEnablingTool` to `HerdObservation` and the matching fields from `lamenessScoreForHerd`/`flyWindowId` to `herdStatus`, plus `daysSinceFootbath` (via `footbathOrdinalFor`) and `flyControlValidThroughDay`.
- Add an alert in `observe-alerts.ts` with `code: 'FLY_SEASON_UNCONTROLLED'` / `'FOOTBATH_OVERDUE'` and `enablingTool`.

---

## F6 — [Medium] `SHEAR_HEAT_RECOVERY_SHARE` is a dead constant

**Evidence:** `source-verified` (only `tests/unit/engine/chunk-t5-poultry.test.ts` references it).

`src/farmbench/engine/livestock-husbandry.ts` line 1847 declares `export const SHEAR_HEAT_RECOVERY_SHARE = 0.5`, but the live heat relief in `livestock-ration.ts#heatFactorForHerd` uses `heatRecoveryShareFor(speciesId)` → `SPECIES_HEAT_RECOVERY_SHARE['sheep']` = 0.5. The two authorities can drift.

**Fix:** in `src/farmbench/engine/livestock-ration.ts` import `SHEAR_HEAT_RECOVERY_SHARE` and use it for `sheep` in `SPECIES_HEAT_RECOVERY_SHARE` (or derive `heatRecoveryShareFor('sheep')`), so the published constant is the single authority; remove the duplicate if preferred.

---

## F7 — [Medium] `husbandry_task shear` `heatRelief` advisory uses a wrong calendar month

**Evidence:** `runtime-probed` (seed 1 day 81: `heatRelief: false`; `seasonalMonth(81)` = 3).

`src/farmbench/tools/registry/animal-care.ts` line 153:
```ts
function seasonalMonth(day: number): number { return Math.floor((day - 1) / 30.4) + 1; }
```
assumes day 1 = January 1. The crop year starts on March 1 (`core/calendar.ts#calendarDateFromRunDay(93) = June 1`), so the real June-August days (93–213) map to `seasonalMonth` 4–7. `SHEAR_HEAT_RELIEF_MONTHS = [6,7,8]` therefore only becomes true from day ~183, after most of the fly season. Meanwhile `shearReliefActive` is active immediately for 120 days.

**Fix:** replace the month check at line 866 with the single engine authority:
```ts
heatRelief: shearReliefActive(herd, state.clock.yearIndex * 365 + state.clock.day)
```
or map via `calendarDateFromRunDay(state.clock.day).month`.

---

## F8 — [Medium] Fly-control-only programme activates FEC and housing-check penalties

**Evidence:** `runtime-probed` (after `fly_control`: `herdDiscipline.healthPenalty = 0.25`, notices "no FEC-driven drench plan" and "lice/mange housing check overdue").

`programmeActive` is true when only `flyControlWindowId`/`flyControlDay` exist, and `#programmePenalties` guards the FEC and lice/mange blocks on `programmeActive`. So the first time an agent calls `fly_control` on a previously unmanaged sheep herd it also starts paying 0.15 FEC + 0.1 housing per night.

**Impact:** the fly-control action has a hidden 0.25/night surcharge; a partially managed herd can end up penalised for a programme it did not know it had started.

**Fix:** split `programmeActive` into `parasiteActive` (FEC/drench/housing) and `flyActive` in `#herdDiscipline` and pass both to `#programmePenalties`, gating the FEC and housing blocks on `parasiteActive` only (or document the coupling in the `fly_control` description and return a `programmeActivated` warning in its result).

---

## F9 — [Low] Dead `manage_livestock action=shear` branch

**Evidence:** `runtime-probed` (`VALIDATION_ERROR {"action":"shear"}`); `source-verified`.

`src/farmbench/tools/livestock/registry-livestock.ts:391` has `if (action === 'feed' || action === 'water' || action === 'shear')` scope handling, but `'shear'` is not in `MANAGE_LIVESTOCK_ACTIONS` (line 3660) and has no handler, so `manageLivestock` falls through to `VALIDATION_ERROR`. The live shear routes are `shear_wool` and `husbandry_task` (`task: 'shear'`).

**Fix:** remove the `'shear'` branch, or add `'shear'` to `MANAGE_LIVESTOCK_ACTIONS` and forward it to the `husbandry_task` handler.

---

## F10 — [Low] `flyRiskBand` freshness uses day-of-year instead of absolute ordinal

**Evidence:** `source-verified`; latent (no shipped fly season crosses a year boundary within 90 days).

`src/farmbench/engine/observe-views.ts` line ~6598:
```ts
const fresh = controlDay !== undefined && clock.day - controlDay >= 0 &&
  clock.day - controlDay < FLY_WINDOW_DAYS;
```
`programmePenalties` compares absolute ordinals (`currentDay - flyControlDay`). At a year rollover the observation would report `high` while the engine considers the window fresh (and vice versa).

**Fix:** compute `const clockOrdinal = clock.yearIndex * 365 + clock.day;` and use `clockOrdinal - controlDay` in the observation.

---

## F11 — [Low] `dip_footbath` has no species gate, no rotation stamp, and no age readout

**Evidence:** `source-verified`.

`src/farmbench/tools/registry/animal-care.ts#dip_footbath` (line 1920) accepts any herd (description says "ruminant"), calls `recordFootbath` but never sets `footbathRotationId` (unlike `manage_livestock action=footbath`), and returns only `{herdId, costCents}`. `footbathOrdinalFor` exists but is never surfaced.

**Fix:** validate `ruminantSpecies(herd.speciesId)` (return `WRONG_SPECIES` otherwise), stamp `footbathRotationId`, and include `lastFootbathYearIndex/lastFootbathDay/daysUntilRebath` in the tool data and the herd observation.

---

## Regression checks to add

- `herdDiscipline` on a fly-season day after `dip_footbath` must still return the fly penalty (`healthPenalty >= 0.4`, `mortalityRate >= 0.001`).
- 112-day fly season with a care ledger: unmanaged unshorn must lose > 10 health and drop condition below 4.5 (currently 0 / unchanged).
- On a wet + fly day, `herdDiscipline` must include the footbath notice in the returned notices.
- `fly_control` on an unmanaged sheep herd must not trigger FEC/housing penalties.
- `husbandry_task shear` on a day inside the fly season must report `heatRelief: true` (once F7 is fixed).
- `checkBarnHygiene` must reduce `lamenessScoreForHerd` when the hygiene leg is added.


---

## Implementation status

Implemented and verified on 2026-12-30 against the current tree. Targeted regression coverage lives in `tests/unit/engine/weather-fly-lameness-fixes.test.ts`.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, `#programmePenalties`, `#husbandryPressureFor` | `bun test tests/unit/engine/weather-fly-lameness-fixes.test.ts` — F1 tests pass (`healthPenalty >= 0.4`, `mortalityRate >= 0.001`, fly notice present) |
| F2 | High | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` (`dHealth / 4`), `src/farmbench/engine/livestock.ts#updateLivestock` (recovery capped), `src/farmbench/engine/livestock-reserves.ts#conditionDrift` (`husbandryStress`) | Same file — F2 test passes (penalty caps recovery and lowers health vs recovery tick) |
| F3 | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (8-notice cap; penalty-bearing footbath notice retained) | Same file — F3 wet+fly test contains `footbath rotation slipped in wet weather: lameness spreads` |
| F4 | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#lamenessScoreForHerd` (bedding leg + unwrapped crowding), `#herdDiscipline` (managed herds keep non-footbath legs) | Same file — F4 test passes (dirty bedding raises score; managed crowded/sick herd pays lameness penalty) |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#HerdObservation`, `src/farmbench/engine/observe-views.ts#projectHerdBlocks`, `src/farmbench/tools/registry/foundation.ts#herdStatus`, `src/farmbench/engine/observe-alerts.ts#herdPressureAlerts` | Same file — F5 observation/herd-status tests and alert checks pass |
| F6 | Medium | Implemented and verified | `src/farmbench/engine/livestock-constants.ts#SHEAR_HEAT_RECOVERY_SHARE`, `src/farmbench/engine/livestock-husbandry.ts` re-export, `src/farmbench/engine/livestock-ration.ts#SPECIES_HEAT_RECOVERY_SHARE` | `bun test tests/unit/engine/chunk-t5-poultry.test.ts` passes (`SHEAR_HEAT_RECOVERY_SHARE` contract retained) |
| F7 | Medium | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts` (`husbandry_task` `heatRelief` via `shearReliefActive`; `seasonalMonth` removed) | `tests/unit/engine/weather-fly-lameness-fixes.test.ts` — F7 test passes (`heatRelief: true` on a fly-season day) |
| F8 | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (split `parasiteProgrammeActive` / `flyProgrammeActive`) | Same file — F8 tests pass (fly-control-only programme has no FEC/housing penalty or notices) |
| F9 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts` (dead `'shear'` scope branch removed) | `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` passes (live shear routes unaffected) |
| F10 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (absolute `clockOrdinal` freshness) | Same file — F5/F10 rollover test passes (`managed` across year boundary) |
| F11 | Low | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts#dip_footbath` (ruminant gate, rotation stamp, age readout), `src/farmbench/engine/livestock-husbandry.ts#ruminantSpecies` export | Same file — F11 test passes (`WRONG_SPECIES` gate, `footbath-zn` stamp, `daysUntilRebath: 21`) |
| 05-hygiene proposal | Medium | Implemented and verified | `src/farmbench/engine/observe.ts#HerdObservation`, `observe-views.ts#projectHerdBlocks`, `foundation.ts#herdStatus` (bedding %, pest count, last hygiene day, hygiene enabling tool); lameness bedding leg | Same file — observation and herd-status tests pass with hygiene fields available; `manage_predation action=hygiene` now lowers lameness via bedding |
| 06-condition proposal | Medium | Implemented and verified | `src/farmbench/engine/livestock-reserves.ts#conditionDrift` (`husbandryStress`) and `livestock.ts#updateLivestock` wiring | Same file — F2/F4 tests exercise the condition path |
| 07-profit proposal | Medium | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#husbandryPressureFor`, `src/farmbench/engine/observe-views.ts#projectHerdBlocks` (`husbandryPressureCostCents`) | Same file — observation test exercises the cost field on a fly-season herd |
| 04-shearing cost note | Low | Implemented and verified | `src/farmbench/tools/registry/crop-animal-expansion.ts` (`shear_wool` description now documents the free route vs `husbandry_task` 2,000c) | `bun test tests/unit/engine/enh-sheep-shear.test.ts` passes |

Verification note: `tests/unit/engine/livestock-husbandry-rewards.test.ts` contains two pre-existing failures unrelated to this lens (cattle mineral fed to sheep expects `OK` but books `COPPER_TOXICITY`; broiler brooder test reads 298 vs 298); they were not chased per operator guidance.
