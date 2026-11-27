# Stage 6 — Hazards

**Question:** do condition drift and heat-hazard triggers warn before losses land?

## Source-verified mechanics

- `src/farmbench/engine/livestock-reserves.ts#conditionDrift:136-188` subtracts `thermal * 0.15` from daily condition when thermal stress is present; `dailyMortality` (`:194-269`) adds `(thermal - 0.5) * 0.01` once thermal exceeds 0.5. Both are called from the herd sufficiency/growth path in `livestock-tick.ts`.
- `heatFertilityFactor` losses precede mortality: intake starts at 32 °C, fertility at 27 °C, mortality band at 35 °C (`thermalBandsForDay`, `livestock-ration.ts:917-922`).
- At Night, `thermalReserveForHerd` publishes `THERMAL_SHELTERED` and `COLD_STRESS_DANGER` notices (`livestock-tick.ts:255-280`), and `herdDiscipline` publishes heat-intake notices (`:244-248`).
- Observation surfaces `heatDanger`, `thi`, `thermalThreshold`, `heatDome.armed` and `hotDayStreak` before the hottest day arrives when seeded (`observe-views.ts:2102-2125,1496-1501`).

## Gaps / broken

- `herdDiscipline.notices` is truncated to the first three entries (`livestock-husbandry.ts:577`), so a heat-intake notice placed after ration/parasite notices can be silently dropped on the exact day heat bites.
- No dedicated `HEAT_STRESS_DANGER` notice is emitted by `thermalReserveForHerd`; only shelter/cold notices are, so the agent's warning for unmitigated heat depends on the truncated discipline notice.

**Verdict:** partial — condition/mortality settlement is real, but pre-loss warning can be truncated or absent. **Runtime-probed: none.**
