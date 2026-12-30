# 04 — Shelter mitigation

**Stage question:** do `shelterThermalRelief`, `mitigateThermalLoad` and the shade/cooling actions actually mutate herd state and cut the heat load?

## What works

- **The action exists and is reachable.** `manage_livestock action=shelter` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1000`) accepts `open | windbreak | shelter | barn`, validates the enum, prices the upgrade (`open 0`, `windbreak 8,000`, `shelter 22,000`, `barn 60,000` cents), posts a `repairs` debit / `cash` credit when the kind changes, and persists `shelterKind` on the herd. `manage_livestock action=microclimate` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1211`) accepts `airflowHours` 0–24, charges `4,000` cents when it changes, and persists `ventilationAirflowHours`.
- **Dispatcher probe confirms real mutation and settlement.** `runtime-probed` (seed 1, day 1, herd `H-001`): `shelter` returned `OK`, `{herdId:'H-001', shelterKind:'barn', feeCents:60000, directCharge:true}`; `microclimate` returned `OK`, `{airflowHours:16, feeCents:4000, directCharge:true}`. The herd state then carried `shelterKind: 'barn'` and `ventilationAirflowHours: 16`, and the cash balance dropped by the posted fees.
- **Thermal-load relief is live.** `shelterThermalRelief` (`livestock-ration.ts:1185`) returns `heatFactor`/`coldFactor` of `barn 0.5/0.1`, `shelter 0.6/0.35`, `windbreak 0.8/0.6`, open `1/1`. `mitigateThermalLoad` (`livestock-ration.ts:1077`) scales the heat/cold health penalty leg separately and cuts thermal mortality by `min(heatFactor, coldFactor)`; `thermalReserveForHerd` calls it each tick (`livestock-tick.ts:250-256`) and emits a `THERMAL_SHELTERED` notice on Night (`livestock-tick.ts:300-310`).
- **Intake relief is live.** `heatFactorForHerd` (`livestock-ration.ts:1023`) sees `shelterKind` and applies a species-specific recovery share (`SPECIES_HEAT_RECOVERY_SHARE`: layer 0.35, dairy 0.5, sheep 0.5, beef/feedlot 0.4, swine 0.3). At 38 °C/60% RH, `runtime-probed`: layer `0.795` with shelter vs `0.685` open; dairy `0.843` vs `0.685`; with 16 h airflow a barn reaches `0.873`/`0.903`.
- **The benefit is economically visible.** In a 365-day seed-1 dairy probe (complete TMR, working cooler, feed/water topped up daily), the unmitigated arm lost all 20 head; the `barn + 16 h airflow` arm kept 18 and produced 387,056 output units vs 326,136 (+18.7%), and the `shelter + 16 h` arm produced 384,747 (+18.0%). Both sheltered arms ended at 100 health and condition 5. This is a real reward, not a cosmetic notice.

## Broken or missing for an AI agent

1. **Intake relief is not graded by shelter type.** `heatFactorForHerd` only checks `relief.applied` and then applies `heatRecoveryShareFor(speciesId)`; it never uses `relief.heatFactor`. A `$8,000` windbreak gives the exact same intake recovery as a `$60,000` barn (`runtime-probed`: layer `0.795` for windbreak, shelter and barn alike). Only the health/mortality leg of `mitigateThermalLoad` distinguishes them. This undercuts the shelter ladder.
2. **No real cooling tech tree.** The only mechanical "cooling" action is a static `ventilationAirflowHours` integer; there is no evaporative/misting/shade-cloth tool, no fan capacity or operating cost, and airflow is permanent after a one-time `$4,000` charge. There is no daily cost, no seasonal reset, and no way to lose the fan.
3. **No cooling-capacity readout in `get_herd_status`.** `ventilationAirflowHours` appears only in `get_observation` (`observe-views.ts:6409`); the single-herd `thermal` block reports `shelterKind` but not airflow. An agent using `get_herd_status` cannot see its own cooling setting.
4. **Observation hides `open`.** `observe.ts:6251` omits `shelterKind` when unset, while `get_herd_status` defaults to `'open'`; the agent cannot tell "no shelter key" from "open ground".
5. **Shelter is a permanent, per-herd switch.** There is no maintenance, capacity, or housing linkage; `shelterKind` can be set once and remains forever for all seasons. That is workable for a benchmark but leaves no operational tradeoff after the first purchase.
6. **Dead/duplicated mitigation helpers.** `thermalLoadMultiplier` (`livestock-ration.ts:867`) and `certifiedMitigationFactor` (`:876`) exist, but the tick reimplements the multiplier inline (`livestock-tick.ts:929`) and the certified helper has no caller. A future change can drift between the helper and the live path.

## How to fix

- **Grade intake relief by the shelter factor.** In `heatFactorForHerd`, replace the boolean `relief.applied` share with a graded share derived from `shelterThermalRelief` (for example, scale the species share by `(1 - relief.heatFactor) / 0.5`, so barn gets 100% of the share, field shelter ~80%, windbreak ~40%). Pin the hierarchy with a test.
- **Expose ventilation in the herd thermal block** (`foundation.ts:621`) and default `shelterKind` to `'open'` in `observe.ts`.
- **If cooling should be a daily decision**, price `ventilationAirflowHours` per season/day (or make it an action that needs re-posting), and add a fan/cooler capacity or shade structure so the "cooling" branch has more than one static integer.
- **Use the helper.** Call `thermalLoadMultiplier(thermalFactor)` in `livestock-tick.ts` instead of duplicating `Math.max(0.75, Math.min(1.25, 1 / thermalFactor))`, and delete or wire `certifiedMitigationFactor`.

## Evidence

- `source-verified`: `src/farmbench/tools/livestock/registry-livestock-followups.ts:1000-1070`; `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1211-1335`; `src/farmbench/engine/livestock-ration.ts:1023-1225`; `src/farmbench/engine/livestock-tick.ts:218-310`; `src/farmbench/engine/observe-views.ts:6409`; `src/farmbench/engine/observe.ts:6251`.
- `runtime-probed`: dispatcher `shelter`/`microclimate` calls; mitigation table (`probe-mitigation`); 365-day seed-1 dairy comparison (`probe-livestock-full`).
- `runtime-observed`: `THERMAL_SHELTERED` notices in the sheltered arms; end-of-year `head`/`health`/`condition` values.
- Design recall: `lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/environmental-systems.md`, `lat.md/weather.md`.

