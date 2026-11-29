# Findings and fixes — cold-wet newborn

Severity: **H** = agent misled into losing young stock, **M** = protection gap or hidden risk. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. All six stale findings were re-checked; none reproduce differently.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | `get_herd_status` bedding-dry window contradicts engine | OPEN | 1,3,7 |
| H2 | High | Creep zones inert outside the natural farrowing tick | OPEN | 5,7 |
| M3 | Medium | Brooders are poultry-only | OPEN | 4 |
| M4 | Medium | Cold-wet loss can be applied to the whole herd | OPEN | 6 |
| M5 | Medium | Neonatal warnings are truncated | OPEN | 4,6 |
| M6 | Medium | Cold-wet risk has no exposure detail in reads | OPEN | 1,2,7 |

## H1 — Bedding-window contradiction (OPEN)

- **Evidence [source-verified]:** `foundation.ts:484,496` `<= 2`; `BEDDING_DRY_DAYS = 7` (`livestock-husbandry.ts:531,661`) and `observe-views.ts:1933`.
- **Fix:** import the constant and add a three-surface agreement test for a 5-day-old bed.

## H2 — Creep zones inert for tracked cohorts (OPEN)

- **Evidence [source-verified]:** `herdDiscipline` gates creep on `if (calvedSwine)` (`livestock-husbandry.ts:465`), derived from `calved && species === 'swine'` (`livestock-tick.ts:731`); the `daysSinceBirth <= 21` condition at `livestock-husbandry.ts:449` applies only to brooders.
- **Fix:** mirror the brooder gate with an OR on `daysSinceBirth <= 21` and `newbornHeadFor`.

## M3 — Brooders poultry-only (OPEN)

- **Evidence [source-verified]:** `livestock-husbandry.ts:447-455` requires broiler/layer even with `brooderTempC` set; `assessBrooder` is at `livestock-ration.ts:582`.
- **Fix:** extend to ruminant young stock with an explicit warmth source.

## M4 — Whole-herd cold-wet loss (OPEN)

- **Evidence [source-verified]:** `newbornHeadFor:132-138` falls back to `herd.head`; loss at `:543-548`.
- **Fix:** bound the cohort by `daysSinceBirth` or refuse with an enabling tool.

## M5 — Truncated warnings (OPEN)

- **Evidence [source-verified]:** `livestock-husbandry.ts:577` `notices.slice(0,3)`.
- **Fix:** prioritise mortality-causing notices or remove the slice.

## M6 — Boolean-only risk (OPEN)

- **Evidence [source-verified]:** `foundation.ts:485`, `observe-views.ts:1956` publish `coldWetRisk` boolean; `assessColdWetNewborn` (`livestock-ration.ts:1063+`) returns exposure/loss share/health penalty.
- **Fix:** publish the full assessment.

## Now resolved

**None.** The verified-correct set holds: all prompt-cited symbols exist (`assessColdWetNewborn`, `assessBrooder`, `assessCreepZone` in `livestock-ration.ts`; `herdDiscipline` in `livestock-husbandry.ts`; `bodyConditionScore` via `livestock-tick-helpers.ts`; `buildObservation` and schema fallbacks listing `brooderTempC`/`creepZoneWarmed`), and the tick wires assessments into `headLost`/health (`livestock-tick.ts:722-747`).

## Fix order

1. H1 + H2, 2. M3 + M4, 3. M5 + M6.
