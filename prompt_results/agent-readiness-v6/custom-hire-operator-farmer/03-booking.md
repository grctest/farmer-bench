# 03 Booking

Stage tools: `quote_custom_job` → `accept_custom_job` (`M/A/E`); `post_custom_offer` + `record_ancillary_income` (`M/A/E`); `hire_contractor` (`M/A/E`, incl. `startDay`/`bookOnly`); `cancel_contractor_booking` (`M/A/E`).

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified**.

## Exposure and registration

| Tool | registry | phase | schema | availability |
|---|---|---|---|---|
| `quote_custom_job` | `tools/registry/market-channels.ts:1517` | `M/A/E` | generated fallback (`offer_id`/`id`; no `offerId` in provider schema, admitted through alias expansion) | none |
| `accept_custom_job` | `tools/registry/market-channels.ts:1533` | `M/A/E` | `schemaWithExtraArgs` (`:1539`) — adds `workOrderId`, `work_order_id`, `hours`, `completed`, `daysLate` over the generated fallback | none |
| `post_custom_offer` | `tools/registry/finance.ts:2860` | `M/A/E` | generated fallback (`offerId`, `rateCents`, `units`, `licenceRequired`, `licenceGranted`) | none |
| `record_ancillary_income` | `tools/registry/finance.ts:2928` | `M/A/E` | generated fallback (84 props, incl. `offerId`, `offFarmHours`, `wageCentsPerHour`, `workOrderId`, `machineId`, cost args) | none |
| `hire_contractor` | `tools/registry/machinery/hire-contractor.ts:234` | `M/A/E` | generated fallback (412 props) | `available: externalLaborAllowed` (`labour-management.ts:149`); also filtered in `availableToolsForState` (`registry.ts:1109`) and in the dispatcher (`EXTERNAL_LABOR_DISABLED`) |
| `cancel_contractor_booking` | `tools/registry/machinery.ts:2118` | `M/A/E` | generated fallback (32 props) | none |

`hire_contractor` availability depends only on `state.runConfig?.allowExternalLabor !== false`, so it is reachable in the default opening config.

## Booking trace

### A. Neighbour-offer booking — `quote_custom_job` → `accept_custom_job`

1. `quoteCustomJob` (`engine/custom-job-market.ts:458`) is read-only and reports `offer`, `ownerHours`, `accepted`, `buyerStanding`.
2. `acceptCustomJob` (`:498`) resolves the offer with `publishedCustomJobOffer`; a non-published or stale id returns `NO_OFFER` and mutates nothing.
3. Idempotency: `customJobsFor(state).acceptedOfferIds.includes(offerId)` → `ALREADY_ACCEPTED` with no mutation (per-offer, persisted on `extendedSystems.customJobMarket`).
4. Licence gate: `offer.licenceRequired` requires `custom_work_licence` on `programsState.applications` (`LICENCE_REQUIRED`).
5. Lateness is derived from the persisted deadline (`deadlineYearIndex * 365 + deadlineDay`) against `state.clock`; a caller `daysLate` can only add lateness, never remove it (`:533-537`). `completed` defaults true (`:538`).
6. A late/failed job whose client is not in `state.neighbours` returns `UNKNOWN_NEIGHBOUR`.
7. Owner hours: `customJobOwnerHours` (`:338`) is computed unconditionally from `units × hoursPerUnit + offFarmHours`; `ownerHourConflict(hours, 12)` → `CAPACITY_EXCEEDED`. A second projection against the shared day budget uses `ownerHoursForState` (`engine/scheduler/capacity.ts:562`) → `CAPACITY_EXCEEDED` with `projectedOwnerHours`.
8. Field-work gate: `FIELD_SERVICE_CONTRACTOR` (`:142`) maps `custom_tillage→till`, `custom_harvest→combine_harvest`, `custom_spraying→spraying`. For `combine_harvest`, the **operator's own target field** must have a `mature` standing crop (`NO_WORK_EVIDENCE` / `CROP_NOT_MATURE`). A field must exist (`NO_WORK_EVIDENCE`).
9. `customJobFieldEffect` (`:220`) calls `bookContractor` (`contractor-capacity.ts:382`) against the regional pool and either yields a work order or `CONTRACTOR_UNAVAILABLE` with `capacityPct`.
10. Posted offers (`source: 'posted_offer'`, service `custom_work`) require a caller-supplied `workOrderId` matching any `state.workOrders` row with `status === 'complete'` (`:662-672`); otherwise `NO_WORK_EVIDENCE`.
11. Settlement follows in `05-revenue.md`.

### B. Caller-authored offer path — `post_custom_offer` + `record_ancillary_income`

- `post_custom_offer` (`registry/finance.ts:2867`) validates `offerId` non-empty and `rateCents`/`units` positive safe integers — **caller-chosen terms** — and appends `custom_offer:<id>:<rate>:<units>:<licence>` to `programsState.applications`, capped at `MAX_CUSTOM_OFFERS_PER_YEAR = 8` (`engine/finance.ts:59`). Duplicate identical keys return `ALREADY_SETTLED`. `licenceGranted: true` grants `custom_work_licence` in the same call.
- `record_ancillary_income` re-reads the posted offer from state and refuses unknown ids (`NO_OFFER`), licence-required offers without the licence (`LICENCE_REQUIRED`), and custom work without `completedHarvestWorkEvidence` (`NO_WORK_EVIDENCE`, requires `order.operation === 'harvest'`, `status === 'complete'`, non-null `machineId` or `lastMachineId`, and progress evidence — `registry/finance.ts:202`). Wage-only calls (`offerId` absent, `offFarmHours > 0`, `wageCentsPerHour > 0`) bypass the offer and evidence gates entirely.

### C. Contractor capacity — `hire_contractor` and `cancel_contractor_booking`

- `hire_contractor` (`machinery/hire-contractor.ts:234`): requires a published `service`, a real `fieldId`, rejects `energyUse` fields, rejects tillage-system conflicts / untrafficable soil, checks the 8-week horizon, resolves the quote through `contractorWeekQuote` + `contractorAdjustedRemainingPct` + `contractorAvailableCrewDays`, and enforces the `externalLaborAllowed` gate. Immediate use applies a real field effect for harvest/spray/till/tiling; `plant`/`drill` immediate use is refused (`ENABLING_TOOL_REQUIRED`, enabling `plant_field`); `baling`/`hauling`/`trucking` are recorded-only. `startDay`/`bookOnly` writes a `contractor_booking` scheduled item with `contractorSpec` (boundary, grade, dates, rate) that settles at Night (`settleDueContractorBookings`, `engine/coop-system.ts:1208`, called from the Night labour pass `engine/labor-system.ts:582`).
- `cancel_contractor_booking` (`machinery.ts:2118`): requires an existing `contractor_booking` row (`UNKNOWN_BOOKING`), computes `cancellationPenaltyFromCostCents(lockedCost)` (`contractor-capacity.ts:535` → 25 %), settles through `settleBookingForfeiture` (`coop-system.ts:808`) which charges cash or posts an unpaid obligation and applies contractor standing `-3`. Cancellation is not idempotent-safe in a harmful sense: the row is removed, so a second call is `UNKNOWN_BOOKING`.
- Future bookings do settle (they are not dead): `settleDueContractorBookings` charges the locked cost once, applies the field effect, and removes the row; it defers unharvested/missing-enablement bookings with specific notices and retires them after 3 deferrals (`CONTRACTOR_BOOKING_EXPIRED`).

## Findings

- **F26-09 (High)** — posted-offer work evidence in `accept_custom_job` is weaker than `record_ancillary_income`: any `workOrder` with `status === 'complete'` backs a `custom_work` offer (`custom-job-market.ts:662-672`), with no `operation === 'harvest'` check, no machine binding, and no per-order consumption marker. One completed work order can back up to 8 caller-priced offers (`post_custom_offer`), each settled at the published cap. Two sale outlets for the same "custom work" income enforce different evidence gates.
- **F26-10 (Medium)** — `post_custom_offer` lets the agent author its own rate and unit count (`rateCents`, `units` positive safe integers); the neighbour-authoring rule that protects `publishedCustomJobOffers` is bypassed for `source: 'posted_offer'`. Caps bound the damage, but "caller cannot supply a rate/unit/client" is not true of this path.
- **F26-11 (Medium)** — the same `offerId` can be posted several times with different rate/units (only the full key `custom_offer:<id>:<rate>:<units>:<licence>` is deduplicated). `publishedCustomJobOffers` then emits duplicate ids and `publishedCustomJobOffer` returns the first match, so the agent can see two different quotes for one id.
- **F26-12 (Low)** — `accept_custom_job` will accept a `custom_work` offer whose `offerId` came from `post_custom_offer` but whose `completed` flag is caller-supplied; `completed: true` explicitly marks an incomplete job complete (no evidence ties it to elapsed work).

