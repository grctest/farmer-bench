# Stage 6 - Quality of service and enabling-tool gates

**Gate:** the rejection points to `plant_field`; seed availability and the soil-temperature gate remain live in the enabling action rather than being waived by the hire; population/stand quality from the enabling action is persisted; a blocked planting leaves the booking recoverable rather than paid and forgotten; no caller-supplied stand or seed label can bypass the gate.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 6.1 | The hire rejection names `plant_field` | `ENABLING_TOOL_REQUIRED` with `enablingTool: 'plant_field'` and a durable notice (`hire-contractor.ts:261-284`) | source-verified |
| 6.2 | Seed availability is enforced inside `plant_field` | `requireSeedInventoryForPlantOrder`; `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` (`registry-work-order-planting.ts:1615-1617`; `src/farmbench/engine/input-market.ts:1421-1483`) | source-verified |
| 6.3 | Cold soil is a live gate, not waived by the hire | `plantingSeedbedAssessment`; cold seedbed warns and lowers predicted quality, and `predictedSeedQuality <= 0` refuses with `COLD_SEEDBED_ZERO_YIELD` (`registry-work-order-planting.ts:1442-1465`); frost gate refuses with `FROST_RISK` unless overridden (1549-1566, `plantingFrostAssessment` 170-206) | source-verified |
| 6.4 | Trafficability is enforced | `FIELD_NOT_TRAFFICABLE` unless `trafficOverride` (`registry-work-order-planting.ts:886-896`) | source-verified |
| 6.5 | Population and stand quality are persisted from the enabling action | `createCropStand` with `populationFactor`, `seedQuality`, `plantingFitness`, `yieldPotentialPerAcre` and valuation terms (`src/farmbench/engine/crop-completion.ts:1117-1163`); population factor derives from seed units vs target, not a caller label (`registry-work-order-planting.ts:117-154`) | source-verified |
| 6.6 | A blocked planting leaves the booking recoverable, but only briefly | Night defers the booking up to 3 times (`coop-system.ts:1094-1134`), then forfeits 25% and docks -3; the plant order stays queued independently. The written window is 7 days (`hire-contractor.ts:420-437`), so the written term and the effective recovery differ (stage 7, CP-03) | source-verified |
| 6.7 | No caller-supplied stand or seed label bypasses the gate | `seedUnits` is validated against real inventory and a 20% population floor; `seedQuality`, `populationFactor` and `frostStandFailed` are computed from state (`registry-work-order-planting.ts:1442-1590`); the contract terms check only narrows a booking (`contractorBookingForPlanting` 300-335) | source-verified |
| 6.8 | The cold-soil refusal names itself as the next tool | `COLD_SEEDBED_ZERO_YIELD` carries `enablingTool: 'plant_field'` and advice to wait (`registry-work-order-planting.ts:1451-1464`) - circular, since the blocked call is `plant_field` | source-verified (finding CP-12) |

## Full trace

- **Public tool / action / schema:** `plant_field` (`field_work` order 11, phase `'*'`), schema `schemaWithExtraArgs('plant_field', 'field_work', ZONE_SCOPE_PROPERTIES)` plus required `fieldId|crop|seedUnits` groups.
- **Registration / availability predicate:** always registered; night mutations rejected by the dispatcher clock gate.
- **Handler:** `createPlantingWorkOrder` (`registry-work-order-planting.ts:661-1793`); zoned sibling 1800-2260.
- **Engine mutation:** `plant_crop` work order; seed inventory consumption; seed expense; on completion the `CropStand`.
- **Scheduler / Night caller:** scheduler binds/dispatches; Night settlement matches `bookingId` (`coop-system.ts:957-973, 1373-1379`).
- **Persisted state / invariants:** `fields[].cropStand`, `effectData.bookingId/seedSettled`, seed inventory; `assertCropStands`, `assertScheduledItems`.
- **Observation / alert:** `COLD_SEEDBED_ZERO_YIELD`/`FROST_RISK` data; plant booking alert (`observe-alerts.ts:2943-2975`); field `plantingWindow`.
- **Ledger / NAV settlement:** seed expense; contractor cost at Night; growing-crop NAV bucket.
- **Exact source symbols:** `createPlantingWorkOrder`, `contractorBookingForPlanting`, `requireSeedInventoryForPlantOrder`, `plantingSeedbedAssessment`, `plantingFrostAssessment`, `applyPlantCompletion`, `createCropStand`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The hire correctly waives none of the farmer-owned gates: seed, soil temperature/frost, trafficability and rotation are all checked in `plant_field`, and stand quality is persisted from derived state rather than a caller label. The weak link is recoverability: a blocked plant is deferred only three days before the booking is forfeited, and the cold-soil refusal's "next tool" is the same `plant_field` call that just failed (CP-12). It is not a paid-and-forgotten booking, but the agent's written window is longer than the effective one.
