# Stage: work-order completion and settlement

Docs: `lat.md/scheduler.md#Work orders`,
`lat.md/scheduler.md#Contractor service contracts`,
`lat.md/crop-operations.md`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | immediate hire and booked hire both produce completed contractor orders |
| Reachable | Yes | `hire_contractor`; `plant_field` with `contractorBookingId` (`registry-work-order-planting.ts:196`) |
| Executed | Yes | harvest via `applyCropWorkOrderCompletion`, spray via `applySprayWorkOrder`, till via `applyFieldOperationCompletion` (`hire-contractor.ts:970,1036,1082`) |
| Effective | Yes for covered ops; recorded-only for baling/hauling/trucking | `hire-contractor.ts:60-64` |
| Observable | Yes | `booked`, `effect`, `nextEnablingTool` in result data |
| Settled/durable | Yes | Night settlement (`coop-system.ts:962`) |
| Repeatable/economical | Partial | see F-09-02 |

## Per-stage trace

- **Same handler as owned work:** contractor harvest builds a synthetic
  completed order with `contractorCombine: true` and calls
  `applyCropWorkOrderCompletion` (`hire-contractor.ts:937-977`), the same
  completion used by owned combines. `crop-completion-harvest.ts:797-803`
  explicitly handles the contractor combine.
- **Booked window settlement:** `settleDueContractorBookings` charges due
  bookings at Night, defers unperformed harvest/spray work when the crop is
  not mature (`coop-system.ts:883-960`), and applies the field effect via
  `contractorBookingFieldEffect` (`coop-system.ts:808`).
- **Planting:** a booked plant/drill window is honoured by
  `plant_field` with the booking id (`registry-work-order-planting.ts:196-211`).
- **Persisted state:** bookings under `state.scheduled`; completed contractor
  orders under `state.workOrders`.
- **Ledger/NAV:** immediate hire debits `contractor_expense` (or `structures`
  for tiling) and credits cash (`hire-contractor.ts:1091-1095`); Night
  settlement posts the same (`coop-system.ts:1241`).
- **Source symbol:** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`,
  `src/farmbench/engine/coop-system.ts#settleDueContractorBookings`.
- **Evidence class:** source-verified.

## Notes

- Crew-days substitute for owned kit: a contractor job does not wear or fuel
  an owned machine (`hire-contractor.ts:1098-1100`, result `fuelCents: 0`,
  `wearHours: 0`).
- The immediate harvest branch only applies the effect when
  `context.catalog.crops` is present; otherwise it still charges and records a
  completed order (`hire-contractor.ts:851-980`). See F-09-04.
