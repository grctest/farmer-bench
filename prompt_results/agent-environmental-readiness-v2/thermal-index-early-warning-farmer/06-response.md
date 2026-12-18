# Stage 6 - Response

## What works (source-verified)

- Thermal mitigation is a real state mutation, not a notice: `manage_livestock
  action=shelter` sets `shelterKind` and posts a priced ledger entry on change
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts:996-1066`),
  and `action=microclimate` persists brooder temperature, creep warming,
  predator proofing and ventilation airflow hours
  (`registry-livestock-husbandry.ts:1182-1285`).
- Standing shelter measurably cuts the tick's heat and cold load
  (`mitigateThermalLoad`, `src/farmbench/engine/livestock-ration.ts:1076-1105`),
  and ventilation/density/water/Sheep-shear relief feed `heatFactorForHerd`
  (`livestock-ration.ts:1022-1059`).
- Water heating, ration adjustment and breeding timing are also tool-driven
  (heated troughs reach the tick at `livestock-tick.ts:844`, and the breed tool
  prices heat at service). Effects settle in the Night tick, so an action taken
  in Morning/Afternoon/Evening lands before that night's penalty.

## Gaps for an agent

- **No warning-keyed one-call response.** No action reads the current flag to
  choose or bound mitigation; the agent must compose shelter, ventilation,
  water and ration calls itself (Medium, M3).
- **Shelter fees are local literals** (`open 0 / windbreak 8000 / shelter
  22000 / barn 60000`, `registry-livestock-followups.ts:1021-1026`) rather than
  shared published constants, so a guide or alert cannot quote the same prices.
- **Response is only as good as the warning.** Humid heat below 32 C produces
  no heat flag or health penalty, so there is nothing to respond to even though
  fertility is already falling (High, H1).

## Verdict

**Reachable**: the mitigations exist and settle, but they are not keyed to the
warning.

## Fix

Add a `thermal_response` action (or extend `microclimate`) that reads the
current flag and applies the species-appropriate bounded mitigation with its
cost, and move the shelter fee table into a shared constant module.
