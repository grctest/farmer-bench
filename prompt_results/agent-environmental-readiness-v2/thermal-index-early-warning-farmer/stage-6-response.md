# Stage 6 — Response

Do warning-driven actions mutate herd state before damage occurs?

## What works

- **Shelter/proofing and thermal mitigation are real and state-mutating.** `manage_livestock action: 'shelter'` sets `shelterKind` (`open`/`windbreak`/`shelter`/`barn`), and `mitigateThermalLoad` uses `shelterThermalRelief(shelterKind)` to cut the thermal mortality and health penalty (`src/farmbench/engine/livestock-tick.ts`). The cold wind penalty explicitly multiplies by the shelter cold factor, so responding to `coldDanger` with a barn genuinely reduces the loss.
- **Water and cooling are actionable.** `manage_livestock action: 'water'` fills/heats/thaws water, and heat mitigation uses cooler `working`/capacity and water state (`lat.md/livestock.md`).
- **Brooder/creep microclimate is available** via `manage_livestock action: 'microclimate'`.

## What is broken or missing for an AI agent

- **No pre-emptive thermal action.** Because the flag is same-day and there is no forecast crossing (stage 5), a response can only be same-day; there is no "prepare for tomorrow's cold snap" path.
- **The heat response is weaker than the cold response in the live tick.** Cold danger adds a penalty that shelter directly mitigates; heat danger is largely advisory at the THI level, with heat losses driven by the separate `tMaxC` band path.
- **No explicit "move herd to shelter for the night" action** keyed to `coldDanger`; the agent must know to call `shelter` itself.

## Key references

- `lat.md/livestock-systems.md`, `lat.md/livestock.md`
- `src/farmbench/engine/livestock-tick.ts` (`mitigateThermalLoad`, wind-chill block)
- `src/farmbench/tools/livestock/registry-livestock.ts` (`shelter`, `microclimate`, `water`)
