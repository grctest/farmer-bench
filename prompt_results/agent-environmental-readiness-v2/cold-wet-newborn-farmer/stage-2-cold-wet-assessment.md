# Stage 2 — Cold-wet assessment

**Verdict: Assessment is real; detail is hidden.**

## Design intent

`assessColdWetNewborn` should flag wet-cold conditions with actionable risk detail, per `lat.md/nutrient-herd-detail.md#Body condition and hazards`.

## What works

- [source-verified] `assessColdWetNewborn` (`livestock-ration.ts:1063+`) combines tMin, precip, shelter and bedding dryness into a code, exposure, loss share and health penalty; `herdDiscipline` (`livestock-husbandry.ts:447-473`) applies it in the nightly pass.

## What is broken or missing for the agent

- [source-verified] The read surfaces expose only `coldWetRisk: boolean` (`foundation.ts:485`, `observe-views.ts:1956`), so the agent cannot compare protection options quantitatively (M6).

## How to fix

- Publish `exposure`, `newbornLossShare` and `healthPenalty` on `FieldObservation`/herd status with an enabling tool for bedding/brooder actions.

## Renewal (current source)

Stage is functionally live: `assessColdWetNewborn` (`livestock-ration.ts:1063+`) returns exposure, loss share and health penalty and `herdDiscipline` applies them (`livestock-husbandry.ts:447-473`). Reads still publish only a boolean (F4).
