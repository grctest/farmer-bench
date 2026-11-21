# Stage 4 — Planting settlement (stand opening, establishment effects, seed consumption)

## Intended behavior

`lat.md/crops#Crop development` says `createCropStand` opens a stand and GDD/stage advance it; `lat.md/scheduler#Work orders` and `#Capacity` say the capacity-bounded scheduler settles work orders; `lat.md/tool-domains#Work-order tools` says a proposal that cannot bind resources is kept and annotated with `activate_work_order` rather than silently charged. The establishment specialist expects: a runnable order, seed consumed only for work that will actually run, and a stand whose yield potential reflects the seedbed plan.

## What works now (probe-confirmed)

- `plant_field` binds a runnable machine and the owner operator on seed 1: the probe returned `status: "active"`, `machineId: "chisel_plow_12ft"`, `operatorId: "W-owner"`, with the full establishment effectData written (`src/farmbench/tools/registry-work-order-planting.ts:718-729`, `registry-work-orders.ts#maybeActivateCropWorkOrder`).
- The scheduler settles the order into a real stand 1–3 days later. `applyPlantCompletion` validates the effect data, computes yield potential with all establishment factors, and calls `createCropStand` (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`, `:379-667`; `src/farmbench/engine/phenology.ts#createCropStand`). GDD accrues and stage advanced to `emergence` then `vegetative` in the probes.
- Seed consumption follows the bind-or-queue fix: seed inventory is drawn down (or the provisional cost posted) only after `maybeActivateCropWorkOrder` returns `OK` or `QUEUED` (`registry-work-order-planting.ts:727-774`; `registry-work-orders.ts:1376-1455`). The probe saw the 404,800c seed debit on a bound order; a queued-order probe could not be forced because buying a second field costs 42,432,000c against 10,000,000c opening cash, so the `QUEUED` branch is verified at code level only.
- Planting is transactional: violations are staged in `flagged` and only kept on success, and rejected orders return pristine state (`registry-work-order-planting.ts:228-232`, `:724-726`).

## What is broken or missing now

1. **Cold seedbed warn-at-order, lethal-at-settlement (NEW, High — SB-01).** On day 1 the order returned `OK` with warning `cold_seedbed:10.0C`, but settlement completed days later at a soil temperature below 10 C, so `germinationFactor` returned 0 (`src/farmbench/engine/varieties.ts#germinationFactor`, `:146-160`), producing `seedQuality: 0` and `yieldPotentialPerAcre: 0`. Order-day and completion-day soil temperatures disagree in both directions; the agent is never told the predicted settlement value. Fix: price seed quality from the soil temperature captured at order time (store it in effectData) or surface a predicted `seedQuality` in the order result so the agent can wait.
2. **Settlement uses the completion day for the calendar too (NEW, Medium-High).** `applyPlantCompletion` calls `janDayOfYearFromRunDay(completedClock.day)` for planting fitness and final-planting coverage (`crop-completion.ts:433-449`), so scheduler capacity can push the effective planting date past an optimum/insurance deadline even when the order was booked in time. Adjacent planting-window audit records the same class of gap; not closed here.
3. **No settlement readback (NEW, High — SB-04).** The order result does not report the computed depth/population/downforce/seedbed factors, and no observation field exposes `populationFactor`, `seedQuality`, or `yieldPotentialPerAcre`. Fix: include an `establishment` breakdown in the plant result and in `get_field_status`.

## Exact fixes

- `src/farmbench/engine/crop-completion.ts:462-474`: derive `seedQuality` from an `orderSoilTempC` stored on the effect at `registry-work-order-planting.ts:555-579`, not from completion-day `field.soil.temperatureC`; keep settlement deterministic.
- `src/farmbench/tools/registry-work-order-planting.ts:580-595`: replace the advisory `cold_seedbed` string with a structured `predictedSeedQuality` and `settlementRisk` so the agent can defer.
- `src/farmbench/engine/crop-completion.ts:506-532`: return the establishment factor breakdown on the stand and expose it through tools (SB-04).
