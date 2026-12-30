# Stage 6 — Quality of service and enabling-tool gates

## Verdict

**Partially functional** (source-verified). Seed inventory, soil temperature,
frost and rotation gates stay live in `plant_field`, and a blocked drilling
keeps the booking recoverable. The enabling path still needs an owned
plant-capable machine (F-01), observation lacks seed availability (F-06), and
seed terms are partially enforced (F-12).

## Scope

Verify the rejection points to `plant_field`, that the hire does not waive
seed inventory or the soil-temperature gate, that stand population/quality is
persisted, that a blocked drilling keeps the booking recoverable, and that no
caller-supplied stand/seed label bypasses the gate.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Rejection naming tool | `hire-contractor.ts` lines 294–310 | Immediate drill → `ENABLING_TOOL_REQUIRED`, `enablingTool: 'plant_field'` | source-verified |
| Seed inventory gate | `input-market.ts#requireSeedInventoryForPlantOrder` (line 1420) | Called by `createPlantingWorkOrder` when `context.catalog !== undefined` (dispatcher always supplies the catalog); shortage → `INSUFFICIENT_INVENTORY`, `enablingTool: 'order_input'` | source-verified |
| Seed consumption | `input-market.ts#consumeSeedInventoryForPlantOrder` | Decrements the seed lot once per work-order id; the planting expense posts separately (`postPlantingSeedExpense`) | source-verified |
| Soil-temperature gate | `registry-work-order-planting.ts#plantingSeedbedAssessment` (line 215) | `predictedSeedQuality = germinationFactor(soilTempC, coldGerminationMinC, 1)`; cold soil warns `cold_seedbed`; `<= 0` → `COLD_SEEDBED_ZERO_YIELD` with `enablingTool: 'plant_field'` and advice | source-verified |
| Frost gate | `registry-work-order-planting.ts#plantingFrostAssessment` (line 174) | Sets `seedFrostGated`, `failedStandRisk`, `frostStandFailed` on the plant order; seeded failure reduces the stand | source-verified |
| Rotation memory | `registry-work-order-planting.ts#createPlantingWorkOrder` + `collectPlantingWarnings` (line 347) | `plantingRotationQuality(field, cropId, yearIndex)` multiplies `seedQuality`; rotation warnings from `field.fieldHistory` | source-verified |
| Population/quality persisted | `crop-completion.ts#applyCropWorkOrderCompletion` | `populationFactor`, `seedQuality`, `standFraction` persisted on the resulting `cropStand`; planter setup/calibration errors apply | source-verified |
| Blocked drilling recoverable | `coop-system.ts#deferAwaitingEnablement` (line 1164), `settleDueContractorBookings` (line 1505) | When no bound `plant_crop` exists, defer the booking one day (up to 3) with `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT`; only then forfeit 25% | source-verified |
| No caller-forged stand/seed | `createPlantingWorkOrder` builds `effectData` from the catalog and `requireSeedInventoryForPlantOrder`; `contractorSpec` cross-checks optional written terms | Caller cannot pass a `cropStand` or seed label into `plant_field` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Rejection points to `plant_field` | source-verified | handler lines 294–310 + observation |
| Seed inventory stays live in enabling action | source-verified | `requireSeedInventoryForPlantOrder` |
| Soil-temperature gate stays live | source-verified | `plantingSeedbedAssessment` + `COLD_SEEDBED_ZERO_YIELD` |
| Frost/seed quality persisted to stand | source-verified | `plantingFrostAssessment` + `applyCropWorkOrderCompletion` |
| Blocked drilling leaves booking recoverable | source-verified | `deferAwaitingEnablement` |
| Caller cannot forge a stand/seed label | source-verified | `plant_field` handler |
| Booking substitutes for owned plant-capable machine | **no** | F-01 |
| Observation publishes seed availability | **no** | F-06 |
| Written seed terms fully enforced | **partial** | F-12 |

## Findings

- **F-01 (High):** enables only with an owned plant-capable machine.
- **F-06 (Medium):** seed availability not in observation.
- **F-12 (Low):** `seedUnit` and omitted `seedUnits` not checked.
- **F-13 (Low):** drill has no agronomy distinct from plant.

