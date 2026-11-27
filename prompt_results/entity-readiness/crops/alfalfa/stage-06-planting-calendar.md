# Stage 6 — Planting calendar: right, too early, too late

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ✓ · Repeatable (partial) → **Partially functional** (replant path).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/crops.md#Planting timing and weather losses` is **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Catalog planting window Aug 10–Sep 10, no optimal window published | `catalog/data/crops/alfalfa.json:11-23`; `catalog/crops.ts#withinPlantingWindow:192`, `#cropCalendarWindow:178` | source-verified | Exposed |
| `PLANTING_SLOPES.alfalfa` optimal day 237, early 0.001/day, late 0.004/day, soil gate 5 °C | `engine/timing-curves.ts#PLANTING_SLOPES.alfalfa:115-122`, `#plantingDateYieldFactor:138`, `#soilTemperatureGate:179` | source-verified | Effective |
| Final planting day 250 (Jan-based) and `FINAL_PLANTING_VOID_FACTOR=0.7` consumed in planting settlement and warnings | `engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.alfalfa:731`, `#FINAL_PLANTING_DAYS:744`, `#finalPlantingCoverage:782`, `#FINAL_PLANTING_VOID_FACTOR:795`; `crop-completion.ts:499-516`; `registry-work-order-planting.ts:149-161` | source-verified | Executed / Settled |
| Calibrated Plan-29 tiers (`calibratedPlantingYieldFactor`, `calibratedPlantingSoilTempGate`) live alongside legacy curves | `engine/timing-curves.ts#calibratedPlantingYieldFactor:315`; `crop-completion.ts:499`; `crop-zones.ts:330` | source-verified | Effective |
| Early establishment factor and late stand/insurance penalty are live for alfalfa | `engine/crop-quality.ts#alfalfaEstablishmentFactor:278-296` (late factor after day 250 at `:291`); `crop-completion.ts:597-603` | source-verified | Effective |
| Replant advice and economics are published and reachable through `get_replant_advice`/replant work order | `engine/timing-curves.ts#replantTriggered:425`, `#replantEconomics:652`; `tools/registry/observability.ts:1323-1325`; `tools/registry-work-order-planting.ts:485` | source-verified | Observable |
| **Replant path rebinds a new stand only through work-order completion; only advice/notice is wired at the tool layer** | `registry-work-order-planting.ts:940`, `engine/crop-completion.ts:1263-1283` | source-verified | Reachable (partial) |

## Full trace

- **Public tool/action + schema.** `plant_field` (field_work, M/A, `fieldId`, `cropId`, `acres`, `seedRate`, `varietyId`, `seedLotId`, `finalPlantingOverride`, `populationFactor`, aliases), `get_replant_advice`, `activate_work_order`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`; `plant_field` available from opening state; work order binds machine/operator via `maybeActivateCropWorkOrder`.
- **Handler.** `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts`) runs rotation/final-day warnings at `:135-167`, resolves seed inventory at `:200-269`.
- **Engine mutation.** `applyCropWorkOrderCompletion` (`crop-completion.ts:470+`) computes `plantingFitness`, `alfalfaEstablishmentFactor`, `yieldPotentialPerAcre`, `createCropStand` at `:640-678`; consumes seed inventory and posts seed expense at `:272-360`.
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` executes the order; `agronomy.ts` nightly stand advance; `labor-system.ts#runNightDomainPasses` night systems.
- **Persisted state and invariants.** `FieldState.cropStand` with `plantingDay`, `plantingYear`, `yieldUnit:'t'`, `valuation.kind:'perennial'`, `expectedCutsPerYear:4`, `standLifeYears:4`; `assertStateInvariants` checks integer cuts/life at `state/invariants.ts:633-636`.
- **Observation/alert.** `past_final_planting:${janDay}_after_250:uninsured` warning, `get_replant_advice` enabling tool, `observe-alerts.ts` population-gap alerts.
- **Ledger/NAV settlement.** Seed inventory/expense posts; growing/perennial NAV from `createCropStand` valuation (`scoring.ts#cropValueCents:943`, `crop-valuation.ts#perennialStandValueCents:60`).
- **Source symbols.** `catalog/data/crops/alfalfa.json:11`; `engine/timing-curves.ts#PLANTING_SLOPES:34`, `#FINAL_PLANTING_DAYS:744`, `#finalPlantingCoverage:782`; `engine/crop-quality.ts#alfalfaEstablishmentFactor:278`; `tools/registry-work-order-planting.ts:200`, `:485`; `engine/crop-completion.ts:499`, `:640`.

## Defects

No blocking defect: Aug 10–Sep 10, the 5 °C gate, day 250 and the 0.7 void factor are all live for a `per_cut` crop. Residual friction only — replant rebind and insurance-prevented-planting share the calendar but the advice/notice is the principal public surface.
