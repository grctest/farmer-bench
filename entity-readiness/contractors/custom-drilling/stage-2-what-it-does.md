# Stage 2 — What the hire actually does versus what it only records

**Stage verdict: Partially functional.** Immediate use of `drill` is correctly
rejected and redirected to `plant_field`, and a direct `plant_field` consumes
seed and establishes a stand. But the booking is not consumed by the enabling
action, and the Night settlement can mint a stand without seed or gates
(CD-01), or act as a pure cash sink via the legacy branch (CD-10).

## Persona anchors

Seed `1`, `standard` ruleset/opening, horizon day 1–365. The persona books a
window (never immediate use) and must still buy seed and wait for soil
temperature before a stand exists.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Immediate drill use is REJECTED | source-verified | `machinery.ts#hire_contractor` :971-993 | `ENABLING_TOOL_REQUIRED` when no `startDay`/`bookOnly` |
| Rejection names exactly `plant_field` | source-verified | `machinery.ts#immediateEnabling` :975-980 | `drill: 'plant_field'` :978; data.enablingTool :987 |
| Rejection is non-destructive | source-verified | `machinery.ts:982-991` | returns unchanged `state`, no ledger/order |
| Hire alone creates no stand (booked path) | source-verified | `machinery.ts:1160-1164` | only `state.scheduled` gains a booking item |
| `plant_field` consumes seed | source-verified | `registry-work-order-planting.ts#createPlantingWorkOrder` :1046-1058 | `requireSeedInventoryForPlantOrder` + `consumeSeedInventoryForPlantOrder` |
| `plant_field` establishes a stand | source-verified | `crop-completion.ts#applyPlantCompletion` :438-478; scheduler completion | stand written on field at completion |
| `plant_field` does **not** consume the booking | source-verified | `registry-work-order-planting.ts:385-1123` (no booking ref); `contractId` :812-814 is a marketing contract | CD-07 |
| Night settlement can mint a stand from any plant order | source-verified | `labor-system.ts#contractorBookingEffectInput` :553-580; `coop-system.ts#contractorBookingFieldEffect` :321-399 | CD-01 Critical |
| Legacy no-service call charges with no effect | source-verified | `machinery.ts:900-952` | CD-10 High |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `hire_contractor` :885-1427 (see stage 1 schema); enabling action `plant_field`, domain `field_work`, action `plant`, phase `*` (`registry/field-work.ts#fieldWorkToolEntries` :87-116), schema keys include `fieldId`, `cropId`, `seedUnits`, `machineId`, `operatorId`, `contractorBookingId` (the last is **proposed**, CD-07). |
| Registration / availability predicate | `hire_contractor` phase `M/A/E` + external-labour gate `registry.ts:510-512`; `plant_field` phase `*` with per-field preconditions; both provider-visible via `providerVisibleTools` :520-522. |
| Handler | `hire_contractor` :894-1425; `plant_field` wrapper `field-work.ts:96-114` → `createPlantingWorkOrder` :385-1123. |
| Engine mutation | Booking: `scheduled` append :1160-1164. Immediate drill: early `ENABLING_TOOL_REQUIRED` return :982-991 — no mutation. Enabling: seed consumption :1049-1057, work-order creation :1023-1028, activation :1059-1061, stand at completion. |
| Scheduler/Night caller | `plant_field` work order activated by `maybeActivateCropWorkOrder` :1059; completion via `scheduler` in `runTick` (`systems.ts:166-176`, `tick.ts:99-104`). Booked path settles via `coop-system.ts#settleDueContractorBookings` called from `labor-system.ts#runNightDomainPasses` :606-611. |
| Persisted state + invariants | `state.scheduled` booking; `state.inventory` seed drawdown; `state.fields[].cropStand`; `state.workOrders`; `assertStateInvariants` `tick.ts:102-103`. |
| Observation / alert | `ENABLING_TOOL_REQUIRED` data names `plant_field` :984-990; bookings in `observe-views.ts:2372-2384`; settlement notices `coop-system.ts:417-418, 434-444, 464-474, 501-511`. |
| Ledger / NAV settlement | Immediate: `postLedgerEntry` debit `contractor_expense`, credit cash :1317-1329. Booked: Night debit/credit at `coop-system.ts:480-492`. Enabling `plant_field` posts seed expense `registry-work-order-planting.ts:1069-1078`, not a second contractor charge. |
| Exact source symbols | `machinery.ts#hire_contractor#immediateEnabling#bookContractor#contractorOrder`, `field-work.ts#fieldWorkToolEntries`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `coop-system.ts#contractorBookingFieldEffect#settleDueContractorBookings`, `crop-completion.ts#applyPlantCompletion`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed:** pass (immediate-use rejection is handler-level, not a hidden schema trick).
- **Reachable:** pass — a booked window plus `plant_field` is a valid public path.
- **Executed:** partial — direct `plant_field` executes; the hire handler records only.
- **Effective:** **fail** for the booked path (CD-01, CD-07): a stand can appear without seed/gates and the booking does not bind the enabling work.
- **Observable/recoverable:** partial — rejection is specific and non-destructive; no notice tells the agent that a paid booking is still awaiting enablement.
- **Settled/durable:** partial — cash posts once at Night, but unperformed-work charges (CD-10) and minted stands are possible.
- **Repeatable/economical:** not verifiable.

## Related findings

CD-01 (Critical), CD-07 (High), CD-10 (High), CD-13 (spec terms discarded).
