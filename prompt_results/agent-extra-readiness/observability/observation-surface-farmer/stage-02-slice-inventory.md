# Stage 2 - Slice inventory

## Contract

`lat.md/tools.md#Observations`: `buildObservation` projects fields, herds,
owner capability, a 14-day payable/cash-runway view, work orders, alerts,
deadlines, notices, postings and the previous-day result into one `Observation`,
without leaking internal or operator-only state.

## Inventory

`src/farmbench/engine/observe.ts#Observation` (line 2256) declares the surface;
`buildObservation` (line 3336) returns it. Grouped by backing state:

| Observation field | Backing state / source | Notes |
| --- | --- | --- |
| `yearIndex/day/phase/tick/date` | `state.clock` | direct |
| `cashCents`, `finance` | `state.finance` + NAV | NAV via `terminalNavCents`, optional `navCents` override |
| `fields` | `state.fields` via `projectFieldBlocks` | adds per-field decision projections, zones, pest advisory |
| `herds` | `state.livestock` via `projectHerdBlocks` | adds `herdDecisionProjection` + `herdDetailView` |
| `apiary`, `ponds`, `poultryNextActions` | `state.apiary`, `aquaculture.ponds`, `poultryNextActions` | conditional but state-backed |
| `workOrders`, `workOrderIds`, `capacity` | `state.workOrders`, `capacityResourcesForState` | terminal orders filtered |
| `notices`, `noticeCount`, `noticesDropped`, `actionableNotices` | `state.notices` + cold-exposure comparators | capped, id-sorted (Stage 8 of the notice-cap audit) |
| `alerts` | ~40 `*Alerts` feeds + zone/wildlife/ops/health/... | sorted by severity then id |
| `deadlines` | obligations/scheduled (<=3d), `namedDeadlines` (<=60d), RMA cutoff | merged |
| `cashFlow` | `upcomingObligationItems(state, 14)` | payable wall |
| `pendingInputs` | `state.scheduled` kind `input_delivery` | paid, undelivered |
| `readiness.crew` / `readiness.herdCare` | `state.labour.workers`, `state.livestock` + `careStatus` | see Stage 3 |
| `owner` | `ownerStatusPayload` + `ownerHoursForState` + `orgChart` | capacity and hours |
| `storage`, `tmrMixing`, `lineage`, `rootHolding`/`rootLotQuality` (v6) | `state.inventory`, `state.structures` | storage is grain-oriented |
| `sales` | `buildSalesObservationSlices` | lots, positions, parked orders, auctions |
| `contractor` | `state.scheduled` contractor bookings + quote model | always present |
| `coop`, `info`, `marketReport`, `diversified`, `reputation`, `regulatorStanding` | matching `extendedSystems` seams | conditional |
| `lender`, `manureReadiness`, `carryover`, `farmPlan` | programs, compliance, work orders | conditional |
| `tax`, `protected`, `postharvest`, `transplants`, `valueAdded` | matching seams | conditional |
| `externalities` | community/neighbour/environmental quality | always present |
| `infrastructure`, `weather`, `climate` | machinery/structures/water/power, seeded weather, climate | see F-01 |
| `activity` | today's ledger postings and events, optional transcript | |
| `yesterday` | `previousDayResult` | morning only |
| `settlementBasis`, `advisoryProjection` | projection bookkeeping | see Stage 8 |
| `observability` | fidelity transform | only when not `full` |
| `rounds` | session budget | optional |
| `domains`, `capabilities` | `activeDomains` / `domainCapabilityMap` | see Stage 5 |

## Deliberate omissions

`FarmState` also carries `land.parcels`, full `inventory`, `market`,
`insurance`, `leases`, `water`, `options`, `negotiation`, `automation`,
`competitors`, `genetics`, `ecosystemMarkets`, `supplyShocks`, `sensors`,
`stripTrials`, `marketingPlan`, `forecasts`, `memory` and others. Most have a
dedicated read tool (`get_inventory`, `get_water_status`, `get_insurance_status`,
`get_lease_status`, `get_market_prices`, `get_options`, `get_memory`, ...), so
compactness is intentional, not a silent drop. The audit only counts an
omission as a defect when the observation is *misleading or incomplete for an
actionable decision* - see `findings-and-fixes.md`.

## What is broken or missing

- **F-01 (High):** the provider prompt path builds this projection without
  `options.seed`, so every weather-derived field degrades (defaults
  `tMinC: 10`, `tMaxC: 20`, `precipMm: 0`), `forecastOutlook`/`forecastBand`
  disappear, heat-dome arming is false, herd THI/wind-chill are omitted, and
  seed-dependent alert feeds fall back to `'farmbench'`. The same state read
  through `get_observation` (seed supplied) produces a different view.
- **F-04 (Medium):** `domains`/`capabilities` are a closed legacy list, not a
  state-derived inventory; active seams such as `coop` and `infoNetwork` have
  observation slices but no domain entry.
- **F-05 (Medium):** `buildObservationTail` computes and returns
  `speciesChoreView`, `labourComplianceView` and `labourReserveView`
  (`observe-views.ts:5166-5172`), but `buildObservation` never reads them and
  `Observation` has no field for them - dead projections on every build.

## Reconciliation with the prompt's suspected seam

The prompt suspected that readiness, `pendingInputs`, `cashFlow` and `domains`
never reach the observation. Readiness (Stage 3), `pendingInputs` and
`cashFlow` (Stage 4) are all present in `buildObservation`; only the domain
index is incomplete. The suspicion is recorded as **not reproduced** for the
first three.
