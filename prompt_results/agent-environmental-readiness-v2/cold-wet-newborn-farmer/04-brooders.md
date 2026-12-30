# 4. Brooders

Scope: `assessBrooder`, protection coverage and whether placement actually
reduces losses.

## What works

- **The assessment is real and age-shaped.**
  `src/farmbench/engine/livestock-ration.ts#assessBrooder` (line 650) sets
  `targetC = max(24, 33 - floor(ageDays/7)*3)`. Below `targetC - 3` it returns
  `BROODER_COLD` (2% mortality, 3 health penalty, piling/smothering note); above
  `targetC + 4` it returns `BROODER_HOT` (0.8% mortality, 2 health); otherwise
  `BROODER_OK`. Direct probe: `assessBrooder(28, 1)` →
  `BROODER_COLD` (target 33 C).
- **The tick applies the assessment.** `herdDiscipline`
  (`src/farmbench/engine/livestock-husbandry.ts`, lines 445–462) runs it when
  `herd.brooderTempC !== undefined`, `daysSinceBirth <= 21` and the herd is
  `layer`/`broiler`; it adds `healthPenalty` and subtracts
  `ceil(brooderHead * mortalityRate)` where `brooderHead = newbornHeadFor(herd, 0)`.
- **The advertised chore stamps a correct setpoint.**
  `perform_species_chore chore=check_brooder` costs 900c on a 7-day interval and
  writes `brooderTargetTempC(daysSinceBirth)` (which matches
  `assessBrooder`'s target exactly — `src/farmbench/engine/species-husbandry.ts`
  line 61) to both `speciesDetail.brooderTempC` and the top-level
  `herd.brooderTempC`, then records the check stamp.
- **The microclimate tool is the manual override.**
  `manage_livestock action=microclimate brooderTempC` validates 20–45 C, charges
  3,000c on a change, and writes `herd.brooderTempC`
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`).
- **A brooder readout exists.** `get_observation` populates `brooder` (temp,
  target, code, health penalty, note) for poultry whose `speciesDetail` carries
  a brooder temperature.

## What is broken or missing for an AI agent

- **Head loss is inert for hatchery-placed chicks.**
  `placeChicks` (`src/farmbench/engine/poultry.ts` line 464) adds `batch.hatched`
  to `herd.head` but does not set `newbornHead` or `colostrum.newborns`, and
  `newbornHeadFor(herd, 0)` therefore returns `0`. The brooder block applies the
  health penalty but zero head loss. Runtime probe on a 500-bird layer herd:
  `brooderTempC 22` vs `34` both ended at `head 499` (the single loss came from
  the cold-wet newborn path), with health `96.58` vs `99.58`. So "placement"
  buys a modest health bonus, not the 2% smothering loss the assessment
  advertises.
- **The brooding window collapses early.** `newbornHead` is deleted once
  `newbornExpiryAgeDays > 3` in `livestock-tick.ts`; combined with the
  `newbornHeadFor(herd, 0)` fallback, any head-loss leg of the brooder is gone
  for days 4–21 of the `daysSinceBirth <= 21` assessment window.
- **Observation brooder readout does not follow the advertised tool.** The
  `brooder` block reads only `herd.speciesDetail.brooderTempC` (requires
  `register_species_detail`); `manage_livestock action=microclimate brooderTempC`
  writes the top-level field. Runtime probe: after the microclimate call the
  observation showed `brooder: undefined`; only after `register_species_detail`
  + `check_brooder` did it appear. An agent that uses the documented microclimate
  action gets no brooder feedback.
- **The brooder interval assumes a herd-level age.** `check_brooder` uses
  `herd.daysSinceBirth`, which for layer flocks is the oldest cohort and is not
  reset by `placeChicks`; in the probe a 126-day flock got `targetC 24` and
  `BROODER_OK` even though the newly placed chicks need ~33 C. The poultry
  `BatchState` placement date exists but is not used.
- **Expiry removes the reading rather than flagging it.** After the 7-day
  check interval, `advanceSpeciesChoresNight` deletes `speciesDetail.brooderTempC`,
  and the tick's top-level `herd.brooderTempC` is not cleared, so the two
  brooder fields drift and `get_observation` can disagree with the tick.
- **`manage_livestock action=microclimate`'s validation message omits
  `airflowHours`**, so a malformed airflow call reports an incomplete reason list.

## How to fix it

- Make `placeChicks` (and `advanceHatcheryNight` on hatch) persist a newborn
  cohort: set `newbornHead`/a newborn-age stamp from the batch placement date,
  or compute age from `placementYearIndex/placementDay`. Then
  `newbornHeadFor` will return real birds and the brooder loss will land.
- Derive brooder age from the youngest batch placement (or the tracked newborn
  stamp) rather than the herd's oldest `daysSinceBirth`, and keep the brooder
  check target matched to that age.
- Read `brooder` from `herd.brooderTempC ?? herd.speciesDetail?.brooderTempC` in
  `buildObservationTail`, and expire both fields from the same interval rule.
- Extend the `newbornExpiryAgeDays` window to match the 21-day brooding horizon
  (or keep an explicit `newbornHeadExpired` state) so the head-loss leg does not
  vanish at day 4.

## Evidence

- Source: `src/farmbench/engine/livestock-ration.ts#assessBrooder`,
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (brooder block),
  `src/farmbench/engine/livestock-tick.ts` (`newbornHead` set/expire),
  `src/farmbench/engine/poultry.ts#placeChicks`,
  `src/farmbench/engine/species-husbandry.ts#brooderTargetTempC`,
  `#performSpeciesChore` (`check_brooder`), `#advanceSpeciesChoresNight`,
  `src/farmbench/engine/observe-alerts.ts` (brooder readout),
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
  (`microclimateLivestock`), `lat.md/livestock.md`, `lat.md/tool-catalog.md`.
- Runtime: layer probe (`brooderTempC` 22 vs 34); dispatcher probe of
  `manage_livestock action=microclimate brooderTempC` before/after
  `register_species_detail` + `check_brooder`.

## Stage verdict

**Partial.** `assessBrooder` and the setpoint chore are sound and reachable, but
placement does not actually reduce brooder mortality for hatched/placed chicks,
and the observation readout follows a different field than the advertised tool.
