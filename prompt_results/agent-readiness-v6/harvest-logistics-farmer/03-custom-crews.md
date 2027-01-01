# Stage 3 — Custom crews

Goal: compare the flat-fee `manage_harvest action=crew` logistics record with
the regional `hire_contractor` booking path: cash posting, overlap, year/horizon
bounds, capacity release, cancellation/expiry, and whether either path creates
executable field work.

Evidence: **source-verified**; runtime not re-probed.

## A. `manage_harvest action=crew` (flat-price custom crew)

### Schema and registration

- `registry/harvest-logistics.ts#harvestLogisticsToolEntries`, order 115.1,
  domain `field_work`, phase `M/A/E`, no prerequisite.
- Provider keys: `action`/`verb`, `crew_id`, `startDay`, `days`, `crop_id`,
  `acres` (all present in the module-evaluated `exportToolSchemas`).
- Handler: `crewId = stringArgAny(...)`, `startDay = numberArg(..., clock.day)`,
  `days = numberArg(..., 1)`, `cropId`, `acres = numberArg(..., 1)`. If `cropId`
  is non-empty it looks up `handHarvestLabourRequirementForCrop(cropId, acres)`.

### Trace

| Layer | Symbol | Behaviour |
|---|---|---|
| Engine | `engine/harvest-logistics.ts#bookCustomCrew` (line 119) | validates `startDay` integer, `clock.day <= startDay <= 365`, `days` integer >= 1 (no upper bound, no `startDay+days <= 365`, no year field); rejects >`MAX_CUSTOM_CREWS` (8); rejects overlap (`SLOT_FULL`) against every existing crew window regardless of crop/field; `bookedAcres = acres` if finite >0 else 1; `labourCostCents = requirement.costCentsPerAcre * bookedAcres`; `costCents = max(45000 * days, labourCostCents)`; rejects if cash < cost; posts `postLedgerEntry` debit `contractor_expense` / credit `cash`; appends `CustomCrewBooking`; sets `finance.cashCents = accountBalanceCents(ledger,'cash')` |
| Persisted record | `CustomCrewBooking` — `{id, crewId, startDay, days, costCents, cropId?, crewSize?, hoursPerAcre?, costCentsPerAcre?, bookedAcres?}` | **no `yearIndex`**, no `fieldId`, no consumption marker |
| Invariant | `state/invariants-extra.ts#assertHarvestLogisticsState` | unique ids, max 8, `days>=1`, `startDay` 1..365, `costCents>=0`, `bookedAcres>0`; does not validate year or consumption |
| Scheduler / Night caller | **none.** No Night pass reads or expires custom crews; the only consumers are the harvest gates (`tools/harvest-gates.ts#handHarvestCrewCovers`, `registry-work-order-harvest.ts`, `hire-contractor.ts` combine gate) | static presence check only |
| Executable field work? | **No direct work.** The booking creates no work order and moves no crop. It is a gate: `handHarvestCrewCovers(state, cropId, day, requiredCrew, requiredAcres)` returns true when `crew.cropId === cropId`, `crew.crewSize >= requiredCrew`, `crew.bookedAcres >= requiredAcres`, and `day ∈ [startDay, startDay + days)` | gate only |
| Ledger / NAV | immediate `contractor_expense` debit / `cash` credit once per call; no obligation, no receivable, no NAV asset | cost only |
| Standing | none (no `adjustReputation`) | n/a |

### Gate results

- **Exposed:** pass.
- **Reachable:** pass given cash; `cropId` optional (legacy booking then covers
  no hand harvest but still spends `45000 × days`).
- **Executed:** pass (cash + ledger + record).
- **Effective:** partial. It can release the hand-harvest gate for pumpkin /
  cut_flowers / sunflower_flowers at order-creation time. However:
  - coverage is **not** scoped to a field and is **not consumed** — the same
    paid crew gates any number of fields of that crop whose acres are ≤
    `bookedAcres`, on any day in the window, and the record has **no year**, so
    the same window matches the identical calendar days in every later year
    (`HL-04`);
  - the gate is enforced by the whole-field `createHarvestWorkOrder` path and
    by `harvestGateOutcome` (contractor path), but **not** by
    `createZonedHarvestWorkOrder` (the default opening field has two zones) and
    not at `activate_work_order`; `applyHarvestCompletion` never re-checks
    coverage, so the gate is bypassable (`HL-03`);
  - for `cut_flowers`, completion also prices cut labour separately, so the
    agent pays the crew **and** the cut-labour settlement for the same harvest
    (`HL-05`).
- **Observable and recoverable:** partial. Records show in `status`;
  `SELECT`-type failure codes (`SLOT_FULL`, `RECORD_CAP_EXCEEDED`,
  `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`) are specific, but there is no
  cancel/remove and no cap recovery (`HL-09`).
- **Settled and durable:** the immediate charge posts once; a second identical
  call is refused by the overlap check (so not double-booked for the same
  window), but a new non-overlapping call charges again. Records persist and
  leak across year rollover.
- **Repeatable and economical:** the 8-record cap is permanent; one booking can
  gate unlimited fields; overall the crew is a cost with no yield side.

## B. `hire_contractor` (regional contractor market)

### Schema and registration

- Entry 72 in `registry/machinery.ts#machineryToolEntries`
  (`tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`),
  domain `machinery`, phase `M/A/E`, `available: externalLaborAllowed`.
- Provider surface is the domain-wide migration union (many unrelated keys);
  the handler reads `service`/`operation`, `field_id`/`fieldId`, `acres`,
  `startDay`/`start_day`, `endDay`/`end_day`, `bookOnly`/`book_only`,
  `rateCentsPerAcre`/`rate`, `cancellationPct`/`cancellation_pct`, `cropId`,
  `headerId`, `productId`, `rateLPerAcre`, etc.
- `get_contractor_market` is entry 71.9 (`phase: '*'`); `cancel_contractor_booking`
  is entry 72.5.

### Immediate path (no `startDay` / `bookOnly`)

- `service` must be one of `combine_harvest, spraying, hauling, tiling, baling,
  trucking, till, plant, drill`; field must exist; `acres` is a whole integer
  ≤ field.acres but the whole field's `field.acres` is used for settlement;
  `crewDays = max(1, ceil(acres/10))`; `bookContractor` checks seeded pool and
  the farm's own bookings; `ratePerAcre` is the market quote (caller offer is
  rejected if below quote and otherwise echoed as ignored); cash is checked
  before any effect; posts one `contractor_expense` (or `structures` for
  tiling) debit / `cash` credit.
- Real field effects: `combine_harvest` runs `harvestGateOutcome` (traffic,
  window, frost, hand-labour) then `applyCropWorkOrderCompletion` on a synthetic
  complete order; `spraying` runs the shared label gates and
  `applySprayWorkOrder`; `tiling` runs `contractorTileInstallEffect`; `till`
  runs `applyFieldOperationCompletion`. `hauling`, `trucking`, `baling` are
  recorded-only (return `nextEnablingTool`, no grain movement). `plant`/`drill`
  immediate is refused with `ENABLING_TOOL_REQUIRED`.
- A successful hire records a marker in `programsState.funds['hire_contractor_crew:<year>:<week>:<service>']`
  so the same week's capacity is consumed (`bookedCrewDaysForWeek` reads it).
- Adds an immediate `adjustReputation(contractor, +2, 'contractor job honoured')`.

### Booked path (`startDay` or `bookOnly`)

- Requires future `startDay` (not today, 1..365), `endDay` in `startDay..365`,
  rejects overlapping same-field/same-service booking (`WINDOW_OVERLAP`),
  rejects non-25% `cancellationPct`, caps at `FOUNDATION_BOUNDS.maxContractorTerms`
  (32), rejects beyond the 8-week horizon, and checks `contractorAvailableCrewDays`
  for every week the window spans (multi-week spread).
- `bookContractor` uses the seeded weekly pool (`contractorPoolCrewDays`,
  `contractorBookedShare`), reputation-adjusted remaining capacity
  (`contractorAdjustedRemainingPct` → `reputationAdjustedContractorCapacityPct`),
  but charges `contractorQuotedRateCents(base, quote.remainingCapacityPct)`
  (market only — reputation changes priority, never price).
- No cash at hire time. Persists a `ScheduledItemState` (`kind: 'contractor_booking'`,
  `dueDay`, `dueYearIndex`, `amountCents = ratePerAcre × acres`, `quantity = crewDays`,
  `supplierId = fieldId`, `effectKind`, `contractorSpec`). While pending it is
  counted as an obligation by `scoring.ts#outstandingObligationsCents` (so NAV
  is not overstated).
- **Night settlement:** `labor-system.ts#runNightDomainPasses` calls
  `coop-system.ts#settleDueContractorBookings` (hired path passes
  `crops` + `grainHandling`; the owner-only path passes `crops` only, so
  `grainHandling` is undefined there — harvest completion tolerates the
  optional argument). For each due item:
  - stale (>7 days) or cash-short after 3 deferrals → `settleBookingForfeiture`
    (25% forfeiture, −3 contractor standing, notice `CONTRACTOR_BOOKING_EXPIRED`);
  - missed written window → forfeiture (`CONTRACTOR_BOOKING_WINDOW_MISSED`);
  - cash short with <3 deferrals → defer one day (`CONTRACTOR_BOOKING_DEFERRED`);
  - `combine_harvest`: defers if field missing / not mature / no crops catalog
    or the effect throws; otherwise `contractorBookingFieldEffect` →
    `applyCropWorkOrderCompletion`;
  - `spraying`: requires a bound `spray_field` application (by bookingId) else
    forfeits; the field dose was already applied by `spray_field`, Night only
    charges;
  - `plant`/`drill`: require a bound `plant_field` application, else defer
    (up to 3) then forfeit;
  - `tiling`: installs tiles before charging (effect applied only then);
  - `till`: applies `applyFieldOperationCompletion` (idempotent by order id);
  - `hauling`/`trucking`/`baling`: recorded-only — charge only, no grain move;
  - on success posts `contractor_expense` (or `structures`) / `cash` **once**
    (guard: `NOTICE-CONTRACTOR-BOOKING-<id>`), removes the item from
    `scheduled`, and `adjustReputation(contractor, +2, 'contractor booking honoured')`.
- **Cancellation:** `cancel_contractor_booking` (entry 72.5) → `settleBookingForfeiture`
  charges 25% of `amountCents` (cash or an uncovered `accounts_payable`
  obligation if short), −3 contractor standing, removes the item. Unknown id →
  `UNKNOWN_BOOKING`.
- **Capacity release:** because `bookedCrewDaysForWeek` derives from
  `state.scheduled`, removing/cancelling/settling a booking frees the week for
  that service. Immediate hires are consumed via the `programsState.funds`
  marker (never cleared, by design for that week).

### Gate results

- **Exposed:** pass (one entry; gate by `externalLaborAllowed`; also refused when
  the run config disables external labour).
- **Reachable:** pass for immediate work; booked path requires a future day
  within the 8-week horizon and available crew-days.
- **Executed:** pass — real field effects for harvest/spray/till/tiling and
  Night settlement for booked windows; `spraying`/`plant`/`drill`/harvest
  correctly require the enabling tool state first.
- **Effective:** pass for regional capacity, cash, onboarding; partial for the
  hand-harvest gate (bypass at activation, HL-03) and for the display parity of
  the quoted rate (HL-07).
- **Observable and recoverable:** pass — market readout, `nextAvailableWeek`,
  refusals with enabling tools, deferral notices, expiry notices, cancellation
  path.
- **Settled and durable:** pass — one balanced ledger posting per booking,
  obligation counted in NAV until settled, `once` guards on the notice id,
  task-level capacity markers; no double charge between immediate and booked
  paths (they are mutually exclusive per call).
- **Repeatable and economical:** the market has a physical weekly pool; the same
  window cannot be double-booked; `bookCustomCrew` and `hire_contractor` are
  independent systems with no overlap check between them (see stage 6).

## Evidence matrix

| Question | `manage_harvest action=crew` | `hire_contractor` |
|---|---|---|
| Registry / phase / visibility | pass (`M/A/E`) | pass (`M/A/E`, `available: externalLaborAllowed`) |
| Cash at call | immediate `contractor_expense`/`cash` | immediate for no-`startDay`; deferred for booked |
| Night settlement | none | `settleDueContractorBookings` in `runNightDomainPasses` |
| Date/year bounds | `day <= startDay <= 365`; no year field; `days` unbounded | `startDay` 1..365, `endDay` in range, `dueYearIndex` explicit, 8-week horizon |
| Overlap prevention | `SLOT_FULL` (all crews, global) | `WINDOW_OVERLAP` (same field + same service, absolute days) |
| Capacity release | n/a | item removed on settle/cancel/expire |
| Cancellation / expiry | **none** | 25% forfeiture + −3 standing via `cancel_contractor_booking`; expiry by 7-day/window/deferral rules |
| Makes real field work | no — gate only | yes (immediate effects; Night settlement for booked) |
| Reputation | none | +2 honoured / −3 cancelled or expired |
| Duplicate-charge guard | overlap check only | `NOTICE-CONTRACTOR-BOOKING-<id>` + item removal + `once` ledger keys |

## Stage verdict

**Partially functional.** `hire_contractor` is a live, settled harvest path with
real effects and capacity. `manage_harvest action=crew` is a paid gate with no
year scoping/consumption, an activation bypass, and a simulation double-charge
on cut flowers. Findings: **HL-03, HL-04, HL-05 (High)**; **HL-07, HL-08
(Medium)**; **HL-09, HL-10 (Medium/Low)**.

---

## Implementation update (2026-12-31)

This stage's verdict is the pre-remediation record. Current state: the zoned and activation paths enforce the hand-harvest crew gate (HL-03); crew bookings are year-scoped, cannot cross the crop-year boundary, and are consumed by the harvest they cover (HL-04); a cut-flower crew replaces the per-cut labour settlement (HL-05); `manage_harvest action=crew` obeys `externalLaborAllowed` (HL-08); and the contractor market quote equals the charged rate (HL-07). Covered by `tests/unit/v6-harvest-logistics-farmer.test.ts`.
