# Stage 4 — Shelter mitigation

**Question:** do `shelterThermalRelief` / `mitigateThermalLoad` and shade/cooling actions actually mutate herd state?

## Source-verified mechanics

- `shelterThermalRelief(kind)` (`src/farmbench/engine/livestock-ration.ts:963-1004`) returns heat/cold multipliers: barn 0.5/0.1, shelter 0.6/0.35, windbreak 0.8/0.6, open/unrecognised 1/1 (`applied: false`).
- `mitigateThermalLoad(input)` (`livestock-ration.ts:861-889`) splits the tick's health penalty into heat leg (`tMax >= 32`) and cold leg, applies each multiplier, scales mortality by `min(heatFactor, coldFactor)`, and returns `relieved: true` with a note when applied.
- `thermalReserveForHerd` calls it (`livestock-tick.ts:222-229`) and emits a `THERMAL_SHELTERED` notice at Night (`:255-267`).
- `herdDiscipline` gives dairy cows an additional intake recovery from shelter (`1 - (1-intake)*heatFactor`, `livestock-husbandry.ts:225-237`) and shorn sheep a separate shear recovery (`:223-234`).
- Tool mutations: `manage_livestock action=shelter` writes `herd.shelterKind` and charges a fee (`registry-livestock-followups.ts:904-960`); `action=microclimate` writes `ventilationAirflowHours` (`registry-livestock-husbandry.ts:1312-1347`). Both are persisted seams read by the tick.

## Gaps / broken

- Only dairy gets shelter-based intake recovery (`livestock-husbandry.ts:225-237`); a beef herd in a barn has its thermal health/mortality cut but keeps the full appetite penalty. That is a real asymmetry an agent cannot fix with a tool.
- `mitigateThermalLoad` is a no-op when `thermalHealthPenalty <= 0` (`livestock-ration.ts:868`), so shade on a 31 °C day does nothing even though it may be operationally useful.
- There is no standalone "cooling" asset; the only levers are shelter kind and airflow hours.

**Verdict:** works with real state mutation and priced relief; species asymmetry is a gap. **Runtime-probed: none.**
