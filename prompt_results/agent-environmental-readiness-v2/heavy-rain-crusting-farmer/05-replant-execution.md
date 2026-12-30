# Replant execution

## Scope

Replant work orders, second seed and labor cost, and a fresh stand with new window effects.

## What works

- **The replant path exists on a whole-field stand.** `createPlantWorkOrder` treats `stage === 'failed' || replantRecommended === true` as a replantable stand, refuses a plain `plant_field` with `REPLANT_REQUIRED` and returns `replantEconomics`, and accepts `plant_field({replant:true})` to overwrite the stand. `applyPlantCompletion` mirrors the `failedStand` gate. *runtime-probed, source-verified.*
- **Seed and cash are real.** In the legacy probe, replanting consumed the second seed lot (seed inventory went from 1,360,000 to 20,000) and settled the planter work order. The probe also observed the operational dependencies: `refuel` (200 L, 24,000 cents) was required once the tractor tank emptied; `trafficOverride` allowed work on a saturated day. *runtime-probed.*
- **Blocking gates are real and reported.** The same replant attempt at day 58 failed `COLD_SEEDBED_ZERO_YIELD` (9.13 °C) and day 59 failed `SMOKE_RESTRICTED`; the compiler returned an `enablingTool` on both. Day 60 succeeded (`WO-002`). *runtime-probed.*
- **A fresh stand is created with new window effects.** After the refuel and completion, the stand became `plantingDay: 60`, `emergedPlantsPerAcre: 28160`, `crustLossPct: undefined`, `replantRecommended: false`, `yieldPotentialPerAcre: 103.71` (down from 127.15 on the day-54 stand), and the post-replant advice returned `replantRecommended: false`. This is a real second-pass reset with a later planting date and a lower yield ceiling. *runtime-probed.*
- **Emergency replant playbook exists.** `emergency-response.ts` defines `replant_squeeze` with `order_seed` (`REPLANT_SEED_UNITS = 100`) and `replant_field` (`REPLANT_YIELD_FACTOR = 0.85`) actions; this is a separate incident path, not the routine agronomy replant path. *source-verified.*

## What is broken or missing for an AI agent

1. **The zoned replant path is narrower than the whole-field path.** `validateZonePlant` only allows planting when `zone.standStatus` is `failed`, `fallow` or `terminated`; `replantZone` enforces the same. A crust-thinned but still-active zone (`emergence`) cannot be replanted. `planPlantFanout` has no `replant` parameter. So even if zone crusting existed, the population-based replant trigger would not be reachable. *source-verified, runtime-probed.*
2. **`REPLANT_REQUIRED` returns an economics quote whose cost units are wrong.** `createPlantWorkOrder` computes `provisionalCropSeedCostCents({ acres: field.acres, ... })` (which multiplies by 40 ac) and passes the total as `replantCostCentsPerAcre` to `replantEconomics`. On the 40-acre probe this reported `replantCostCentsPerAcre: 404800` (a $4,048/ac cost) for a ~$1,000 field seed purchase, producing `netBenefitCentsPerAcre: -359468` and `recommendation: "hold"` even though the marginal seed cost is far smaller. *runtime-probed, source-verified.*
3. **`REPLANT_REQUIRED` has no `enablingTool` or `replantRequired` hint** (only `replant` economics). An agent must infer that the next call needs `replant: true`. *runtime-probed, source-verified.*
4. **The same economics are recomputed with a yield model in per-acre units while the cost is whole-field**, and the seed inventory's actual book cost is not used; the advice is therefore not a defensible replant decision.
5. **Replant work orders are still subject to the same cold-seedbed/smoke/traffic/refuel gates**, which is correct, but the `REPLANT_REQUIRED` output does not mention those follow-on gates or the remaining window.
6. **Emergency `replant_squeeze` `replant_field` resets a `failed` stand with `populationFactor * 0.85` and `cumulativeQuality = 0.85`** but does not clear `crustLossPct`/`replantRecommended`; the stand can therefore read as crusted immediately after a successful emergency replant. *source-verified.*

## Fixes

- Divide the seed cost by `field.acres` before calling `replantEconomics` (`replantCostCentsPerAcre: replantCostCents / field.acres`), or have `replantEconomics` take a total field cost. Profitability of the replant decision depends on this.
- Add `enablingTool: 'plant_field'`, `replantRequired: true` and `expectedArgs: { replant: true }` to the `REPLANT_REQUIRED` result, plus the crop's replant deadline and remaining season GDD.
- Extend `planPlantFanout`/`validateZonePlant`/`replantZone` with a `replant` path that allows replacing an active zone whose `replantRecommended` is true, and mirror the whole-field `failedStand` logic for zones.
- Clear `crustLossPct`/`crustRain48hMm`/`replantRecommended` in `applyPlaybookAssetEffect`'s `replant_field` stand (and in any fresh-stand writer) so telemetry reconciles after replant.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`.
- Probe: seed 1 legacy whole-field replant attempts days 58–60 and completion day 61; `refuel`, `WO-002`, seed inventory and yield potential deltas.
- Related docs: [`lat.md/crops.md`](../../../lat.md/crops.md), [`lat.md/tool-domains.md`](../../../lat.md/tool-domains.md), [`lat.md/tool-catalog.md`](../../../lat.md/tool-catalog.md) (work-order tools).

