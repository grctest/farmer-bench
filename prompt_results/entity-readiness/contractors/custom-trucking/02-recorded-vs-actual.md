# Stage 02 — What it actually does versus what it only records

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

A trucking hire must book crew-days and a locked cost. It must **not** move
grain, draw inventory, create a receivable, change field/bin state, wear an
owned truck or bypass CDL/axle rules. Grain moves only through the delivery
tools (`schedule_delivery` / `scheduleHaul` / `haul_load` / `sell_spot`).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Recorded-only set contains trucking | `RECORDED_ONLY_CONTRACTOR_SERVICES = Set(['baling','hauling','trucking'])` — `hire-contractor.ts` | source-verified |
| Booking stores effect kind | `effectKind: recordedOnly ? 'recorded_only' : 'field_effect'` — `hire-contractor.ts` bookingItem | source-verified |
| Night effect is a no-op | `contractorBookingFieldEffect` returns state unchanged when `item.effectKind === 'recorded_only'` or legacy `service === 'trucking'` — `coop-system.ts` | source-verified |
| No caller of `bookContractor` moves inventory | `bookContractor` is called only from `hire-contractor.ts`; it mutates no state — `contractor-capacity.ts` | source-verified |
| No hidden field change on booking | `hire_contractor` bookOnly branch only appends `state.scheduled`; no field/bin/inventory mutation — `hire-contractor.ts` | source-verified |
| Immediate trucking branch moves no grain | The branch validates a lot and bushels but only echoes `recordedLotId`/`recordedBushels`; no `inventory` mutation, no `receivables` posting, no lot decrement — `hire-contractor.ts` | source-verified |
| No owned-machine wear/fuel | Response reports `fuelCents: 0`, `wearHours: 0`, `machineId: null`; no `machinery.machines` mutation — `hire-contractor.ts` | source-verified |
| Enabling tool named | Response/observation/notice publish `recordedOnly: true` and `nextEnablingTool: 'haul_load'`; settlement notice says "no grain moved" — `hire-contractor.ts`, `coop-system.ts` | source-verified |
| Distinct from `hauling` | Different service id/base/pool; both map to `operation: 'haul'` and are recorded-only, but each has its own pool and quote | source-verified |
| Distinct from elevator delivery | `scheduleHaul`/`schedule_delivery` is never invoked by the trucking handler | source-verified |

## Complete trace (stage 02)

- **Public tool / action / schema** — `hire_contractor` (see stage 01 for
  schema). The response payload includes `recordedOnly`, `nextEnablingTool`,
  `acres`, `lockedCostCents`, and (for immediate trucking) `recordedLotId`,
  `recordedBushels`, `dest`, `distanceChargeCount: 1` and `fuelCents: 0`.
- **Registration / availability** — `externalLaborAllowed`, phase `M/A/E`.
- **Handler** — `hireContractorToolEntry.tool.invoke`:
  - bookOnly/startDay branch reads `RECORDED_ONLY_CONTRACTOR_SERVICES`, sets
    `effectKind: 'recorded_only'`, persists `contractorSpec`, appends to
    `state.scheduled`, and returns without touching fields or inventory.
  - immediate branch (`operation === 'haul'`) validates the lot/bushels, posts
    the ledger charge, appends a synthetic `complete` haul work order with no
    `effectData` and no operator/machine, and returns `effect: 'recorded'`.
  - No `applyFieldOperationCompletion` / `applyCropWorkOrderCompletion` /
    `applySprayWorkOrder` runs for trucking.
- **Engine mutation** — `postLedgerEntry` (debit `contractor_expense`, credit
  `cash`) and a `programsState.funds` crew marker; no inventory or field
  mutation.
- **Scheduler/Night caller** —
  `settleDueContractorBookings` → `contractorBookingFieldEffect` early-returns;
  then the settlement posts the locked cost and standing once.
- **Persisted state / invariants** — `effectKind` persists on the scheduled
  item; `assertScheduledItems` accepts `trucking` in `CONTRACTOR_SERVICE_IDS`.
- **Observation / alert** — `observe-views.ts` sets `recordedOnly` and
  `nextEnablingTool` on each booking row; `observe.ts` types declare
  `recordedOnly`/`nextEnablingTool`.
- **Ledger / NAV settlement** — charge is recorded in `contractor_expense`;
  NAV drops by the locked cost (see stage 09).
- **Exact source symbols** — `RECORDED_ONLY_CONTRACTOR_SERVICES`,
  `bookContractor`, `contractorBookingFieldEffect`, `settleDueContractorBookings`.

## Defect classification

None found. The absence of a field effect is real (not merely advisory) and is
disclosed in the tool response, observation booking row and settlement notice.
The prompt's warning "flag an implementation that charges 900–2250¢/acre while
implying grain was trucked" does not apply: the code never implies grain moved
and names `haul_load` as the next step.
