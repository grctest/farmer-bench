# Stage 08 — Interaction with fields, herds, machines and staff

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

- The booking consumes a real `fieldId` and requires phase M/A/E but must not
  change crop, soil or bin state.
- Hired trucking crew-days substitute for an unavailable owned truck/operator
  without double-counting labour.
- CDL / farm-exemption and axle rules bind a real driver on the real delivery.
- `trucking` stays distinct from `hauling`, `combine_harvest`, `till` and
  `plant`.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Real field required | `fieldId` lookup in `state.fields`; `UNKNOWN_FIELD` otherwise | source-verified |
| Phase requirement | `phase: 'M/A/E'` | source-verified |
| Field state untouched | bookOnly branch only appends `scheduled`; `contractorBookingFieldEffect` returns early for `recorded_only`; no `field` mutation in trucking branch | source-verified |
| Crop/soil/bin untouched | no call to `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` / storage writers for trucking | source-verified |
| No owned-machine wear/fuel | immediate branch returns `fuelCents: 0`, `wearHours: 0`, `machineId: null`; no `machinery.machines` mutation | source-verified |
| No labour double-count | trucking branch writes no `worker` hours, no payroll, no `taskAssignment`; it uses its own crew-days pool (seeded + `programsState.funds` markers) | source-verified |
| Crew-day substitution record | immediate branch increments
  `programsState.funds['hire_contractor_crew:<year>:<week>:<service>']`; booked
  future windows read `state.scheduled` via `bookedCrewDaysForWeek` | source-verified |
| No double-count between booking and marker | future bookings are in `scheduled`; immediate hires are in the funds marker only; `bookedCrewDaysForWeek` sums both | source-verified |
| CDL/axle bound to real driver | scheduler applies `operatorQualifiedForOperation` + `haulComplianceVerdict` to the real haul; not to the recorded booking | source-verified |
| Distinct from hauling | separate service id, base rate (900 vs 700), pool (50 vs 60), seeded draw keyed on service id, distinct quotes | source-verified |
| Distinct from combine/till/plant | trucking branch only sets `scheduled`/ledger; combine/till/plant branches call field completion engines | source-verified |
| Herd interaction | none (trucking has no herd state) | source-verified |
| Field zones | trucking does not inspect or mutate `field.zones`; whole-field record only | source-verified |

## Complete trace (stage 08)

- **Public tool / action** — `hire_contractor` (`service: 'trucking'`), plus any
  read tool.
- **Exact schema** — `fieldId` required; `acres` optional (integer); `startDay`
  optional for bookOnly; `lotId`/`bushels` for immediate.
- **Availability** — `M/A/E`; `externalLaborAllowed`.
- **Handler** — `hireContractorToolEntry`:
  - checks field exists / not energy site;
  - for bookOnly builds `contractorSpec` and appends the scheduled item;
  - for immediate posts ledger, appends a completed `haul` work order with
    `machineId: null`, `operatorId: null`, and sets the crew marker.
- **Engine mutation** — `state.scheduled` (bookOnly), `state.ledger` +
  `state.finance.cashCents` + `programsState.funds` (immediate); no
  `state.fields`, `state.inventory`, `state.machinery`, `state.labour`,
  `state.livestock`.
- **Scheduler/Night caller** — `settleDueContractorBookings` (night) settles
  the booking; the recorded-only branch leaves the field unchanged.
- **Persisted state / invariants** — `assertScheduledItems` requires a real
  field; `effectKind` persisted; `assertStateInvariants` passes because no
  cross-domain invariant is violated.
- **Observation / alert** — booking row publishes fieldId, stand stage,
  recordedOnly and nextEnablingTool.
- **Ledger / NAV** — expense only; no inventory value change.
- **Exact source symbols** — `hireContractorToolEntry`,
  `bookedCrewDaysForWeek`, `contractorBookingFieldEffect`,
  `contractorBookingWorkOrder` (not used for trucking),
  `operatorQualifiedForOperation`, `haulComplianceVerdict`.

## Notes

- Because the recorded-only hire creates no `haul_grain` work order, a
  trucking booking neither consumes an owned truck slot nor competes with a
  driver's daily shift cap. The separate `haul_load` job still does, so the
  agent must reserve real capacity for the delivery itself.
