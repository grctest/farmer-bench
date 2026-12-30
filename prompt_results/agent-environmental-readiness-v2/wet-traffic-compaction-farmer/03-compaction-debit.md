# Stage 3 — Compaction debit

> Do `compactionUplift` and the implement's stamped weight add persistent compaction on the wet pass, rather than a notice that expires?

## What the docs promise

- `lat.md/enterprise-economics.md#Enterprise economics` — `compactionUplift` is capped at 0.25, activates above 0.85 water-filled pore space, and halves under a traffic lane; `compactionYieldFactor` floors at 0.75.
- `lat.md/crops.md#Soil` — `createSoil` seeds texture-based state; one soil model tracks water, temperature, nutrients, pH and compaction per field.
- `lat.md/crops.md#Tillage strategy and field plans` — per-pass compaction multipliers; `till` applies policy scaling.
- `lat.md/spatial-internals.md#Cell kernels` — compaction lowers infiltration: `infiltration *= 1 - 0.5 * compaction01`.

## Pure physics (seed-independent, probe `purePhysics`)

`src/farmbench/engine/soil-grading.ts#compactionUplift`:

| Input | Result |
|---|---|
| dry, 2,500 kg, no pressure | `0.0167` |
| dry, 8,000 kg, no pressure | `0.04` |
| wet (saturation 0.9), 2,500 kg | `0.07` |
| wet, 8,000 kg | `0.14` |
| wet, 8,000 kg + 180 kPa | `0.1764` |
| same with `trafficLaneId` | `0.0882` (halved) |
| wet max (50,000 kg, 400 kPa) | `0.22` (≤ 0.25 cap) |
| 8,000 kg + 180 kPa, WFPS 0.5 | `0.0491` |

`compactionAfterPass` with `waterMm = 200` (loam field capacity, WFPS 0.5) returns `{ wetBase: 0, uplift: 0.04 }` for a 6,000 kg implement. The `wetBase` `+0.15` and the "wet" coefficients require `WFPS > 0.85`.

`compactionYieldFactor`: `0 → 1`, `0.25 → 0.85`, `0.417 → 0.75`, and flat `0.75` from there — the documented 25% floor.

## The wet branch is unreachable from a valid soil state (High)

`assertSoilState` (`src/farmbench/engine/soil.ts:249`) rejects any state with `waterMm > fieldCapacityMm`. The maximum WFPS a valid persisted soil can reach is `fieldCapacityMm / (saturation × 1000)`:

| texture | field capacity mm | saturation | max WFPS | wet uplift reachable (> 0.85) |
|---|---|---|---|---|
| sand | 120 | 0.24 | 0.500 | no |
| sandy_loam | 120 | 0.26 | 0.462 | no |
| loam | 200 | 0.40 | 0.500 | no |
| silt_loam | 200 | 0.40 | 0.500 | no |
| clay_loam | 260 | 0.45 | 0.578 | no |
| clay | 260 | 0.51 | 0.510 | no |

`compactionAfterPass` uses `dynamicWaterFilledPoreSpace(soil)` = `waterMm / (saturation × 1000)` with no ponding term, so it can never exceed 0.578 and never takes the wet branch. The trafficability gate also refuses the field much earlier (at 85% plant-available water, e.g. 182 mm / WFPS 0.455 for loam), so an honest agent cannot even reach WFPS 0.5, let alone 0.85.

Consequences:

- the `+0.15` wet base and the wet `0.12` weight / `0.08` pressure terms are dead in every valid run;
- `soilGradingQualityFactor`'s `wetUplift` (`compaction > 0 && waterFilledPoreSpace` → `compactionUplift({...})`) is also always 0 because it passes the same `dynamicWaterFilledPoreSpace` result.

## Live dispatcher path: till debit is zero (High)

Probe `compactionDebit` (seed 1, field F-001 at loam field capacity, `trafficable: false`, `trafficOverride: true`, engine condition raised to 95 to survive a probe pass):

| Scenario | Ordered status | `compaction` after completion | `deepCompaction` | `rootingDepthCm` |
|---|---|---|---|---|
| heavy 8,000 kg / 180 kPa | complete | **`null`** | `0` | `60` |
| light (catalog default) | complete | **`null`** | `0` | `60` |
| field-capacity heavy | complete | **`null`** | `0` | `60` |
| **engine control** — `applyFieldOperationCompletion` while the order still has `machineId` | — | **`0.0491`** | `0.00736` | `60` |

Root cause (source-verified + probe):

1. `completeWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:1565`) calls `withReleasedBindings`, setting `machineId: null` and recording `lastMachineId`.
2. In the same scheduler pass (`scheduler/index.ts:2635`), `applyFieldOperationCompletion(next, progressed.order, ...)` is called with that released order.
3. The till branch of `applyFieldOperationCompletion` calls `machinePhysicsForOrder(state, order)`; `machinePhysicsForOrder` (`crop-operations.ts:377`) resolves the machine from `order.machineId` only (`order.machineId === null ? undefined : ...`), and does not fall back to `lastMachineId` nor to a catalog implement weight. The result is `{}` — no weight, no pressure, no lane, and `conditionFactor` undefined.
4. `compactionUplift({})` is `0` on dry ground; `compacted = wetBase * retention + uplift = 0`; the branch writes `deepCompaction: 0` and `rootingDepthCm: 60` but omits `compaction` because it is `0`.

So the stamped `configure.implementWeightKg` / `tyrePressureKpa` / `trafficLaneId` never reach the till completion in a real run. The only path that sees the weight is a direct handler/unit call with a still-bound order (the existing `soil-planting-rewards` test).

## Live dispatcher path: zoned planting never writes compaction (High)

Probe `plantingCompaction` (day 50, 16 °C, saturated field, `trafficOverride: true`, `implementWeightKg: 8000` configured on the planter):

- **zoned default (two zones + gridRef, the shipped opening field)**: planting `OK`, order `complete`, both zones carry `corn`, `field.cropStand` is `null`, and `field.compaction` is **`null`**.
- **unzoned control (zones and gridRef removed in-memory)**: order `complete`, `field.cropStand: 'corn'`, `field.compaction: 0.0187` (the planter's catalog weight of 2,800 kg → `0.04 × 2800/6000`).

Root cause: `plant` is a zone D/E operation (`ZONE_DE_OPS` in `crop-zone-commit.ts`). On a zoned field the scheduler skips the legacy `applyCropWorkOrderCompletion`/`applyPlantCompletion` path entirely (`scheduler/index.ts` `deGated && deZoned` branch, and `deField?.zones !== undefined`); the per-zone commit (`crop-zone-commit.ts`, `applyZoneDECommit` → `plantZone`) contains no compaction write. `applyPlantCompletion` in `crop-completion.ts` is the only planting path that calls `compactionAfterPass`, and it requires `order.acres === field.acres` (a whole-field order).

## Persistence

Where compaction is written (direct bound-order control, or the unzoned planting control), it is written into `FieldState.compaction` as a plain number and therefore persists in canonical state and survives ticks. It is not a notice. What fails is the write path, not persistence.

## What works

- The model itself is bounded: `compactionUplift` is clamped to `[0, 0.25]`, honours weight, tyre pressure, lanes and a wet-mode switch; `compactionAfterPass` composes a wet base and the uplift.
- `soilGradingQualityFactor` consumes the same persisted `field.compaction` (see [05-consequence.md](05-consequence.md)).
- The machinery/implement configuration loop does stamp `implementWeightKg` on the configured machine (`configure_machine` response echoes `implementWeightKg`), and `machinePhysicsForOrder` reads it correctly when the order still has `machineId`.
- A direct control confirms that the handler is internally consistent: `0.0491` compaction for 8,000 kg / 180 kPa.

## What is broken / missing for an agent

1. A live till pass on a wet field never increases compaction (driven by the released `machineId`).
2. A live zoned planting pass never writes compaction at all; the default field is always zoned.
3. The wet branch (`WFPS > 0.85`, `+0.15` wet base and wet weight/pressure coefficients) cannot be triggered by any valid soil state.
4. Because of (1)–(3), an agent's only way to create compaction from operations is a non-existent live path; the "soil smears when you drive wet" decision has no persistent consequence.
5. Even on the direct control path, an unforced dry pass adds weight-only compaction (`0.04` max), so almost any till (even with no wet soil) creates compaction; the wet multiplier is the missing part.

## Fixes

- `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder`: resolve the bound machine from `order.lastMachineId ?? order.machineId`, and fall back to `catalogImplementWeightKg(attachmentEquipmentId)` when no configure stamp exists (mirror `applyPlantCompletion`).
- `src/farmbench/engine/scheduler/index.ts` (till completion) and `src/farmbench/engine/crop-completion.ts` (zoned branch): apply the pass compaction once at field level for zoned plant/till completions, using `compactionAfterPass` with the same physics resolver.
- Recalibrate the wetness scale: threshold on `plantAvailableWaterFraction`/`waterFilledPoreSpace` computed from `fieldCapacityMm` rather than raw pore volume (see `findings-and-fixes.md` F4), and keep `soilGradingQualityFactor`'s `wetUplift` consistent.

## Evidence

- `runtime-probed`: `probes/probe-wet-traffic-compaction.seed1.out` → `purePhysics`, `compactionDebit`, `plantingCompaction`.
- `source-verified`: `src/farmbench/engine/soil-grading.ts#compactionUplift`; `src/farmbench/engine/crop-operations.ts#compactionAfterPass`, `#machinePhysicsForOrder`, till branch; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder`; `src/farmbench/engine/scheduler/index.ts` (`applyFieldOperationCompletion` call); `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/engine/soil.ts#assertSoilState`.
- `lat.md` anchors: `enterprise-economics.md`, `crops.md#Soil`, `crops.md#Tillage strategy and field plans`, `spatial-internals.md#Cell kernels`.
