# Stage 11 — Observation and the next enabling tool

**Question:** do `buildObservation` and the tick disclose the quote strip, booked share, remaining crew-days, booked week/field, locked cost, field drainage/trafficability, blowout/outlet state and the external-labour policy, and do alerts name the next action?

**Verdict: Partial. Every category is present somewhere, but the published remaining crew-days can overstate the bookable pool (TDI-M2), there is no tiling-specific booking alert, and one drainage readout names the wrong enabling tool (TDI-L5).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| 8-week quotes disclosed | `observe-views.ts` tiling strip line 5784 (`quoteWeeksFor('tiling', ...)`); `machinery.ts#contractorMarketView`; `get_machinery_status`/`get_contractor_market` | source-verified | Pass |
| Booked share disclosed | quote rows carry `bookedCrewDays` and `seededBookedCrewDays` | source-verified | Pass |
| Remaining crew-days disclosed | quote rows `availableCrewDays` | source-verified | Pass but overstated at trusted standing (TDI-M2) |
| Booked week and field | `observation.contractor.bookings[].weekIndex/fieldId/service` | source-verified | Pass |
| Locked cost | `bookings[].lockedCostCents/amountCents` | source-verified | Pass |
| Field drainage state | `fields[].tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletControl`, `outletBlocked`, `pondDepthMm`, `trafficabilityReason` | source-verified | Pass |
| Blowout state | `fields[].tileBlowout`; `get_drainage_status.blowoutProbability` | source-verified | Pass |
| Outlet state | `fields[].outletBlocked/outletControl`; `get_drainage_status.outlet*`; `manage_water_ops status.outlets` | source-verified | Pass |
| External-labour policy disclosed | `observe.ts` `allowExternalLabor: externalLaborAllowed(state)` (line 4376) | source-verified | Pass |
| Tick discloses drainage work | `DRAINAGE_NIGHT` notice when tile removed surplus water (`agronomy-field-weather.ts` lines 330–349) | source-verified | Pass |
| Alerts name the next action | `TILE_BLOWOUT` alert → `repair_tile`; `CONTRACTOR_UNAVAILABLE/FORFEITED/SETTLED` → `get_contractor_market`; WFPS alert → `get_drainage_risk` | source-verified | Pass |
| A pending tiling booking has an alert | `tillBookingAlerts` filters `productId === 'till'`; `contractorBookingAlerts` covers `baling`, `plant`, `drill` | source-verified | **Fail (no tiling alert)** |
| Drainage status names the correct enabling tool | `infrastructure.ts` line 1033 returns `'manage_water'` (the livestock-water tool) for a healthy tiled field; the outlet tools are on `manage_water_ops` | source-verified | **Fail — TDI-L5** |
| Observation next-week hint is bookable | `observe-views.ts` `tilingNext = nextWeekWithCapacityFor(tilingWeeks, 0, 1, { contractorScore })` ignores this farm's own bookings and the physical cap | source-verified | **Fail at trusted standing / booked weeks (TDI-M2)** |

## Full trace

1. **Observation.** `buildObservation` assembles `contractor` from persisted state: all `contractor_booking` items (id, service, field, week, crew days, rate, locked cost, penalty, remaining capacity, enabling tool), per-service 8-week quote strips, score/band/allocation factor, and `bookingsRemainingCapacityPct` (minimum remaining over bookings, or 100). Fields carry the drainage block. `allowExternalLabor` is top-level.
2. **Read tools.** `get_machinery_status` publishes an 8-week strip for every service (tiling included) plus the nested `weeks`; `get_contractor_market` publishes the same view with `contractorScore` and `cancellationPct`; `get_shared_market` publishes the current week per service and `contractorSource`; `get_drainage_status` publishes per-field tile/outlet/blowout state and today's blowout probability.
3. **Alerts/notices.** Tile blowout: `TILE_BLOWOUT` notice + high-severity alert with `repair_tile`. Booking events: `CONTRACTOR_BOOKING_SETTLED/FORFEITED/EXPIRED/WINDOW_MISSED` notices, mapped to `get_contractor_market`. Contractor refusals: `CONTRACTOR_UNAVAILABLE` notice mapped to `get_contractor_market`. No alert lists a pending tiling booking's week/penalty (the observation does).
4. **Recovery actions named:** book another week (`get_contractor_market`), repair blowout (`repair_tile`), service outlet (`manage_water_ops`), cancel (`cancel_contractor_booking`), unblock/drain (`manage_water_ops`). The `get_drainage_status` hint points at `manage_water` for the last one, which is the wrong tool.

## Stage findings

- **TDI-M2 (Medium):** the next-week/available crew-day hints are not capped at physical free days and the observation strip ignores the farm's own bookings.
- **TDI-L5 (Low):** wrong enabling tool on the drainage status readout.
- Low: no tiling-specific booking alert (observation still discloses the booking).
