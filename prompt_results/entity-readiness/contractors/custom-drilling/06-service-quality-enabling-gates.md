# Stage 6 — Quality of service and enabling-tool gates

Run basis: see [README.md](README.md). **Not runtime-probed.**

## Verdict: Partial

The enabling rejection correctly names `plant_field`, and seed availability plus soil temperature stay
live inside the planting action rather than being waived by the hire. The stand's population and
quality are persisted. The booking is only partly recoverable when drilling is blocked, and the
booking's written seed terms can be partly bypassed.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Rejection points to `plant_field` | `hire-contractor.ts` immediate branch; `CONTRACTOR_SERVICE_ENABLING_TOOL.drill = 'plant_field'` | source-verified | Pass |
| Seed availability is live in the enabling action | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder` called from `createPlantingWorkOrder` before activation; `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` | source-verified | Pass |
| Soil-temperature gate is live in the enabling action | `plantingSeedbedAssessment` in `registry-work-order-planting.ts`: `cold_seedbed` warning, `predictedSeedQuality` multiplier, hard `COLD_SEEDBED_ZERO_YIELD` only at zero; zoned path `validateZonePlant` warns, refuses only a non-finite temperature | source-verified | Pass with caveat (soft by design per `lat.md/crops.md`) |
| Frost gate is not waivable by the hire | `plantingFrostAssessment` / `frostPlantingGate` returns `FROST_RISK` requiring an override | source-verired | Pass |
| Drilled stand population/quality persisted | `effectData.populationFactor`, `seedQuality`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` folds seed quality, emergence, variety, frost risk into the stand; zone stand carries `yieldPotentialPct`, population | source-verified | Pass |
| Blocked drilling leaves the booking recoverable | `src/farmbench/engine/coop-system.ts#deferAwaitingEnablement` defers three times, then `settleBookingForfeiture` charges 25% and −3 standing | source-verified | **Partial** — CD-12 |
| No caller-supplied stand or seed label bypasses the gate | effect data is built by the handler; `applyPlantCompletion` refuses when `effectData.seedUnit` or `populationFactor` is inconsistent with `seedUnits/(rate × acres)`; seed lots are consumed from real inventory | source-verified | Pass with caveat: a booking's `seedLotId` term is only checked when the caller also supplies `seedLotId` (`contractorBookingForPlanting`) |

## Full trace

1. Agent books drill for a future week (Stage 4).
2. Inside the window, `plant_field` is called with the booking id, crop, seed units and optionally a
   seed lot.
3. `contractorBookingForPlanting` validates booking id, field, service, window and one-time use, and
   optionally crop/seed-unit/seed-lot terms.
4. `createPlantingWorkOrder` resolves the crop, seed rate, occupancy, trafficability, seed units,
   planter depth/target population, cold-seedbed assessment, frost gate, rotation warnings, and the
   plant effect data.
5. `requireSeedInventoryForPlantOrder` refuses a shortage before any order is bound; the work order
   is then activated against an owned plant-capable machine/operator (`maybeActivateCropWorkOrder`).
6. On binding, `consumeSeedInventoryForPlantOrder` removes the seed once, keyed by the work order id.
7. Completion applies the stand (whole field or per-zone commits), including the cold-soil quality
   factor and frost-risk stamp.
8. Night settlement looks for the completed order with the booking id. Present → charge and +2.
   Absent → defer, then forfeit.
9. The stand is observed through `field.cropStand`/zone stands and `harvestExplainView`; the booking
   is observed through `contractor.bookings[].enablingApplied`.

## Findings

- CD-12 (Medium): a cancelled/failed plant order permanently blocks the booking; deferral cap then forfeits.
- CD-13 (Medium): zoned path does not stamp the alias validated by the gate.
- CD-11 (Medium): no plantability pre-check at booking.

## Note

The soil-temperature gate is deliberately a quality factor rather than a refusal
(`lat.md/crops.md`: "Cold seedbeds are reported and reduce predicted germination; whole-field and
zoned planting are rejected only when predicted seed quality is zero"). This audit records it as
implemented but weak; the drill hire does not weaken or strengthen it.
