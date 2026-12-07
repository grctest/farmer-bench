# Stage 2 — Cold-wet assessment

Does `assessColdWetNewborn` detect wet-cold conditions and set risk flags?

## What works

- `assessColdWetNewborn` (`src/farmbench/engine/livestock-ration.ts:1273-1328`) multiplies exposure from shelter (`barn 0 / shelter 0.25 / windbreak 0.55 / open 1`), bedding (`dry 0.4`), cold (`tMin >= 10 → 0`, `>=0 → 0.4`, `>=-10 → 0.7`, else 1) and rain (`<=0 → 0.3`, `<5 → 0.6`, else 1). At exposure < 0.1 it returns `SHELTER_OK`; otherwise `COLD_WET_RISK` with health penalty, newborn loss share (capped 0.3), output multiplier (floor 0.7) and a note.
- It is wired into the night husbandry pass: `herdDiscipline` calls it whenever a shelter is set or the herd is newborn, applies health penalty, gain/yield multiplier and newborn head loss (`src/farmbench/engine/livestock-husbandry.ts:566-593`).
- It is also used by the observation view and the alert builder (`observe-views.ts:2611-2629`; `observe-alerts.ts:1642-1655`), so agent readout and settlement share one function.

## What is missing or weak

- The rain leg floors at 0.3 when dry (`livestock-ration.ts:1304`), so a cold dry open field is treated as if it had some rain exposure; the legs are multiplicative and not normalised.
- `newbornLossShare` only applies when `input.newborn === true` (`:1317-1323`); the husbandry caller derives `newborn` from `calved || daysSinceBirth <= 7` (`livestock-husbandry.ts:197-199`), a narrower window than the 21-day brooder/creep windows.
- There is no cohort-level call: the function takes herd-level shelter/bedding, so a protected pen and an exposed pen in one herd average into one assessment.

## Evidence

- `src/farmbench/engine/livestock-ration.ts:1273`
- `src/farmbench/engine/livestock-husbandry.ts:197`, `:566`
- `src/farmbench/engine/observe-views.ts:2611`
- `src/farmbench/engine/observe-alerts.ts:1642`
