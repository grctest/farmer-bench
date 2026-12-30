# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Source anchors were checked statically, and fixed-seed runtime probes were executed against the engine and dispatcher (seed `1`; no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-ration.ts#shelterThermalRelief` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-ration.ts#mitigateThermalLoad` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-ration.ts#heatFertilityFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/livestock-ration.ts#conceptionProbability` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | yes | yes | yes | 4 |
| `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 19 |

## Source files cited

- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock-breeding.ts`
- `src/farmbench/engine/advanced-reproduction.ts`
- `src/farmbench/engine/livestock-genetics.ts`
- `src/farmbench/engine/livestock-tick-helpers.ts`
- `src/farmbench/engine/livestock-depth.ts`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/safety-system.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/calibrated-livestock.ts`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/advanced-reproduction.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- `src/farmbench/runner/scenario-library.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/scoring.md` | yes |
| `README.md` | yes |

## Runtime probes (seed 1, 2026-12-28)

All probes used ephemeral Bun scripts against the current tree; no repository files other than this report folder were written. The dispatcher probes used `createRun({seed:'1'})` → `createSession` → `invokeTool`.

| Probe | Method | Key result |
|---|---|---|
| Weather year | `weatherForRunDay` for days 1–365, seed 1 | 27 days with `tMaxC ≥ 32`; hottest `41.0 °C` on day 143 |
| Dispatcher observation | `get_observation` at days 94, 95, 142, 143, 150, 158, 161 | `heatDanger`/`thermalThreshold` exposed; day-142/150 alerts fired; day-95 and day-158 pre-warnings missed (forecast below 32 while next day 38.4/38.5); message reported a <32 forecast on day 142 |
| Shelter/microclimate action | `manage_livestock {action:'shelter', herdId:'H-001', shelterKind:'barn'}` and `{action:'microclimate', airflowHours:16}` | both `OK`; fees 60,000 and 4,000c; persisted `shelterKind: 'barn'` and `ventilationAirflowHours: 16` |
| Layer double-penalty | one night tick at day 143 (tMax 41 °C) for managed vs unmanaged layer | managed `35.7` units, unmanaged `24.99`, ratio `0.70`; `heatIntakeFactor(41) = 0.70` |
| Fertility | `heatFertilityFactor`, `conceptionProbability`, `gestationLossProbability` | 35 °C/85% RH: `hf 0.50`, conception `0.340` (with RH) vs `0.430` (tMax only), gestation loss `0.16` |
| Mitigation table | `heatFactorForHerd` at 38 °C/60% RH | open 0.685; windbreak/shelter/barn all 0.795 (layer), 0.843 (dairy); barn + 16 h airflow 0.873 (layer) / 0.903 (dairy) |
| 365-day dairy season | live livestock system, 4 phases/day, complete TMR, capable cooler (`capacityCPerTick: 10`), feed/water topped up daily and milkings recorded daily; arms open vs shelter+airflow vs barn+airflow | unmitigated: 0 head, health 0, 326,136 units; shelter+airflow: 18 head, health 100, 384,747 units; barn+airflow: 18 head, health 100, 387,056 units |
| Existing conformance test | `bun test tests/unit/engine/livestock-mitigation.test.ts` | 13 pass, 0 fail |

## Summary

- Anchors checked: 13
- Missing anchors: 0
- Zero-caller anchors in prompt set: 0 (two helper exports elsewhere, `thermalLoadMultiplier` and `certifiedMitigationFactor`, have no/duplicated callers — see F9)
- Unexported anchors: 0
- lat.md references unresolved: 0
- Static findings: F1–F11 (see [findings-and-fixes.md](findings-and-fixes.md))
- Runtime-probed findings: F1, F2 (lane inspection), F3, F4, F5, F6 (readout absence), F8, F10

## Post-implementation verification (2026-12-30)

Targeted checks only (no full-suite, no golden regeneration), per operator directive.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/livestock-heat-load-readiness.test.ts` | 7 pass, 0 fail — covers F1, F3, F4, F5, F6, F7, F8, F10, F11 |
| `bun test tests/unit/engine/livestock-mitigation.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-feedlot-cattle.test.ts -t heat` | 4 pass, 0 fail (includes FL-09 heat window) |
| `bun test tests/unit/entity-readiness/animals-broiler.test.ts -t heat` | 4 pass, 0 fail (includes BR-06 heat window) |
| `bun /tmp/probe-lens-default.ts` (`runLensCounterfactual('livestock-heat-load-farmer', '3')`) | `pass: true`, `deltaCents: 168` (shelter+ventilation+heat-dome vs open) |
| `bunx biome check` on all 10 touched engine/tool/runner files | remaining diagnostics are pre-existing warnings (`noShadow`, `noUnusedVariables`, `useTemplate`); no new errors |

Intentional golden drift: `docs/reference/scripted-year-baseline.json` still holds the pre-F2 `livestock-heat-load-farmer` (and `thermal-index-early-warning-farmer`) lens delta/hashes; the reference harness test will report that drift until the golden is intentionally regenerated.

