# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/24-cold-wet-newborn-farmer.md`.
Evidence classes: `source-verified` + `runtime-probed` (see
[verification.md](verification.md)). Severity is impact on an AI agent trying to
run a protected young-stock herd through a 365-day season.

## What already works

- `assessColdWetNewborn`, `assessBrooder` and `assessCreepZone` all exist,
  are exported, and are consumed by
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`, which is called
  from the live value at Night through `advanceHerdForTick`.
- The assessment results reach real state: `discipline.headLost` is subtracted
  from the herd, goes through `settleMortality` and `updateLivestock`, removes
  book value (`removeHeadAndValue`) and posts a write-off; tracked detail
  retires the aggregate loss.
- The public tools are exposed and dispatchable: `manage_livestock` actions
  `shelter` and `microclimate`, `husbandry_task task=bedding`, and
  `perform_species_chore chore=check_brooder`. All priced and state-mutating
  (`--seed 1` dispatcher probes).
- `brooderTargetTempC` (`species-husbandry.ts:61`) now matches
  `assessBrooder`'s target exactly, so the chore no longer stamps a "cold"
  reading for a healthy flock (prior F-01 fixed).
- The brooder head fallback is `newbornHeadFor(herd, 0)` rather than the whole
  herd (prior "brooder fallback can be the whole herd" fixed for the brooder
  block).
- The 365-day `--seed 1` year has 44 freezing-and-wet days and a 7-day newborn
  window loses a mean of 0.646 head per lambing when open/wet versus 0 for a dry
  barn — protection is not cosmetic.

## Findings (highest severity first)

### F-01 [High] Bedding dryness has three definitions, and the view ignores the year boundary

- **Symptom.** For a herd bedded 3 days ago, `get_observation` returns
  `herds[].beddingDry: true` while the same response's
  `herds[].newbornCare.beddingDry` is `false`. Across New Year
  (`lastBeddingYearIndex 0, lastBeddingDay 360`; clock `yearIndex 1, day 5`,
  truly 10 days stale) the view reports `beddingDry: true`,
  `beddingStale: false`. The Night tick uses the absolute ordinal and charges
  the wet/exposure penalty.
- **Why.** Three independent implementations:
  - tick: `beddingAgeDays` / `beddingDryFor` with `BEDDING_DRY_DAYS = 7`
    (`src/farmbench/engine/livestock-husbandry.ts:697,778,787`);
  - observation: `clock.day - beddingDay` (no year index) in
    `src/farmbench/engine/observe-views.ts` (newborn/coldWet block ~6410–6447);
  - alert + `newbornCare`: `clock.day - beddingDay <= 2` in
    `src/farmbench/engine/observe-alerts.ts` (~2085–2110 and ~5150–5165).
- **Fix.** Delete both duplicates and call the shared
  `beddingAgeDays(herd, clock.yearIndex * 365 + clock.day)` /
  `beddingDryFor(herd, absoluteOrdinal)` from `observe-views.ts` and
  `observe-alerts.ts`. Add a unit test for a year-boundary stamp and a 3-day
  stamp that asserts the observation and `herdDiscipline` agree.
- **Files/symbols.** `src/farmbench/engine/observe-views.ts` (newborn block),
  `src/farmbench/engine/observe-alerts.ts` (`newborn:cold_wet`,
  `newbornCare`), `src/farmbench/engine/livestock-husbandry.ts#beddingAgeDays`,
  `#beddingDryFor`, `#BEDDING_DRY_DAYS`.

### F-02 [High] Creep-zone protection is inert for tracked piglets after day 7

- **Symptom.** The assessment and `creepDue` describe a 21-day creep window, but
  an unheated creep zone costs nothing at day offsets 8 and 12 (runtime probe:
  offsets 1/3/6 lose 3 head and raise `no creep warmth`; 8/12 lose 0 and emit
  no notice).
- **Why.** `advanceHerdForTick` sets `disciplineHerd.daysSinceBirth` to the
  newborn age only while `newbornAgeDays <= 7`
  (`src/farmbench/engine/livestock-tick.ts` ~852); on day 8 it reverts to the
  dam's age (~300), and `herdDiscipline` requires `daysSinceBirth <= 21`
  (`src/farmbench/engine/livestock-husbandry.ts` ~464–468).
- **Fix.** Add an explicit `newbornAgeDays` input to `herdDiscipline` (derived
  from `lastFarrowing*`/`colostrum.lastBirth*` in the tick) and use it for
  `creepDue` (`<= 21`) while keeping the cold-wet `newborn` gate at `<= 7`.
  Add a regression test with a farrowing stamp 8–21 days old and an unwarmed
  creep zone.
- **Files/symbols.** `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
  (`creepDue`), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
  (`disciplineHerd`, `newbornAgeDays`).

### F-03 [High] Brooder and creep head loss is not tied to the real young cohort

- **Symptom.** `placeChicks` adds head but never sets `newbornHead`/newborn age,
  so `newbornHeadFor(herd, 0)` yields `0` in the brooder block. A 500-bird layer
  at `brooderTempC 22` vs `34` both ended at `head 499` (health 96.58 vs 99.58).
  For creep, the fallback is `herd.head` (the whole herd), so an untracked herd
  loses `ceil(head * 0.25)` rather than a litter-sized number. When a detail
  seam exists, `advanceHerdDetail` retires deaths by generic vulnerability, not
  by the newborn cohort. `newbornHead` is also deleted after 3 days
  (`livestock-tick.ts`), shortening both windows.
- **Why.** `newbornHeadFor` (`livestock-husbandry.ts:142`) reads
  `herd.newbornHead` then `herd.colostrum?.newborns`, with caller-supplied
  fallbacks (`0` for brooder, `herd.head` for creep). `placeChicks`
  (`src/farmbench/engine/poultry.ts:464`) never writes either field.
- **Fix.** In `placeChicks`/hatch path persist a newborn cohort (use the batch
  `placementYearIndex/placementDay` to compute age; set `newbornHead` or a new
  `newbornAgeDays` seam). Pass the concrete `birthGain` on the calving tick
  instead of the `herd.head` fallback. In
  `livestock-detail-tick.ts#advanceHerdDetail`, pick the newborn ids first when
  the loss came from `discipline.headLost`. Keep the newborn stamp for the full
  window (7 days cold-wet, 21 days creep) instead of expiring at 3.
- **Files/symbols.** `src/farmbench/engine/poultry.ts#placeChicks`,
  `src/farmbench/engine/livestock-husbandry.ts#newbornHeadFor`,
  `src/farmbench/engine/livestock-tick.ts` (`newbornExpiryAgeDays`,
  `newbornHead`), `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`.

### F-04 [High] The brooder observation readout follows `speciesDetail`, not the advertised microclimate tool

- **Symptom.** `manage_livestock action=microclimate brooderTempC=26` writes
  `herd.brooderTempC` (OK, 3,000c) but `get_observation`'s `brooder` block is
  `undefined` (probe). It only appears after `register_species_detail` +
  `perform_species_chore chore=check_brooder`, which writes
  `speciesDetail.brooderTempC`. Also, `check_brooder` uses the herd's oldest
  `daysSinceBirth` (a mature 126-day flock gets target 24 C / `BROODER_OK`) and
  the Night pass deletes `speciesDetail.brooderTempC` after 7 days while the
  top-level field remains, so the two drift.
- **Why.** `observe-alerts.ts` (~5241–5266) reads only
  `herd.speciesDetail.brooderTempC`; `microclimateLivestock` writes only
  `herd.brooderTempC`; `advanceSpeciesChoresNight` expires only the detail copy.
- **Fix.** In `observe-alerts.ts` read
  `herd.brooderTempC ?? herd.speciesDetail?.brooderTempC`; expire both copies on
  the same interval; derive the `check_brooder` target from the youngest
  poultry batch placement rather than `herd.daysSinceBirth`.
- **Files/symbols.** `src/farmbench/engine/observe-alerts.ts` (poultry brooder
  block), `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`,
  `#performSpeciesChore`, `#brooderTargetTempC`,
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`.

### F-05 [Medium] A never-bedded herd is "wet" for cold-wet but exempt from the winter shortfall and welfare debit

- **Symptom.** With no bedding record, `beddingDryFor` returns `false` (so
  `assessColdWetNewborn` uses `wetFactor 1`), while
  `winterBeddingShortfall` returns inactive (`age === null`, lines 803–816) and
  `careStatus` adds no bedding reason. Observation omits `beddingDry` entirely
  when null, so the agent cannot see the mismatch.
- **Fix.** Treat `age === null` as stale for `winterBeddingShortfall` in
  freezing weather (or stamp a baseline `lastBeddingDay` at herd creation), and
  publish `beddingDry: false`/`beddingStale: true` rather than omitting it.
- **Files/symbols.** `src/farmbench/engine/livestock-husbandry.ts#beddingDryFor`,
  `#beddingAgeDays`, `#winterBeddingShortfall`; `src/farmbench/engine/care.ts#careStatus`.

### F-06 [Medium] Creep-zone state is invisible and unset creep scores as adequate

- **Symptom.** No `creepZoneWarmed` field in `get_observation` or
  `get_herd_status`; `livestock-welfare.ts` computes
  `creepAdequate = !facilityDefaults.creepZoneWarmed || herd.creepZoneWarmed !== false`,
  so `undefined` scores full facility points.
- **Fix.** Publish `creepZoneWarmed`/`creepAdequate` in the herd readouts and
  make `undefined` inadequate when `facilityDefaults.creepZoneWarmed` is true.
- **Files/symbols.** `src/farmbench/engine/livestock-welfare.ts` (`herdWelfare`),
  `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/foundation.ts`.

### F-07 [Medium] The cold-wet observation flag is not scoped to newborns and the alert ignores `newbornHead`

- **Symptom.** A 126-day layer flock with `newborn.head 0` reports
  `coldWetRisk: true` (probe); the `newborn:cold_wet` alert is gated on
  `herd.colostrum?.newborns ?? 0` only, so a placed chick cohort with no
  colostrum never gets it. `herdDiscipline` computes a `coldWetRisk` that the
  tick never reads.
- **Fix.** Split the published flag into exposure vs newborn risk, gate the
  alert on `newbornHead > 0 || daysSinceBirth <= 7` (including poultry batches),
  and consume `discipline.coldWetRisk` for the notice instead of recomputing it
  in observation.
- **Files/symbols.** `src/farmbench/engine/observe-alerts.ts` (`newborn:cold_wet`),
  `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/foundation.ts`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`.

### F-08 [Low] Creep warmth is a one-off 2,000c flip with no running cost or species gate

- **Symptom.** `microclimateLivestock` charges 2,000c only when the boolean
  changes; it can then stay warm all year for free, and there is no species
  gate in the handler (only the tick's `creepDue` limits its effect).
- **Fix.** Charge a recurring energy/labour cost while `creepZoneWarmed` is true
  and the herd is a farrowing swine herd; reject or ignore the toggle for
  non-swine species.
- **Files/symbols.** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#microclimateLivestock`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`.

### F-09 [Low] Cold-wet assessment ignores wind; the notice is capped and has no enabling tool

- **Symptom.** `assessColdWetNewborn` takes only `tMinC`/`precipMm`; a windy dry
  night can pass `SHELTER_OK` while `coldStressIndex` flags danger.
  `herdDiscipline` returns `notices.slice(0, 3)` and the tick's
  `HUSBANDRY_DISCIPLINE` notice has no `enablingTool`.
- **Fix.** Pass `weather.windMs` into `assessColdWetNewborn` and include a
  windchill term; stop truncating before hazard notices and set specific
  `enablingTool` hints on the discipline notices.
- **Files/symbols.** `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (`notices.slice`),
  `src/farmbench/engine/livestock-tick.ts` (discipline notice push).

## Prior-audit follow-up

The matching prior audit (`docs/issue-registry.json` F-01..F-06 for this
scenario) shows:

| Prior finding | Current status |
|---|---|
| F-01 brooder chore stamps a cold temp | fixed — `brooderTargetTempC` matches `assessBrooder` |
| F-02 cold-wet/creep ignore tracked newborn cohorts | partially fixed — `newbornHeadFor` is used, but creep becomes inert after day 7 and detail attribution is still generic (F-02/F-03) |
| F-03 three bedding windows + year boundary | **still present** (F-01) |
| F-04 never-bedded herd wet vs exempt | **still present** (F-05) |
| F-05 creep warmth free/unlimited | partially fixed — one-off 2,000c charge now, still no running cost (F-08) |
| F-06 brooder head fallback is the whole herd | fixed for brooder (`newbornHeadFor(herd, 0)`); creep still falls back to `herd.head` (F-03) |

## Implementation status

All findings were implemented directly in the current tree on 2026-12-30. No
finding remains partially implemented or blocked.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 bedding dryness has three definitions and ignores year boundary | High | **Implemented and verified** | `livestock-husbandry.ts#beddingAgeDays`/`#beddingDryFor`; `observe-views.ts` newborn block; `observe-alerts.ts` `newborn:cold_wet` + `newbornCare` | `cold-wet-newborn-fixes.test.ts` "bedding dryness and staleness use the absolute year ordinal"; `livestock-husbandry-rewards.test.ts -t "bedding dry window"` |
| F-02 creep zone inert after day 7 | High | **Implemented and verified** | `livestock-tick.ts#advanceHerdForTick` (`newbornAgeDays`, `newbornAgeDaysFor`); `livestock-husbandry.ts#herdDiscipline` (`youngAgeDays`, `creepDue`) | `cold-wet-newborn-fixes.test.ts` creep day-8 / night-tick tests; `livestock-husbandry-reproduction.test.ts -t farrowing` |
| F-03 brooder/creep head loss not tied to real cohort | High | **Implemented and verified** | `poultry.ts#placeChicks` (`newbornHead`); `livestock-tick.ts` (`NEWBORN_COHORT_WINDOW_DAYS` expiry, `birthGain`, `deathCause`); `livestock-husbandry.ts#herdDiscipline` (`birthFallback`); `livestock-detail-tick.ts#advanceHerdDetail` (`newbornHeadLost` youngest-first) | `cold-wet-newborn-fixes.test.ts` brooder-cohort, placeChicks, newborn-age tests; `livestock-cohorts.test.ts` (16 pass) |
| F-04 brooder readout follows `speciesDetail`, not microclimate tool | High | **Implemented and verified** | `observe-alerts.ts` poultry brooder block; `species-husbandry.ts#performSpeciesChore` (`check_brooder` age), `#advanceSpeciesChoresNight` (clear both copies); `registry-livestock-husbandry.ts#microclimateLivestock` message | `cold-wet-newborn-fixes.test.ts` "brooder observation follows the microclimate tool write"; `species-husbandry.test.ts` (7 pass) |
| F-05 never-bedded herd exempt from shortfall and care reason | Medium | **Implemented and verified** | `livestock-husbandry.ts#winterBeddingShortfall` (null = stale in freezing weather); `care.ts#careStatus` (`bedding` reason for never-bedded sensitive stock); `observe-views.ts` publishes `beddingDry:false`/`beddingStale:true` | `cold-wet-newborn-fixes.test.ts` year-boundary test; `physiology-tails.test.ts -t "bedding dry window"` |
| F-06 creep state invisible and unset creep scores adequate | Medium | **Implemented and verified** | `livestock-welfare.ts#herdWelfare` (`creepAdequate` swine); `observe-views.ts` (`creepZoneWarmed`, `creepAdequate`); `foundation.ts` `get_herd_status` `newborn` block | `cold-wet-newborn-fixes.test.ts` "get_herd_status publishes creep state and scopes the risk flag" |
| F-07 cold-wet flag not scoped and alert ignores `newbornHead` | Medium | **Implemented and verified** | `observe-views.ts` (`coldWetExposure`, `newbornColdWetRisk`); `observe-alerts.ts` alert gate/`enablingTool`; `foundation.ts` status flags; alert includes poultry placements via `newbornAgeDaysFor` | `cold-wet-newborn-fixes.test.ts` "mature herds do not publish newborn cold-wet risk" |
| F-08 creep warmth one-off 2,000c with no running cost/species gate | Low | **Implemented and verified** | `livestock-constants.ts` (`FEC_VALID_DAYS` moved to break cycle); `livestock-husbandry.ts#CREEP_WARMTH_CENTS_PER_DAY`; `livestock-tick.ts` Night charge; `registry-livestock-husbandry.ts#microclimateLivestock` species gate | `cold-wet-newborn-fixes.test.ts` creep tests; `w6-livestock-environment.test.ts` (11 pass) |
| F-09 wind ignored; notice cap; no `enablingTool` on discipline notices | Low | **Implemented and verified** | `livestock-ration.ts#assessColdWetNewborn` (`windMs`); `livestock-husbandry.ts#herdDiscipline` (notice cap 8, `deathCause`); `livestock-tick.ts` HUSBANDRY_DISCIPLINE `enablingTool` | `cold-wet-newborn-fixes.test.ts` "wind tightens the cold-wet exposure band" |

### Targeted commands run

- `bun test tests/unit/engine/cold-wet-newborn-fixes.test.ts` — **10 pass**
- `bun test tests/unit/engine/w6-livestock-environment.test.ts` — **11 pass**
- `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts -t farrowing` — **1 pass**
- `bun test tests/unit/engine/livestock-husbandry-rewards.test.ts -t "bedding dry window"` — **1 pass**
- `bun test tests/unit/engine/livestock-cohorts.test.ts` — **16 pass**
- `bun test tests/unit/engine/poultry.test.ts` — **14 pass**
- `bun test tests/unit/engine/species-husbandry.test.ts` — **7 pass**
- `bun test tests/unit/engine/enh-slice-01.test.ts` — **10 pass**
- `bun test tests/unit/physiology-tails.test.ts -t "bedding dry window"` — **1 pass**
- `bunx biome check` on all touched files — **0 errors** (only pre-existing warnings)

Note: `enh-herd-detail-view.test.ts` has an unrelated pre-existing failure in the
sheep wool-clip projection test; it was not touched by this work.

