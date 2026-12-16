# Findings and fixes - seedbed-plant-population-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| F-SP-01 | **High** | Zoned planting trusts a caller `seedSkuId` at the signed-programme gate and persists it as lot identity. | **source-verified**: `src/farmbench/tools/registry-work-order-planting.ts:2044-2048` reads the argument into `seedSkuGateMet`, `:2095-2096` persists it, and `src/farmbench/engine/crop-zones.ts:558-560` stores it on the zone. | Derive the SKU from the seed lot actually reserved/debited for the order (lot product id -> variety SKU) and ignore/echo the caller value. | Positive: a caller SKU that differs from the planted lot fails the gate. Negative: current code passes with any claimed SKU. |
| F-SP-02 (SP-01) | Medium | No catalog-default target population, so thin-stand and replant alerts are inert unless the agent supplies one. | **source-verified**: `registry-work-order-planting.ts:588` reads `stand.targetPlantsPerAcre`, which is only persisted from caller `targetPopulationPerAcre` (`:959`, `:1348`); `src/farmbench/engine/timing-curves.ts#REPLANT_TRIGGERS` publishes per-crop targets but has no planting-path caller. | Fall back to `REPLANT_TRIGGERS[cropId].targetPlantsPerAcre` when the caller omits a target, and persist it on the stand. | Positive: a default planting gets a target and a thin stand triggers a replant alert. Negative: current stand has no target and the alert is silent. |
| F-SP-03 (SP-02) | Medium | Mismatched plate/meter or unverified tender cleanout only produce warnings. | **source-verified**: `registry-work-order-planting.ts:363-376` pushes warning strings without changing the order. | Either reject with a specific code unless an explicit override is supplied, or fold the warning into the establishment factor so the risk is priced. | Positive: a mismatched plate lowers emergence or is refused. Negative: current code plants identically. |

## Resolved items re-checked (not re-reported)

- SP-03: `crustingStandFactor` is deprecated and `crustingEmergenceLossFraction` is the live owner with actual texture inputs (stage 5).
