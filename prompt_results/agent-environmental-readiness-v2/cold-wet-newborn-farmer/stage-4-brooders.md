# Stage 4 — Brooders

**Verdict: Real losses, but only for poultry.**

## Design intent

`lat.md/livestock.md#Herds` expects brooders to protect young stock across species.

## What works

- [source-verified] `assessBrooder` (`livestock-ration.ts:582`) returns cold/hot codes, mortality rate and health penalty; `herdDiscipline` applies them (`livestock-husbandry.ts:447-460`) and the tick wires head loss (`livestock-tick.ts:722-747`).

## What is broken or missing for the agent

- [source-verified] The gate requires `speciesId === 'broiler' || 'layer'` even when `brooderTempC` is explicitly set (`livestock-husbandry.ts:447-455`); calves and lambs are never assessed (M3).
- [source-verified] Neonatal notices from the assessment can be dropped by `notices.slice(0, 3)` (`:577`) (M5).

## How to fix

- Extend the species gate to ruminant young stock when `brooderTempC` is set (or rename the seam to `warmthSource` and document scope); prioritise mortality-causing notices.
