# Stage 11 - Observation and the next enabling tool

**Gate (Observable/Recoverable):** `buildObservation` and `runTick` disclose the 8-week quotes, booked share, remaining crew-days, the booked week and field, the locked cost, the maturity of the stand and whether external labour is allowed; alerts name the exact gate that closed; the agent can see the next step (wait, rebook, raise the offer, switch to an owned combine, accept the penalty).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| 8-week combine quotes | `contractor.quotes.combineHarvest.weeks` length 8, `peakWeek: 30`, `nextWeekWithCapacity`, `nextAction: 'hire_contractor'` (`observe-views.ts:5570-5607`, `:5745-5752`) | source-verified |
| Booked share and remaining | Each week row carries `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents` (`observe-views.ts:5524-5540`) | source-verified |
| Booked week and field | Booking rows carry `weekIndex`, `fieldId`, `dueDay`, `dueYearIndex` (`observe-views.ts:5466-5474`) | source-verified |
| Locked cost | `lockedCostCents: item.amountCents` (`observe-views.ts:5487`) | source-verified |
| Maturity state | `standStage` (`observe-views.ts:5436-5438`, `:5488`) | source-verified |
| External labour allowed | Top-level `allowExternalLabor` (`observe.ts:4376`); not repeated in the contractor slice | source-verified |
| Score and band | `contractorScore`, `contractorBand`, `contractorAllocationFactor` (`observe-views.ts:5809-5811`) | source-verified |
| Refusal alerts name the gate | `CROP_NOT_MATURE` data includes `enablingTool: 'advance_one_day'`; `CONTRACTOR_UNAVAILABLE` notices point at `get_contractor_market` (`hire-contractor.ts:558-579`, `:726-747`, `:846-860`); `NOTICE_TOOL_BY_CODE` maps them (`observe-alerts.ts`) | source-verified |
| **No combine-harvest booking alert** | `tillBookingAlerts` covers only `till` (`observe-alerts.ts:2895-2930`); `contractorBookingAlerts` covers `baling`, `plant`, `drill` (`:2932-2990`) | source-verified |
| **Booking quote disagrees with remaining** | `quotedRatePerAcre` is the seeded-only quote while `remainingCapacityPct` is standing/booked-adjusted (`observe-views.ts:5454-5495`) | source-verified |
| **Booked share display is distorted** | `contractorMarketView` `bookedCrewDays = round(pool*(1-adjusted/100))`, where `adjusted` includes standing (`machinery.ts:472-488`) | source-verified |
| Next-step coverage | Wait: `advance_one_day`; rebook: `get_contractor_market` / `hire_contractor`; raise offer: `quotedRatePerAcre` (but see above); switch to owned combine: not named by the contractor refusal; accept penalty: `cancel_contractor_booking` in booking alerts | source-verified |
| Week attribution for multi-week bookings | Observation attributes the whole `crewDays` to the due-day week (`observe-views.ts:5435`, `:5518-5523`) while the booking gate splits across `startDay..endDay` (`hire-contractor.ts:131-138`) | source-verified |

## Trace

- **Tool/schema:** `buildObservation`, `get_machinery_status`, `get_contractor_market`, `get_shared_market`.
- **Registration/availability predicate:** read tools phase `'*'`.
- **Handler:** `buildObservation` -> `tailViews` -> `observe-views` contractor slice.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** notices emitted by the hire and settlement paths.
- **Persisted state/invariants:** notices and bookings are state-derived.
- **Observation:** `Observation.contractor`, `Observation.allowExternalLabor`, alerts/deadlines/notices.
- **Ledger/NAV settlement:** n/a.
- **Exact source symbols:** `buildObservation`, `contractorBookings`, `harvestWeeks`, `contractorWeekQuote`, `contractorAdjustedRemainingPct`, `tillBookingAlerts`, `contractorBookingAlerts`.
- **Evidence class:** source-verified.

## Assessment

Partial. The contractor slice is substantial: quotes, booking terms, maturity, capacity, standing and next action are visible, and the core refusals name a gate and an enabling tool. Gaps remain: there is no combine-harvest booking alert (CCH-M8), the booking's quoted rate contradicts its adjusted remaining capacity (CCH-M2), the market readout's booked figure is standing-distorted (CCH-M4), a multi-week booking is attributed to one week in observation (CCH-L6), and the week-30 window is invisible more than 8 weeks out (CCH-L1). A "switch to an owned combine" fallback is not part of any contractor refusal.
