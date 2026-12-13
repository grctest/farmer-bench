# Stage 1 - Identity, service id and discovery

**Claim under test:** service id exactly `hauling`, label "Custom hauling", 700c/acre, peak 31, spread 3, pool 60, operation `haul`; one hire entry and one market entry; status publishes 8 weeks; shared market exposes `contractorSource`; hire hidden when external labour is off; not aliased to elevator `scheduleHaul`.

**Verdict: Fully functional.**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id | `src/farmbench/engine/contractor-capacity.ts:32-42` | source-verified | Pass |
| Label | `src/farmbench/engine/contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` | source-verified | Pass - "Custom hauling" (the prompt's "Custom grain haul" is not the source label) |
| 700c base | `contractor-capacity.ts:60-70` | source-verified | Pass |
| Peak 31 | `contractor-capacity.ts:73-83` | source-verified | Pass |
| Pool 60 | `contractor-capacity.ts:89-99` | source-verified | Pass |
| Operation `haul` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-787` | source-verified | Pass |
| One hire entry | `machinery/hire-contractor.ts:190-1193`; `machinery.ts:1990,2058` | source-verified | Pass |
| One market entry | `machinery.ts:1954-1989,2053-2055` | source-verified | Pass |
| 8-week quotes | `machinery.ts:660,676-682,459-509` | source-verified | Pass |
| `contractorSource` | `src/farmbench/tools/registry/foundation.ts:897-989` | source-verified | Pass |
| External-labour gate | `hire-contractor.ts:197`; `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass |
| Distinct from elevator haul | `hire_contractor` is a separate tool from `haul_load`/`schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:955+`) | source-verified | Pass - no shared handler |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Order 72; `M/A/E`; `externalLaborAllowed`.
- **Handler.** `hireContractorToolEntry`.
- **Engine mutation.** None here.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:737-765`).
- **Observation and alerts.** Market/status.
- **Ledger/NAV.** None here.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
