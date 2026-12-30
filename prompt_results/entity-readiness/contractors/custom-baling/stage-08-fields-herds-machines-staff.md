# Stage 08 — Interaction with fields, herds, machines and staff

**Stage verdict:** Partial (source-verified). The baling hire consumes a real
`fieldId`, does not touch field/crop/soil state, avoids owned machine wear and
fuel, and does not double-count labour. However, it does not actually
substitute for an owned baler/operator in the scheduler, and its capacity
shortfall hint is missing (CB-AUD-06).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `hire_contractor` requires `fieldId`, validates `state.fields.find`, rejects `FIELD_IS_ENERGY_SITE`; baling maps to `bale_straw`. | source-verified |
| Reachable | Any real field is accepted; no standing crop/residue prerequisite for the recorded-only hire. `manage_forage` separately requires a real windrow. | source-verified |
| Executed | Immediate path adds a completed `contractorOrder` with `fieldId`, `acres`, `machineId:null`, `operatorId:null`, `status:'complete'`; it never calls `applyFieldOperationCompletion`/`applyCropWorkOrderCompletion`/`baleForage`. Booked path persists `supplierId: fieldId` only. | source-verified |
| Effective | `fuelCents: 0`, `wearHours: 0`, `machineId: null`; no machine condition/fuel mutation. No field `residueKgHa`, `cropStand`, `soil` or `forage` windrow/lot mutation. No herd/livestock mutation. | source-verified |
| Observable | `hire_contractor` response and observation booking rows expose `fieldId`, `weekIndex`, `acres`, `crewDays`, `recordedOnly`; `fuelCents`/`wearHours` are 0 on immediate hire. | source-verified |
| Repeated/guarded | `bookedCrewDaysForWeek` counts the farm's own bookings plus `hire_contractor_crew` markers so an owner's multiple hires are not additive with the market's seeded share. | source-verified |

## Does hired baling substitute for an owned baler?

- The hay loop is `manage_forage` `bale_forage` → `createOperationWorkOrder` →
  scheduler binding to an owned machine with the `bale_forage` capability plus
  a qualified operator. `bale_straw` is an owned baler residue operation in
  `WORK_ORDER_OPERATIONS` and `applyFieldOperationCompletion`.
- A `hire_contractor` baling hire does **not** create a `forage_field` work
  order, does not bind any machine, does not saturate `state.machinery`, and
  does not create an operator-hour reservation. It is a recorded cost only.
- Therefore a farm without a baler still needs a baler or an actual
  `bale_forage` path to produce hay; the contractor booking does not itself
  make hay. This is consistent with the prompt's recorded-only requirement, but
  means "hire rather than own a baler" is only a cost-recording choice, not a
  production substitute.
- There is no double counting of labour: `hire_contractor` never calls
  `recordOperatorHoursWorked`, never creates a worker shift/fatigue entry, and
  the crew-day pool is a separate regional capacity market.

## Feed, herd, and FCR consequences

- `state.inventory` is untouched by baling hire/settlement/cancel.
- `advanceForageNight` (curing, spoilage, combustion) and `baleForage` (hay
  lot minting) are the only forage paths that change stored feed.
- `livestock-nutrition.ts` reads the same `hay` inventory for ration/FCR;
  hiring a custom baler cannot alter that inventory, so it cannot change FCR
  except through the cash cost of the hire.
- A pre-existing windrow is untouched by a baling hire: its `moisturePct`,
  `status`, `qualityPct`, and `rainHits` are preserved. This is verified by
  the absence of any forage import or call in `hire-contractor.ts` and
  `coop-system.ts`'s recorded-only branch.

## Distinction from adjacent services

- `hauling` and `trucking`: recorded-only too, but they require `lotId` and
  positive `bushels`, use `haul` operation, persist `recordedLotId`/
  `recordedBushels`/`dest`, and explicitly say grain does not move.
- `combine_harvest`: real field effect. It runs `harvestGateOutcome`, checks a
  header, calls `applyCropWorkOrderCompletion` (or defers at Night until the
  stand is mature).
- `till`: real field effect through `applyFieldOperationCompletion`; requires
  trafficability and no tillage conflict.
- `baling` is the only one mapped to `bale_straw` and has no field-effect
  branch.

## Staff and machine ledger safety

- Immediate baling posts no `fuel` entry and does not inspect
  `state.machinery.machines`; the committed acceptance test
  `tests/unit/entity-readiness/contractors-custom-baling.test.ts` (CB-03)
  asserts `fuelCents:0`, `wearHours:0`, no fuel postings and unchanged
  machine state (`committed-artifact`).
- The booking path does not reserve an operator; a farmer cannot double-count
  a hired bale crew against a worker's daily shift cap.

## Findings escalated

- CB-AUD-06 (Low): missing `bale_straw` in
  `CONTRACTOR_SERVICE_FOR_OPERATION` means a queued owned `bale_straw` work
  order's capacity shortfall does not suggest `hire_contractor`.
- CB-AUD-05 (Medium): no swath/curing or windrow link for the baling hire.
