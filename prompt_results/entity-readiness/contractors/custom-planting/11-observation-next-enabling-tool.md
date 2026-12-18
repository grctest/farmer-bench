# Stage 11 - Observation and the next enabling tool

**Gate:** `buildObservation`/`runTick` disclose the 8-week quotes, booked share, remaining crew-days, booked week and field, locked cost, seed availability, soil temperature and whether external labour is allowed; the enabling rejection names `plant_field`; alerts point to the next action (rebook 9 weeks ahead, meet the quote, buy seed, wait for soil temperature, execute `plant_field`, or cancel and pay the penalty).

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 11.1 | Eight-week quotes are disclosed | Observation `quotes.plant.weeks` is 8 entries (`src/farmbench/engine/observe-views.ts:5644-5679`); `get_machinery_status`/`get_contractor_market` also publish 8 (`src/farmbench/tools/registry/machinery.ts:448-498, 659-670, 1946-1980`) | source-verified |
| 11.2 | Booked share and remaining crew-days are disclosed | Each week carries seeded `bookedCrewDays` plus own bookings, `remainingCapacityPct`, `quotedRateCents`, `availableCrewDays` (`observe-views.ts:5644-5679`) | source-verified |
| 11.3 | Booked week and field are disclosed | Booking rows carry `fieldId`, `weekIndex`, `crewDays`, `ratePerAcre`, `lockedCostCents`, `status: 'locked'`, `standStage`, `enablingTool`, `nextEnablingTool`, `remainingCapacityPct`, `cancellationPenaltyCents`, `enablingApplied` (`observe-views.ts:5466-5504`) | source-verified |
| 11.4 | Locked cost is disclosed | `lockedCostCents: item.amountCents` (`observe-views.ts:5487`) | source-verified |
| 11.5 | External labour is disclosed | Top-level `allowExternalLabor` (`src/farmbench/engine/observe.ts:2724, 4376`) | source-verified |
| 11.6 | Soil temperature is disclosed (field block, not contractor block) | `FieldObservation.soilTemperatureC` (`observe.ts:1067-1068`) | source-verified |
| 11.7 | Seed availability is only indirectly disclosed | Not in the contractor block; seed lots are inventory state (`get_inventory`) and `plant_field` returns `INSUFFICIENT_INVENTORY` with `order_input`. The input-market shortage alert is on `get_input_market`, not `buildObservation` | source-verified (partial) |
| 11.8 | The rejection names `plant_field` | `hire-contractor.ts:261-284`; booking alert and deadline `observe-alerts.ts:2943-2975, 546-572` | source-verified |
| 11.9 | Next-action hints exist for rebook/quote/seed/soil/cancel | Horizon refusal names `get_contractor_market` (`hire-contractor.ts:521-537`); below-quote returns `quotedRatePerAcre` (586-601); no-seed names `order_input`; cold soil carries advice (1451-1464); booking alert names `plant_field`/`cancel_contractor_booking`; `quotes.*.nextAction` is published (`observe-views.ts:5738-5807`) | source-verified |
| 11.10 | The booking `weekIndex` is recomputed from the mutable `dueDay` | `weekIndex = max(0, floor(((item.dueDay ?? 1) - 1) / 7))` (`observe-views.ts:5435`) although `contractorSpec.weekIndex` is persisted (`hire-contractor.ts:655-660`); Night deferrals advance `dueDay` (`coop-system.ts:1110-1114`) | source-verified (finding CP-07) |
| 11.11 | The booking row quotes the raw seeded rate, not the locked/adjusted one | `quotedRatePerAcre: contractorWeekQuote(seed, service, weekIndex).quotedRateCents` (`observe-views.ts:5478-5486`); the locked `ratePerAcreCents` is shown separately (5476) | source-verified (finding CP-07) |
| 11.12 | The `Observation` type omits most quote rows the builder emits | The declared block lists only `spraying`, `combineHarvest`, `till`, `drill` (`observe.ts:3289-3328`) while the builder returns `plant`, `hauling`, `tiling`, `baling`, `trucking` too (`observe-views.ts:5736-5808`) | source-verified (finding CP-14) |

## Full trace

- **Public tool / action / schema:** `get_observation` (phase `'*'`), `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `get_inventory`, `get_field_status`.
- **Registration / availability predicate:** `observeToolEntries`, `machineryToolEntries`.
- **Handler:** `buildObservation` (`observe.ts`), contractor projection `observe-views.ts:5429-5820`, alerts `observe-alerts.ts:2891-2976`.
- **Engine mutation:** none (read-only).
- **Scheduler / Night caller:** observation rebuilt per round; booking state advanced by the Night pass.
- **Persisted state / invariants:** reads `scheduled`, `reputation`, `fields`, `inventory`; no writes.
- **Observation / alert:** as above.
- **Ledger / NAV settlement:** reads NAV through the observation's finance block; no postings.
- **Exact source symbols:** `buildObservation`, `contractorBookingAlerts`, `tillBookingAlerts`, `scheduledDeadline`, `contractorMarketView`, `sharedMarketReport`, `Observation.contractor`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** Nearly all required disclosures exist: 8-week quotes for `plant`, booked share, remaining crew-days, field, locked cost, soil temperature, external-labour flag and `plant_field`/cancel next actions. Three defects weaken it: the booking row derives its week from the mutable `dueDay` and quotes the raw seeded rate (CP-07), the booked-share display folds reputation into bookings and cross-tool crew-day counts disagree (CP-08), and the declared `Observation` type omits the `plant` quote row that is actually emitted (CP-14). Seed availability is only indirect.
