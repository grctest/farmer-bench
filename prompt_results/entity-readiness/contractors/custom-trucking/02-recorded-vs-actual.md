# Stage 2 — What it actually does versus what it only records

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does a `trucking` hire change only crew-day bookings and the expense ledger, with no hidden grain, inventory, receivable or field effect, and does every observation point at the real delivery path?

**Stage result: Pass (honest recorded-only) with one Low finding.** The hire is recorded-only on both the immediate and booked paths; no caller moves grain, inventory or field state on a trucking booking. The immediate path does require and echo a real lot and bushel count without reserving or consuming them (TRK-L5).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| `trucking` is in the recorded-only set | source-verified | `hire-contractor.ts#RECORDED_ONLY_CONTRACTOR_SERVICES` (lines 68-72) | Pass |
| A booked trucking hire persists `effectKind: 'recorded_only'` | source-verified | `hireContractorToolEntry` booking item (lines 628, 641-673) | Pass |
| Night settlement posts only cost and standing for a recorded-only booking | source-verified | `coop-system.ts#contractorBookingFieldEffect` (lines 982-1000: early return); `#settleDueContractorBookings` (lines 1393-1454) | Pass |
| No hidden caller moves grain on a trucking booking | source-verified | `contractorBookingFieldEffect` returns `state`; settlement has no inventory write; `hireContractorToolEntry` has no `consumeInventoryQuantity`/lot mutation | Pass |
| Immediate trucking keeps the named lot in inventory and mints no elevator lot/ticket | source-verified | `hireContractorToolEntry` (lines 802-845 read-only lot checks, 1211-1303 no inventory write); committed-artifact test `tests/contractor-hire-recorded-only.test.ts` (lines 143-175) asserts the same | Pass |
| The response says recorded-only and names the real next tool | source-verified | `hireContractorToolEntry` (lines 1288-1294); `contractor-capacity.ts#CONTRACTOR_SERVICE_ENABLING_TOOL.trucking = 'haul_load'` (line 66) | Pass |
| Observation discloses recorded-only bookings | source-verified | `observe-views.ts#buildObservationTail` (lines 5445-5452); `workforce.ts#recordedOnlyContractorBookingsForState` (lines 1326-1344); `tools/registry/labor.ts` (lines 2122-2126) | Pass |
| Settlement notice says no grain moved and names the delivery tools | source-verified | `coop-system.ts` (lines 1410-1413, 1446) | Pass |
| The hire is distinct from elevator `scheduleHaul` | source-verified | `tools/registry/logistics.ts#scheduleHaulBooking` (lines 593-787), `#haul_load` (943-1293); no shared state with `contractor_booking` | Pass |
| `trucking` is behaviourally distinct from `hauling` | source-verified | Both recorded-only with operation `haul` and enabling tool `haul_load`; differ only in `BASE_RATE_CENTS` (900 vs 700) and `BASE_POOL_CREW_DAYS` (50 vs 60) | Pass (two price points of one behaviour) |
| Immediate trucking reserves the named lot/bushels | source-verified | `hireContractorToolEntry` reads `state.inventory` but neither reserves nor consumes (lines 802-845, 1295-1303) | Fail (TRK-L5) |

## Full trace

- **Public tool/action and schema.** `hire_contractor` phase `M/A/E`, action `hire_contractor`; immediate form (`startDay` absent) and booked form (`startDay` or `bookOnly`). Trucking accepts `fieldId`, `acres`, `lotId`/`lot_id`, `bushels`/`qty`/`quantity`, `dest`/`destination`, `machine_id`, `operator_id`, `rateCentsPerAcre`/`rate`, `bookOnly`, `startDay`, `endDay`, `boundaryId`, `grade`, `cancellationPct`.
- **Registration and availability predicate.** One `hire_contractor` entry (order 72) in `machineryToolEntries`; `available: externalLaborAllowed` plus the registry special case; dispatcher refuses it under `EXTERNAL_LABOR_DISABLED`.
- **Handler.** `hireContractorToolEntry.tool.invoke` (`hire-contractor.ts` lines 209-1316).
- **Engine mutation.** Immediate path: `postLedgerEntry` (`contractor_expense` debit / `cash` credit, or `structures` for tiling) at `ratePerAcre × acres` (lines 1211-1223); one completed `haul` work order with `machineId: null`, `operatorId: null`, no `effectData` (lines 1232-1260); `adjustReputation(COUNTERPARTY.contractor, +2)` (lines 1262-1276). Booked path: appends one `ScheduledItemState` of kind `contractor_booking` with `amountCents = lockedCostCents`, `quantity = crewDays`, `unit: 'crew-days'`, `effectKind: 'recorded_only'` (lines 641-678).
- **Scheduler/Night caller.** Night settlement is `labor-system.ts#runNightDomainPasses` (line 550) → `coop-system.ts#settleDueContractorBookings`; the scheduler never binds a contractor booking as work. Immediate hire is synchronous in the handler.
- **Persisted state and invariants.** The booking persists `service`, `fieldId`, `weekIndex`, `crewDays`, `acres`, `startDay`/`endDay`, `ratePerAcreCents`, `effectKind`; validated shallowly by `state/invariants-extra.ts#assertScheduledItems` (lines 755-775). No inventory or field state changes.
- **Observation/alert.** Response `recordedOnly`, `nextEnablingTool`, `recordedLotId`, `recordedBushels`, `dest`, `distanceKmBasis`, `distanceChargeCount: 1`, `fuelCents: 0`, `wearHours: 0`, `machineId: null`; notice `CONTRACTOR_BOOKING_SETTLED` with the recorded-only sentence; booking alert fields in `buildObservationTail`.
- **Ledger/NAV settlement.** Immediate: one balanced posting now. Booked: one balanced posting at due-day Night (`contractor_expense`/cash), NAV carried the locked cost as an obligation in between (`scoring.ts#outstandingObligationsCents`, lines 1565-1575).
- **Exact source symbols.** `RECORDED_ONLY_CONTRACTOR_SERVICES`, `hireContractorToolEntry`, `contractorBookingFieldEffect`, `settleDueContractorBookings`, `recordedOnlyContractorBookingsForState`, `outstandingObligationsCents`.
- **Evidence class.** source-verified; one committed-artifact corroboration (test file, not current-status proof). No runtime probe.

## Stage findings

- **TRK-L5 (Low)** — immediate trucking requires a real lot and covered bushels but neither reserves nor consumes them, and echoes `recordedLotId`/`recordedBushels` (see [findings-and-fixes.md](findings-and-fixes.md#trk-l5)).

## Stage verdict

Recorded-only is implemented honestly and disclosed on every surface. The hire is not a delivery and cannot be mistaken for one by the engine; only the immediate path's lot/bushel echo is ambiguous to a reader.
