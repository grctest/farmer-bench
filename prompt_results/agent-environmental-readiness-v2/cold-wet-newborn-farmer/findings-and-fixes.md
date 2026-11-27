# Findings and fixes — cold-wet newborn

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — `get_herd_status` bedding-dry window contradicts the engine

**Evidence:** `src/farmbench/tools/registry/foundation.ts:444-447,455-460` uses `<= 2` days; the engine (`livestock-husbandry.ts:531,661`) and observation (`observe-views.ts:2154-2157`) use `BEDDING_DRY_DAYS = 7`. The agent can be told bedding is dry while `herdDiscipline` already applies `COLD_WET_RISK` losses.
**Fix:** import `BEDDING_DRY_DAYS` from `livestock-husbandry.ts` in `foundation.ts` and replace both literals; add a test asserting all three surfaces agree for a 5-day-old bed.

## H2 — Creep zones are inert outside the natural farrowing tick

**Evidence:** `herdDiscipline` gates `assessCreepZone` on `calvedSwine` (`livestock-husbandry.ts:465-473`), which the tick derives as `calved && species === 'swine'` (`livestock-tick.ts:731`). An already-farrowed or purchased-bred herd with `daysSinceBirth <= 7` and `creepZoneWarmed === false` never gets the 25% piglet loss.
**Fix:** mirror the brooder gate: evaluate creep when `herd.speciesId === 'swine' && calvedSwine === true` **or** `herd.daysSinceBirth !== undefined && herd.daysSinceBirth <= 21` (with `newbornHeadFor` for the cohort).

## M3 — Brooders are poultry-only

**Evidence:** `livestock-husbandry.ts:447-451` restricts `assessBrooder` to `broiler`/`layer`; calves and lambs with an explicit `brooderTempC` are never assessed.
**Fix:** extend the species gate to ruminant young stock when `brooderTempC !== undefined`, or rename the seam to `warmthSource` and document its species scope in the `manage_livestock` description.

## M4 — Cold-wet loss can be applied to the whole herd

**Evidence:** `newbornHeadFor` (`livestock-husbandry.ts:132-138`) falls back to `herd.head` when `herd.newbornHead` is absent; cold-wet loss then uses `ceil(cohort * 0.3)` (`:543-548`).
**Fix:** when `newborn` is true but `newbornHead` is absent, derive a bounded cohort from `daysSinceBirth` or refuse the loss with a "record newborn head" enabling tool rather than charging adults.

## M5 — Neonatal warnings are truncated

**Evidence:** `herdDiscipline` returns `notices.slice(0, 3)` (`livestock-husbandry.ts:577`); cold-wet/brooder/creep notes are appended after ration and parasite notes (`:244-248,462,471,550`), so they can be dropped on the day the loss lands.
**Fix:** prioritise mortality-causing notices (cold-wet, brooder, creep) in the slice, or remove the slice and rely on the existing notice cap in `buildObservation`.

## M6 — Cold-wet risk has no exposure detail in reads

**Evidence:** `get_herd_status` (`foundation.ts:448-464`) and `get_observation` (`observe-views.ts:2178-2180`) publish only a boolean `coldWetRisk`, while `assessColdWetNewborn` returns `exposure`, `newbornLossShare` and `healthPenalty` (`livestock-ration.ts:1108-1117`).
**Fix:** publish the full assessment fields in both read surfaces so the agent can compare protection options quantitatively.

## Non-findings (verified correct)

- All prompt-cited symbols exist at the stated files: `assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` (`livestock-ration.ts`), `herdDiscipline` (`livestock-husbandry.ts`), `bodyConditionScore` (`livestock-depth.ts`, reached via `livestock-tick-helpers.ts:289`), `buildObservation` and input-schema fallbacks (which list `brooderTempC`/`creepZoneWarmed`).
- The nightly tick genuinely wires assessments into `headLost` and health (`livestock-tick.ts:722-747`).
- No runtime probe was claimed or performed.
