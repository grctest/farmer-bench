# Stage 1 — Orientation

**Verdict: Mostly ready.** The agent sees newborn counts, bedding freshness, shelter kind and cold-wet risk in the observation plus a dedicated alert; the gaps are an incomplete tool description and a risk flag that disagrees with settlement.

## What works

- `src/farmbench/engine/observe.ts#HerdObservation` (`observe.ts:194-262`) exposes `shelterKind`, `daysSinceBirth`, `newbornHead`, `beddingDry`, `coldWetRisk`, plus thermal indices; they are populated in `observe-views.ts:1389-1413` using `assessColdWetNewborn` and `colostrum.newborns`.
- `src/farmbench/engine/observe-alerts.ts:931-958` emits `newborn:cold_wet:{herdId}` with `severity: 'high'`, a note from the assessment and `enablingTool: 'manage_livestock'`.
- `get_weather_forecast`, `get_climate` and `get_herd_status` provide the rain/cold input and care-ledger context (`foundation.ts`), consistent with `lat.md/tools#Observations`.
- A seed-1 opening probe confirmed `coldWetRisk`, `newbornHead` (when present) and weather keys are actually emitted.

## What is broken / missing for an agent

- The alert's `enablingTool` is the generic `manage_livestock` and does not name the `microclimate`/`shelter` action or the `bedding` husbandry task, so the agent still has to guess the lever.
- `beddingDry` is computed with `clock.day - lastBeddingDay <= 2` in observation (`observe-views.ts:1391-1393` and `observe-alerts.ts:933-935`) but with `<= 7` ordinal days in `herdDiscipline` (`livestock-husbandry.ts:353-364`). The flag an agent sees can say “dry” while settlement treats bedding as damp.
- `manage_livestock`'s description omits `microclimate`, `shelter` and `parturition`, even though all three are dispatched and their argument keys exist in the schema fallbacks.

## How to fix

- Use one `BEDDING_DRY_DAYS` constant in both paths; put `action='microclimate'/'shelter'` and `husbandry_task task=bedding` in the alert message; advertise the actions in the tool description.

## Citations

`lat.md/tools#Observations`; `lat.md/livestock#Herds`; `src/farmbench/engine/observe.ts:194-262`; `src/farmbench/engine/observe-views.ts:1389-1413`; `src/farmbench/engine/observe-alerts.ts:931-958`; `src/farmbench/engine/livestock-husbandry.ts:353-364`; `src/farmbench/tools/livestock/livestock.ts`.
