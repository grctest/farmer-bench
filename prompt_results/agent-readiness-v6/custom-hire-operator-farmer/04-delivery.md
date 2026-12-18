# Stage 4 — Delivery (what actually executes)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the operator who has booked work and now expects field effects, machine/fuel/wear postings and timeliness to settle. This stage separates three things that look alike at booking time: immediate `hire_contractor` (executes now), future `hire_contractor` bookings (`startDay`/`bookOnly`, execute at Night when due), and `accept_custom_job` (settles revenue now; may or may not create a production order).

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | All entries registered once. |
| Reachable | **Pass** | Immediate and future hire paths reachable; accept reachable. |
| Executed | **Fail** for `accept_custom_job`; **Pass** for `hire_contractor` | Accept's field-effect helper cannot bind any field; hire applies real effects. |
| Effective | **Fail** for accept; **Pass with caveats** for hire | Accepted jobs change cash but not fields, machines, fuel or wear. |
| Observable / recoverable | **Partial** | Refusal and settlement notices exist; accepted jobs have no delivery readout or recovery path. |
| Settled / durable | **Partial** | Cash posts once per offer id; no production settlement on the sell side. |
| Repeatable / economical | **Fail** on neighbour demand; see Stage 7. |

## Evidence matrix

| Path | Public tool/action | Handler → engine mutation | Qualified resource | Machine / fuel / wear posting | Timeliness | Night caller | Persisted state | Observation | Ledger/NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Sell neighbour job | `accept_custom_job` | `acceptCustomJob` → `customJobStanding`, `customJobFieldEffect` (never binds) | None: synthetic `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'` even if reached | None. No fuel, wear, labour or contractor cost is posted. | `daysLate`/`completed` are caller values; offer deadline never read. | None. | `customJobMarket` accepted/settled rows. | Not shown after acceptance. | cash/custom_work + losses/cash (double liability). | `custom-job-market.ts#acceptCustomJob` (325–543); `#customJobFieldEffect` (133–198); `#FIELD_SERVICE_CONTRACTOR` (99–103). | source-verified |
| Sell posted job | `record_ancillary_income` | Inline handler → `completedHarvestWorkEvidence`, cap seam, ledger. | Requires a completed harvest work order bound to a machine; does not create one. | Caller-declared `fuel/labor/wear/travel` are posted as costs; nothing derives them. | `daysLate`/`completed` caller values. | None. | `ancillary` cap state, completion marker, reputation. | `customHire` cap slice. | Balanced net posting. | `finance.ts#record_ancillary_income`; `#completedHarvestWorkEvidence`; `finance.ts registry` (2758–3235). | source-verified |
| Buy capacity now | `hire_contractor` | `hireContractorToolEntry` → `applyCropWorkOrderCompletion` / `applySprayWorkOrder` / `contractorTileInstallEffect` / `applyFieldOperationCompletion`. | Contractor crew quoted from the regional pool; own machine not worn. | No machine wear/fuel on owned kit (documented); crew cost is the cash posting. | Immediate. | None needed. | Completed contractor work order, field state, ledger. | Result data names effect. | `contractor_expense` (or `structures`) / cash. | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`; `coop-system.ts#contractorTileInstallEffect` (901). | source-verified |
| Buy capacity later | `hire_contractor` with `startDay`/`bookOnly` | Appends `contractor_booking`; `settleDueContractorBookings` applies the effect and charges at Night. | Contractor crew, field must be ready; harvest defers if not mature; spray/plant need the bound enabling order. | No owned-machine wear; crew cost posted at settlement. | Window end (`endDay`) enforced at Night with 25% forfeiture; three deferrals then forfeiture. | `engine/labor-system.ts#runNightDomainPasses` (line 520) → `settleDueContractorBookings` (line 550), itself called at line 1174 in the Night pass. | `scheduled` booking + written spec; deferral counters. | `CONTRACTOR_BOOKING_*` notices. | `contractor_expense` (or `structures`) / cash. | `engine/coop-system.ts#settleDueContractorBookings` (1138), `#contractorBookingFieldEffect` (982), `#contractorBookingWorkOrder` (854). | source-verified |

## Complete trace

### `accept_custom_job`

- **Exposed.** One entry, order 78.6, `markets`, `M/A/E`, generated schema.
- **Reachable.** Any phase M/A/E, no prerequisites.
- **Executed.** `acceptCustomJob` runs and posts cash. The only production-order branch is `customJobFieldEffect`, reached only when `completedCleanly`.
- **Field binding (F26-01 resolved, deeper defect remains).** `FIELD_SERVICE_CONTRACTOR` (lines 99–103) now keeps the ordered service mapping (`custom_harvest → combine_harvest`, `custom_tillage → till`, `custom_spraying → spraying`) rather than replacing every service with `till`; this resolves F26-01 as stated. But line 145–148 still resolves the field with `state.fields.find(candidate => candidate.id === offer.clientId || candidate.parcelId === offer.clientId)`. `offer.clientId` is `neighbour:<id>` in both offer sources; field ids are `F-###` and parcel ids are catalog parcel ids (opening: `F-001`, `home_place_40`). The predicate is unsatisfiable for every offer and every field, so the function returns `{state, workOrderId: null, capacityPct: null}`.
- **Even if it bound.** `contractorBookingWorkOrder` (coop-system.ts 854–894) maps `combine_harvest → harvest` and `spraying → spray` with no `effectData`; `applyFieldOperationCompletion` (crop-operations.ts 1656–1665) returns the state unchanged for every operation outside construct/haul/repair/forage/till/mulch/roll/weed/stone_pick/bale_straw. So harvest and spray would still deliver no field effect; only till would.
- **Capacity.** The helper calls `bookContractor` with `seed: 'farmbench'` (not the run seed) and no `bookedCrewDaysForWeek`, then discards the booking. The constructed `ScheduledItemState` (`CJ-<offerId>`) is never appended to `state.scheduled`. No cash is posted for the crew.
- **Timeliness.** `acceptCustomJob` never reads `offer.deadlineDay`/`deadlineYearIndex`. Lateness exists only if the caller passes `daysLate > 0`.
- **Settlement.** Ledger posts net revenue and a separate liability cash credit (Stage 5). `customJobMarket` rows persist and are validated by `assertExtendedSystemsState`.
- **Observable/recoverable.** After acceptance, `quote_custom_job` reports `accepted: true`; observation shows nothing; there is no cancel/refund path.

### `hire_contractor`

- **Immediate.** Validates service, field, trafficability/tillage/energy/enterprise gates, capacity, rate, cash. For harvest it requires a mature stand and a crop-scoped header; it synthesises a completed order and calls `applyCropWorkOrderCompletion`. For spray it consumes real product inventory and applies label checks. For till/tiling it applies the field/drainage effect. Then it posts the contractor cost and a completed contractor work order, and moves contractor reputation +2.
- **Immediate capacity.** `bookContractor` is consulted with `bookedCrewDaysForWeek(state, service, week)` (hire-contractor.ts 716–725), which counts only `contractor_booking` scheduled items. An immediate hire appends no such item, so repeated immediate hires in one week are each checked against the pristine pool.
- **Future.** The tool appends a `contractor_booking` item with locked cost and spec, rejects a same-day start, overlapping windows for the same field/service, over-horizon weeks and caller cancellation terms other than 25%. At Night, `settleDueContractorBookings` charges the locked cost, applies the field effect, or defers/forfeits (stale >7 days or past 3 deferrals → 25% forfeiture and −3 contractor standing).
- **Timeliness.** Window end (`endDay`) enforced at Night with 25% forfeiture; harvest defers while immature without incrementing the deferral counter, so it can defer daily until the window-miss check.
- **Observation.** `CONTRACTOR_BOOKING_SETTLED/DEFERRED/EXPIRED/WINDOW_MISSED` notices and `get_contractor_market`.

## Findings

- **CH-01** (Critical) — the sell-side delivery helper has no reachable field binding and no delivery/cost settlement.
- **CH-05** (High) — immediate capacity not persisted; fixed seed in the custom-job capacity quote.
- **CH-06** (High) — no repeatable neighbour delivery cycle.
- **CH-12** (Medium) — shop repair completion does not resume paused orders the way direct repair does.
