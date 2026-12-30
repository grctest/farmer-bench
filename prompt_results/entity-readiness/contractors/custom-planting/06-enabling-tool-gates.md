# Stage 6 — Quality of service and enabling-tool gates

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The hire does not waive the crop gate, seed gate or soil-temperature gate: all remain live in `plant_field`, and a blocked planting leaves the booking recoverable. But the enabling action cannot be completed by the contractor crew itself (F-01), and the camelCase booking alias is dropped on zoned fields (F-02).

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Rejection names `plant_field` | `ENABLING_TOOL_REQUIRED` immediate `plant`/`drill` refusal sets `enablingTool: 'plant_field'` and a notice (`hire-contractor.ts:283-310`); `CONTRACTOR_SERVICE_ENABLING_TOOL.plant = 'plant_field'`; observation booking `enablingTool = 'plant_field'` (`observe-views.ts:8117-8122`); alert names it (`observe-alerts.ts:3306-3344`) | source-verified |
| Hire does not waive seed gate | `requireSeedInventoryForPlantOrder` runs in `createPlantingWorkOrder` regardless of a booking (`registry-work-order-planting.ts:1675-1678`); shortage is `INSUFFICIENT_INVENTORY` + `order_input`; scheduler re-checks at bind (`scheduler/index.ts:1464-1505`) | source-verified |
| Hire does not waive soil-temperature gate | `plantingSeedbedAssessment` + `COLD_SEEDBED_ZERO_YIELD` run inside `createPlantingWorkOrder` before activation (`:1484-1516`) | source-verified |
| Frost gate live | `plantingFrostAssessment` refuses `FROST_RISK` unless `frostOverride` (`:1582-1617`) | source-verified |
| Population/stand quality persisted | `effectData` carries `seedQuality`, `populationFactor`, `seedLotId`, `planterDepthIn`, `targetPopulationPerAcre`, `downForcePsi`; `applyPlantCompletion` writes the resulting stand with emergence/quality (`registry-work-order-planting.ts:1455-1484`; `crop-completion.ts:788-905`) | source-verified |
| No caller-supplied stand/seed label bypass | seed identity is resolved against `state.inventory` (`resolveSeedInventory`, `registry-work-order-planting.ts:1161-1193`); an unknown lot is `UNKNOWN_ID`; a lot of the wrong crop is `VALIDATION_ERROR`; a non-licensed trait lot is `LICENSE_REQUIRED` | source-verified |
| Blocked planting leaves booking recoverable | `deferAwaitingEnablement` defers 1..3 times without charging and re-notifies (`coop-system.ts:1164-1204`); after 3 it forfeits 25% (`:1468-1476`, `:1504-1511`); a missed written window forfeits (`:1264-1280`) | source-verified |
| Booking window enforced | `contractorBookingForPlanting` checks `now ∈ [dueDay, endDay]` → `BOOKING_WINDOW_CLOSED` (`registry-work-order-planting.ts:301-317`) | source-verified |
| Term match enforced | `BOOKING_TERM_MISMATCH` if booked `cropId`, `seedLotId` or `seedUnits` differ (`:319-343`) | source-verified |
| Booking reuse blocked | `BOOKING_ALREADY_USED` if a completed `plant_crop` order already references the booking (`:293-303`) | source-verified |
| Zoned booking alias parity | the top-level gate accepts `contractorBookingId`/`contractor_booking_id`/`bookingId`/`booking_id`, but `createZonedPlantingWorkOrder` re-reads only the first two (`:258-275` vs `:2171-2173`) and stamps `zoneBookingId` (`:2216`). On the default zoned fields, `bookingId` validates then is lost → Night defers/forfeits. | source-verified (gap F-02) |
| Booked crew can supply the planter/operator | **No** — `plant_field` binds only owned fleet and owner/hired operator; a contractor booking is not mapped to a machine/operator (F-01, stage 2). | source-verified |

## Trace

- Public tools: `hire_contractor` (book), `plant_field` (enable), `cancel_contractor_booking` (cancel).
- Enabling tool: `field-work.ts:255` (`plant_field`) → `createPlantingWorkOrder` (`registry-work-order-planting.ts:668`).
- Night settlement: `settleDueContractorBookings` (`coop-system.ts:1208`) via `labor-system.ts:582`.
- Persisted state: `scheduled[].contractorSpec` (written terms), `workOrders[].effectData.bookingId`, `fields[].cropStand`, `inventory` (seed drawdown), `notices`.
- Observation: `contractor.bookings[].enablingTool`, `enablingApplied`, alerts.

## Building on a broken gate

A paid booking can be "recovered" only by calling `plant_field` — but on a planter-less farm that call fails with `NO_CAPABLE_EQUIPMENT` before any work order is bound, so the booking will forfeit. This is the direct consequence of F-01 and is why the stage is marked partial rather than fully functional.
