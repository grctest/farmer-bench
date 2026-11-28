# Findings and fixes — cold-wet newborn

Severity: **H** = agent can be misled into losing young stock, **M** = protection gap or hidden risk detail. All 6 findings are `[source-verified]`; no runtime probe was performed. **No previously reported finding was resolved** — all six still reproduce.

## H1 — `get_herd_status` bedding-dry window contradicts the engine

**Evidence** `[source-verified]`: `tools/registry/foundation.ts:484,496` treats bedding as dry when `state.clock.day - lastBeddingDay <= 2`; the engine (`livestock-husbandry.ts:531,661` `BEDDING_DRY_DAYS = 7`) and observation (`observe-views.ts:2154-2157`) use 7. The agent can be told bedding is dry while `herdDiscipline` already applies cold-wet losses.

**Fix:** import `BEDDING_DRY_DAYS` in `foundation.ts` and replace both literals; add a three-surface agreement test for a 5-day-old bed.

## H2 — Creep zones are inert outside the natural farrowing tick

**Evidence** `[source-verified]`: `herdDiscipline` gates `assessCreepZone` on `if (calvedSwine)` (`livestock-husbandry.ts:465`), which the tick derives as `calved && species === 'swine'` (`livestock-tick.ts:731`). The new `herd.daysSinceBirth !== undefined && <= 21` condition at `livestock-husbandry.ts:449` applies only to the *brooder* gate, not creep. An already-farrowed or purchased-bred herd with `daysSinceBirth <= 21` and `creepZoneWarmed === false` never gets the 25% piglet loss.

**Fix:** mirror the brooder gate: evaluate creep when `calvedSwine === true` OR (`speciesId === 'swine'` AND `daysSinceBirth <= 21`), using `newbornHeadFor` for the cohort.

## M3 — Brooders are poultry-only

**Evidence** `[source-verified]`: `livestock-husbandry.ts:447-455` requires `speciesId === 'broiler' || 'layer'` even when `brooderTempC` is explicitly set; calves and lambs are never assessed by `assessBrooder` (`livestock-ration.ts:582`).

**Fix:** extend the species gate to ruminant young stock when `brooderTempC !== undefined`, or rename the seam to `warmthSource` and document species scope in `manage_livestock`.

## M4 — Cold-wet loss can be applied to the whole herd

**Evidence** `[source-verified]`: `newbornHeadFor` (`livestock-husbandry.ts:132-138`) falls back to `herd.head` when `newbornHead` is absent; cold-wet loss then charges `min(cohort, ceil(cohort * newbornLossShare))` at `:543-548`.

**Fix:** when `newborn === true` but `newbornHead` is absent, derive a bounded cohort from `daysSinceBirth` or refuse the loss with a "record newborn head" enabling tool.

## M5 — Neonatal warnings are truncated

**Evidence** `[source-verified]`: `herdDiscipline` returns `notices.slice(0, 3)` (`livestock-husbandry.ts:577`); cold-wet/brooder/creep notes appended later can be dropped on the day the loss lands.

**Fix:** prioritise mortality-causing notices in the slice, or remove the slice and rely on the `buildObservation` notice cap.

## M6 — Cold-wet risk has no exposure detail in reads

**Evidence** `[source-verified]`: `get_herd_status` (`foundation.ts:485`) and `get_observation` (`observe-views.ts:2225`) publish only a boolean `coldWetRisk`, while `assessColdWetNewborn` returns `exposure`, `newbornLossShare` and `healthPenalty` (`livestock-ration.ts:1063+`).

**Fix:** publish the full assessment fields in both read surfaces so the agent can compare protection options quantitatively.

## Previously reported, now resolved

**None.** All six prior findings still reproduce. The prior "verified correct" set holds: all prompt-cited symbols exist (`assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` in `livestock-ration.ts`; `herdDiscipline` in `livestock-husbandry.ts`; `bodyConditionScore` reached via `livestock-tick-helpers.ts`; `buildObservation` and input-schema fallbacks listing `brooderTempC`/`creepZoneWarmed`), and the nightly tick wires assessments into `headLost` and health (`livestock-tick.ts:722-747`).

## Verified correct (not findings)

- `livestock-ration.ts:582,620,1063` implements the three assessments; `livestock-husbandry.ts:447-473` applies them in the nightly husbandry pass.
- No live model provider was invoked; no runtime probe was claimed.
