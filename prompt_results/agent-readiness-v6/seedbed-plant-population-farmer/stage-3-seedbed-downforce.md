# Stage 3 -- Seedbed and downforce

`plant_field` seedbed arguments: `planterDepthIn`/`planterDepth`, `downForcePsi`/`down_force_psi`/
`downForce`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`,
`tyrePressureKpa`.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | schema fallbacks `input-schema-fallbacks.ts:1377`-`:1385` |
| Reachable | pass | aliases normalised through `normalizeToolArgKeys` |
| Executed | pass | `plantingSeedbedFactor` (`crop-interventions.ts:52`) |
| Effective | pass | consumes depth, population, downforce and **real** saturation |
| Observable/recoverable | pass | `PLATE_MISMATCH`/`METER_MISMATCH`/`TENDER_CLEANOUT_REQUIRED` with `enablingTool` |
| Settled/durable | pass | factor folded into yield at completion (`crop-completion.ts:1045`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `plant_field`.
- Handler: `createPlantingWorkOrder`.
- Engine: `plantingSeedbedFactor` (`crop-interventions.ts:52`),
  `downForceEstablishmentFactor` (`:133`), `planterDepthFactor`/`populationYieldFactor`
  (`timing-curves.ts`).
- Saturation input: `saturation: field.soil.saturation` is passed at
  `crop-completion.ts:1019` -- the actual field value, not the neutral default.
- Plate/meter/cleanout: hard errors at `registry-work-order-planting.ts:1162` (`PLATE_MISMATCH`),
  `:1179` (`METER_MISMATCH`), `:1197` (`TENDER_CLEANOUT_REQUIRED`).
- Persisted state: `effectData` planter fields survive to completion.
- Source symbol: `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`,
  `#downForceEstablishmentFactor`.
- Evidence class: **source-verified**.

## Notes

There is no separate public seedbed-preparation tool; seedbed preparation is a same-year
`applyFieldOperationCompletion` state (`seedbedPrepared`/`seedbedQuality`) consumed as a
bounded bonus (`crop-interventions.ts:111`-`:118`). Plate/meter/cleanout mismatches are no
longer warning-only: the prior note SP-02 is stale (see findings-and-fixes SP-04).
