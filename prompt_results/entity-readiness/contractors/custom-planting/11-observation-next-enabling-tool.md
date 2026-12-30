# Stage 11 — Observation and the next enabling tool

Evidence class for this stage: **source-verified** only.

## Verdict

**Partially functional.** The observation publishes the 8-week quotes, booked share, crew-days, booking week/field/locked cost, `allowExternalLabor` and field soil temperature, and every rejection names its next tool. Two gaps: multi-week/cross-year capacity strip misattribution (F-03) and no direct seed-availability field for the booked crop (F-04).

## Evidence matrix

| Required disclosure | Reality in current source | Basis |
|---|---|---|
| 8-week quotes | `contractor.quotes.plant.weeks` (8) + `firstWeek`, `peakWeek`, `nextAvailableWeek`, `nextAction: 'plant_field'`, `quotedOnDay` (`observe-views.ts:8460-8468`) | source-verified |
| Booked share / remaining crew-days | each week row carries `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` (`:8205-8236`) | source-verified |
| Booked week and field | `contractor.bookings[].weekIndex`, `weekEndIndex`, `fieldId`, `service` (`:8146-8190`) | source-verified |
| Locked cost | `bookings[].amountCents`, `lockedCostCents`, `ratePerAcre`, `quotedRatePerAcre`, `cancellationPenaltyCents` (`:8166-8195`) | source-verified |
| Enabling tool | `bookings[].enablingTool = 'plant_field'` for plant/drill (`:8117-8122`); `enablingApplied` flag; `nextEnablingTool` | source-verified |
| Seed availability | **not directly published**; only `planting_window` deadlines, `pendingInputs` counts and `storage` views. Seed stock requires `get_inventory` (or a work-order rejection). | source-verified (gap F-04) |
| Soil temperature | `fields[].soilTemperatureC` (`observe-views.ts:5004`, `:5727`) | source-verified |
| External labour allowed | `buildObservation(...).allowExternalLabor = externalLaborAllowed(state)` (`observe.ts:6038`) | source-verified |
| Alerts point to next action | `contractor:plant:<id>` → "use plant_field with the booking id before settlement, or cancel_contractor_booking to forfeit X (25%)" (`observe-alerts.ts:3306-3344`); `CONTRACTOR_BOOKING_AWAITING_ENABLEMENT` → `plant_field` (`:5570`); `CONTRACTOR_UNAVAILABLE` → `get_contractor_market` (`:5568`); `planting_window` deadline → `plant_field` (`work-order-planning.ts:313-345`) | source-verified |
| Rejection names the exact enabling tool | hire immediate refusal `enablingTool: 'plant_field'`; plant work-order rejections carry `enablingTool: 'order_input'` (no seed), `'plant_field'` (cold zero yield), etc. | source-verified |
| Observation state changes survive tick | `buildObservation` is a read-only projection; nothing mutates | source-verified |

## Gaps

### F-03 — capacity strip misattribution

`quoteWeeksFor` builds the 8-week strip by subtracting the **full** `booking.crewDays` from the booking's first `weekIndex` only (`observe-views.ts:8205-8236`, filter at `:8217`). A multi-week booking (e.g. startDay..endDay spanning two weeks) therefore overstates week-1 occupancy and omits week 2, while the `contractor.bookings[]` row already computes `crewDaysByWeek` correctly (`:8152-8170`) — and that per-week array is unused by the strip. The night settlement and booking gate spread crew-days per week (`hire-contractor.ts:135-146`; `coop-system.ts`), so the published strip can disagree with the gate. The same filter ignores `dueYearIndex` (`:8217`, `:8245`, `:8316`, `:8352`, ...), so a next-year booking is subtracted from this year's strip.

### F-04 — seed availability omitted from the daily observation

The prompt expects the observation to disclose "seed availability" for a booked plant hire. The observation has no seed-lot or per-crop seed-stock summary (`observe.ts`/`observe-views.ts` search); `storage` is storage-condition metadata and `pendingInputs` counts scheduled inputs. An agent must call `get_inventory` or attempt `plant_field` to learn it is short.

## Recovery guidance present

- Missing capacity → `CONTRACTOR_UNAVAILABLE` and `nextAvailableWeek`, plus `get_contractor_market`.
- Below quote → `VALIDATION_ERROR` with `quotedRatePerAcre`.
- No seed → `INSUFFICIENT_INVENTORY` with `order_input`.
- Cold soil → `COLD_SEEDBED_ZERO_YIELD` with `minGerminationTempC` and advice.
- Blocked planting → deferral notice naming `plant_field`; after 3 deferrals, 25% forfeiture notice.
