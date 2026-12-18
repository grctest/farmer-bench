# Stage 2 - What it actually does versus what it only records

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Partially functional.** A hire alone correctly changes no crop or pest state, and productless immediate use is correctly rejected with `ENABLING_TOOL_REQUIRED` naming `spray_field`. But the booked path never lets the hired crew perform the spray: `spray_field` binds farm-owned equipment and operators, and Night only charges the fee when a farm-owned spray order has completed. The only path where contractor equipment actually applies chemistry is the immediate product path, which the specification says must be rejected.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| A hire alone changes no crop/pest state | Booked branch returns `{...state, scheduled: [...state.scheduled, bookingItem]}` only (`src/farmbench/tools/registry/machinery/hire-contractor.ts:641-679`); Night spraying effect is a no-op (`src/farmbench/engine/coop-system.ts:1021-1026`) | source-verified | Pass |
| Immediate use without product is rejected | `ENABLING_TOOL_REQUIRED`, `enablingTool: 'spray_field'` (`hire-contractor.ts:995-1021`); committed test CS-07 (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:305-319`) | source-verified / committed-artifact | Pass |
| Immediate use with product applies synchronously | synthetic complete order `WO-CONTRACTOR-SPRAY` (`machineId/operatorId: 'CONTRACTOR'`) fed to `applySprayWorkOrder` (`hire-contractor.ts:1023-1169`) | source-verified | Fail against the "immediate use is rejected" rule (CSP-02) |
| Booked spray is bound to the booked crew-days | `boundSprayApplication` matches only a completed `spray_field` order with the same field and `bookingId` (`coop-system.ts:944-955`); no crew-day is ever attached to that order | source-verified | Fail (CSP-01) |
| Contractor crew supplies machine/operator for the enabling order | `bindRunnableCropWorkOrder` draws machines from `state.machinery.machines` and operators from owner/employed workers only (`src/farmbench/tools/registry-work-order-zones.ts:274-307`); dispatch crew slots are the farm's own (`src/farmbench/engine/scheduler/index.ts:716`) | source-verified | Fail (CSP-01) |
| A paid booking with no application is forfeited | At `startDay` Night an unbound spraying booking goes to `settleBookingForfeiture` (`coop-system.ts:1360-1372`) | source-verified | Pass (but see CSP-05) |
| `spray_field` moves pest/disease/residue/quality state | `applySprayWorkOrder` at completion (`src/farmbench/engine/crop-completion.ts:1766-1768`), core at `src/farmbench/engine/crop-operations.ts:863-1327`, wrapper 1339-1380 | source-verified | Pass |
| A paid hire cannot end with a booking and no executable application | The opening fleet includes `sprayer_pull_60ft` (`src/farmbench/catalog/data/equipment.json`), so the canonical opening can execute; a rigless farm cannot (CSP-01) | source-verified | Fail for the rigless persona |

## Full trace

- **Public tool/action and schema**: `hire_contractor` (`service`, `fieldId`, `acres`, optional `bookOnly`/`startDay`/`endDay`/`rateCentsPerAcre`, plus immediate-use `productId`/`rateLPerAcre`); `spray_field` (`product_id`, `rate_l_ac`, optional `bookingId`, zone scope, setup and ticket fields) (`src/farmbench/tools/registry/field-work.ts:370-465`).
- **Registration and availability**: `hire_contractor` order 72 `M/A/E` `available: externalLaborAllowed`; `spray_field` order 15 `M/A/E`, always visible.
- **Handler**: `hireContractorToolEntry.invoke` (`hire-contractor.ts:209-1317`); `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1952-2347`).
- **Engine mutation**: booked - one scheduled item; immediate spray - `applySprayWorkOrder` writes the field's spray record, REI, plant-back stamps, spray damage/weed seedbank, consumes inventory and posts product cost (`crop-operations.ts:863-1327`); the booking itself adds no crop mutation.
- **Scheduler/Night caller**: `settleDueContractorBookings` in the Night domain pass (`labor-system.ts:550-555`); spray completion via the scheduler's crop completion path.
- **Persisted state and invariants**: `scheduled[]` booking record (`record-state.ts:84-106`), `FieldState.rei`, `plantBackAppliedDay/Year`, `sprayRateByProduct` (`crop-operations.ts:1118-1214`), `workOrders[]`; `assertScheduledItems`, `assertStateInvariants`.
- **Observation/alert**: `contractor.bookings[].enablingApplied` (whether a bound spray/plant order completed) (`observe-views.ts:5496-5503`); booking deadline (`observe-alerts.ts:546-572`); `ENABLING_TOOL_REQUIRED` maps to `spray_field` (`observe-alerts.ts:4407`).
- **Ledger/NAV settlement**: booked fee at settlement (`coop-system.ts:1414-1426`); immediate fee at hire (`hire-contractor.ts:1211-1223`); booking counted as NAV liability (`scoring.ts:1565-1575`).
- **Exact symbols**: `hireContractorToolEntry`, `createSprayWorkOrder`, `boundSprayApplication`, `contractorBookingFieldEffect`, `applySprayWorkOrder`, `bindRunnableCropWorkOrder`.
- **Evidence class**: source-verified; committed-artifact for `CS-01`/`CS-07` expectations (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:101-147, 305-364`).

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass for the canonical opening (owns a sprayer); Fail for the rigless persona |
| Executed | Fail - the contractor crew never executes the spray; the farm's order does |
| Effective | Partial - the spray changes field state when the farm executes it; the hire changes no agronomic variable |
| Observable/recoverable | Partial - `enablingApplied` is published, but the spraying booking has no actionable next-tool alert |
| Settled/durable | Pass - fee settles once and the booking is removed |
| Repeatable/economical | Fail / not verifiable - see stage 12 |

## Assessment

The defining enabling-tool case is only half realized. The rejection contract works for a productless immediate call, and the Night settlement refuses to pay for an application that did not happen. But the application can only be performed by the farm's own sprayer and operator, so "the hire secures capacity" is bookkeeping rather than capability. On the canonical opening (which owns `sprayer_pull_60ft`) the agent can complete the loop and pay the contractor for nothing; on the prompt's rigless persona it cannot complete the loop at all and loses 25%. Meanwhile the immediate product path performs a real contractor spray while skipping most of `spray_field`'s activation gates. See `CSP-01` and `CSP-02` in [findings-and-fixes.md](findings-and-fixes.md).
