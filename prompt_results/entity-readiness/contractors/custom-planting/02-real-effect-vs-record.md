# Stage 2 - What it actually does versus what it only records

**Claim under test:** the hire alone creates no stand; immediate use is rejected and redirected to `plant_field`; the observation names that tool; and `plant_field` inside the booked window consumes seed and establishes the stand.

**Verdict: Fully Functional.**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate plant/drill rejected | `hire-contractor.ts:254-276` (`ENABLING_TOOL_REQUIRED`, `enablingTool: 'plant_field'`) | source-verified | Pass |
| Refusal notice attached | `hire-contractor.ts:262-274` via `withContractorRefusalNotice` `:72-95` | source-verified | Pass |
| Hire alone writes no stand | `hire-contractor.ts:633-665` (booking item only) | source-verified | Pass |
| `plant_field` consumes the booking | `src/farmbench/tools/registry-work-order-planting.ts:191-283` | source-verified | Pass - field, service, window, crop, seed lot and seed units checked |
| `plant_field` establishes the stand | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` through the plant order | source-verified | Pass |
| Seed consumed by the enabling action | `src/farmbench/tools/registry-work-order-planting.ts` seed drawdown before stand write | source-verified | Pass |
| Soil/frost gate remains in `plant_field` | `src/farmbench/tools/registry-work-order-planting.ts` (frost/soil checks) | source-verified | Pass |
| Night requires bound completed order | `src/farmbench/engine/coop-system.ts:792-803,1202-1208` | source-verified | Pass |
| Night defers without charge | `src/farmbench/engine/coop-system.ts:924-964` | source-verified | Pass - three deferrals then forfeiture |
| Observation names `plant_field` | `src/farmbench/engine/observe-views.ts:4761-4763` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor { service: 'plant' }`, `plant_field { fieldId, cropId, seedUnits, contractorBookingId? }`.
- **Registration and availability.** Both M/A/E; hire external-labour gated.
- **Handler.** Hire writes the spec; `plant_field` is the enabling action.
- **Engine mutation.** Stand creation through the plant completion.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** Stand, seed inventory, booking lifecycle.
- **Observation and alerts.** `plant_field` named.
- **Ledger/NAV.** Stage 9.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
