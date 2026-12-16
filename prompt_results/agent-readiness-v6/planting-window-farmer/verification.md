# Verification - planting window

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Performed (source-only)

- Read the prompt in full and the shared context docs.
- Resolved named symbols with grep: `calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`, `crustingEmergenceLossFraction`, `replantTriggered`, `floweringHeatYieldFactor`, `finalPlantingCoverage` (`timing-curves.ts`); `stageForStandGdd`, `VERNALIZATION_REQUIRED_CHILLING_HOURS`, `solarGddModifier` (`phenology.ts`); `fsaElectionDayFor`, `filedAcreageFor` (`programs.ts`); `coverageVoidForFilings`, `settleDuePreventedPlanting` (`insurance-engine.ts`).
- Read `get_replant_advice` (observability.ts 2730-2790) and confirmed the caller `crop` override.
- Confirmed `FINAL_PLANTING_VOID_FACTOR = 0.7` is consumed in `crop-completion.ts:841`.

## Not performed

- No dispatcher probe, fixed-seed run, live provider or full check chain (no operator authorization).
- No runtime success claimed.

## Reproduce

```sh
grep -rn "get_replant_advice" src/farmbench/tools/registry/observability.ts
grep -rn "FINAL_PLANTING_VOID_FACTOR" src/farmbench/engine
```
