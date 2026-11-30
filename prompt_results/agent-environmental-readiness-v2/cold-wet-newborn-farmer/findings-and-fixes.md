# Findings and fixes — cold-wet newborn farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: cold/wet neonatal protection via bedding, brooders and creep zones.

## Current findings

### F1 — High [S] `get_herd_status` bedding window contradicts `herdDiscipline`
`tools/registry/foundation.ts:487,499` treats bedding dry for `<= 2` days, while `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`, `observe-views.ts:1933`). On day 5 the tool reports dry bedding while the nightly pass already charges cold-wet losses. **Fix:** import `BEDDING_DRY_DAYS` into `foundation.ts` and add a three-surface agreement test. **Positive regression:** a 5-day-old bed is reported wet by tool, observation and discipline. **Negative regression:** a 1-day-old bed is dry in all three.

### F2 — Medium [S] Brooders remain poultry-only even with an explicit warmth source
`livestock-husbandry.ts:447-455` requires `speciesId === 'broiler' || 'layer'` even when `brooderTempC` is set, so calves and lambs are never assessed despite `assessBrooder` being species-agnostic (`livestock-ration.ts:582`). **Fix:** extend the gate to ruminant young stock when `brooderTempC` (or a renamed `warmthSource`) is present. **Positive regression:** a calf with `brooderTempC` set gets a brooder assessment and reduced cold loss. **Negative regression:** an adult with no warmth source is skipped.

### F3 — Medium [S] Cold-wet loss can be charged to the whole herd
`newbornHeadFor` (`livestock-husbandry.ts:132-138`) falls back to `herd.head` when `newbornHead` is absent; the loss at `:543-548` then uses that full count, so an untracked "newborn" herd can lose mature animals. **Fix:** when `newborn === true` but `newbornHead` is absent, bound the cohort by `daysSinceBirth` or refuse with a "record newborn head" enabling tool. **Positive regression:** a tracked herd of 100 head with 10 newborns loses at most 10. **Negative regression:** a herd with an explicit `newbornHead` still uses that value.

### F4 — Medium [S] Neonatal risk reads expose only a boolean
`foundation.ts:485` and `observe-views.ts:1956` publish `coldWetRisk: boolean`, while `assessColdWetNewborn` (`livestock-ration.ts:1063+`) also returns `exposure`, `newbornLossShare` and `healthPenalty`. An agent cannot compare protection options quantitatively. **Fix:** publish the full assessment fields with an enabling tool for bedding/brooder actions. **Positive regression:** a wet-cold night reports non-zero loss share and health penalty. **Negative regression:** a dry, mild night reports zero exposure.

### F5 — Low [S] Neonatal safety notices can be truncated
`livestock-husbandry.ts:580` returns `notices.slice(0, 3)`, which can drop the cold-wet/brooder notice explaining a head loss. **Fix:** prioritise mortality-causing notices before the slice or remove it. **Positive regression:** a cold-wet loss still carries its explaining notice. **Negative regression:** a benign night returns no notices.

## Resolved since the prior audit

- **Former H2 — creep zones inert for tracked cohorts:** RESOLVED. `herdDiscipline` now evaluates creep when `calvedSwine || (daysSinceBirth !== undefined && daysSinceBirth <= 21)` (`livestock-husbandry.ts:457-458`), using `newbornHeadFor` for the cohort (`assessCreepZone` in `livestock-ration.ts`). The prompt's retained caveat is no longer reproducible. [S]

## Verified working (not findings)

`assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` (`livestock-ration.ts`), `herdDiscipline` (`livestock-husbandry.ts`) and `bodyConditionScore` (`livestock-depth.ts`) are live; the tick wires assessments into `headLost`/health (`livestock-tick.ts:722-747`); `MOVEMENT_RECORD_CAP` (`livestock-cohorts.ts`) and `DISPOSAL_COMPOUND_DEADLINE_DAYS` (`livestock-husbandry.ts`) are published; schema fallbacks list `brooderTempC`/`creepZoneWarmed`. No runtime probe or artifact regeneration.
