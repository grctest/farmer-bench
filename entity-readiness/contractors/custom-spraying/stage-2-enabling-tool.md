# Stage 2 — What the hire actually does versus what it records

**Stage verdict: Not functional.** Immediate spraying is correctly refused with `ENABLING_TOOL_REQUIRED`, but the booked window does not require an enabling `spray_field` execution: Night settlement auto-applies a spray using whatever spray work order happens to exist, and an agent that books without that stale order pays 100% of the locked cost for no application.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Immediate hire does not change crop/pest state | `machinery.ts:974-993` returns `ENABLING_TOOL_REQUIRED` before any mutation for `spraying` | source-verified |
| Rejection names `spray_field`, non-destructive | `machinery.ts:975-991` `enablingTool='spray_field'`; `tool-codes.ts:503-521` domain rejection; `registry-types.ts:334-352` → status `rejected` | source-verified |
| Booked hire persists a booking and no cash | `machinery.ts:1016-1191` booking branch; no `postLedgerEntry` in that branch | source-verified |
| Booked hire **auto-applies** at Night without `spray_field` binding | `coop-system.ts:321-363` `contractorBookingFieldEffect`, `:479` called by `settleDueContractorBookings` | source-verified |
| Chemical/rate are borrowed from *any* spray work order in state | `labor-system.ts:554-580` `contractorBookingEffectInput` uses `state.workOrders.find(order => order.effectData?.kind === 'spray_field')` | source-verified |
| If no spray work order exists, full cost is charged anyway | `coop-system.ts:479` effect is conditional/inert, `:480-512` posts cost unconditionally | source-verified |
| No payment path ever binds a booking to a specific `spray_field` execution | No `contractor` reference in `registry-work-orders.ts`, `field-work.ts`, or `scheduler/` (grep: 0 matches) | source-verified |

## Full trace

**Public tool/action + exact schema.** `hire_contractor` with `service:'spraying'` and either `bookOnly:true` or `startDay` (`machinery.ts:896,971-973`); exported schema defect CS-03 applies. Enabling tool advertised: `spray_field` (`field-work.ts:117-137`), schema requires `fieldId|field_id`, `productId|product_id`, `rateLPerAcre|rate_l_ac` (`registry.ts:267-271`).

**Registration/availability predicate.** As stage 1; `hire_contractor` phase `M/A/E` and external-labour gated, `spray_field` phase `M/A/E` and not external-labour gated.

**Handler.** Immediate path `machinery.ts:1192-1425` — for `spraying` the handler returns before `:1239-1316`, so there is no `effectNote='spray_applied'` for spraying immediate use; note the comment at `:1281-1282` claims `spray_applied` but is unreachable for this service because of the earlier guard. Booking path `machinery.ts:1016-1191`.

**Engine mutation.** Immediate: none for spraying. Booking: append `contractor_booking` item (`machinery.ts:1149-1164`). Night: `applySprayWorkOrder` (`crop-operations.ts:867-905`) → `applySprayWorkOrderCore` (`:460+`) moves pest/disease/residue/quality, consumes chemistry inventory (`:474-529`), sets REI/plant-back (`:651-690`) on a synthetic work order (`coop-system.ts:342-362`).

**Scheduler/Night caller.** `labor-system.ts:606-611` → `coop-system.ts:402-514`. The synthetic spray work order is created at `coop-system.ts:280-318` with `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'`, `status:'complete'`; it never enters the normal scheduler and never runs `maybeActivateCropWorkOrder` or `applySprayLabelChecks`.

**Persisted state + invariants.** Booking persists field via `supplierId` and rate/cost via `amountCents`; the chemical is **not** persisted on the booking (`contractor-capacity.ts:191-199` `ContractorBooking` has service/week/crewDays/rates only). Invariants do not require a spray binding.

**Observation/alert.** Rejection data carries `enablingTool:'spray_field'` and a reason (`machinery.ts:983-990`), surfaced in the tool result envelope as `rejected`, not as a state notice (`observe-alerts.ts` has no mapping). `buildObservation` does not disclose whether the enabling application ran (stage 11).

**Ledger/NAV settlement.** Booking posts nothing; Night settlement debits `contractor_expense` and credits `cash` for the full locked cost (`coop-system.ts:480-492`), plus chemistry inventory consumption through `applySprayWorkOrderCore` (`crop-operations.ts:510-529`). No second charge from the enabling `spray_field` (which charges chemistry, not the contractor fee).

**Findings:** CS-01 (Critical), CS-02 (Critical), CS-04 (High).
