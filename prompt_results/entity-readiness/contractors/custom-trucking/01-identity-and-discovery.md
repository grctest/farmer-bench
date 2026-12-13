# Stage 1 - Identity, service id and discovery

**Claim under test:** service id exactly `trucking`, label "Custom trucking", 900c/acre, peak 31, spread 3, pool 50, operation `haul`; one hire entry and one market entry; status publishes 8 weeks; shared market exposes `contractorSource`; hire hidden without external labour; not aliased to `hauling` or elevator delivery.

**Verdict: Fully Functional.**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id | `src/farmbench/engine/contractor-capacity.ts:32-42` | source-verified | Pass - separate entry from `hauling` |
| Label | `contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` | source-verified | Pass |
| 900c base | `contractor-capacity.ts:60-70` | source-verified | Pass |
| Peak 31 | `contractor-capacity.ts:73-83` | source-verified | Pass |
| Pool 50 | `contractor-capacity.ts:89-99` | source-verified | Pass |
| Operation `haul` | `hire-contractor.ts:776-787` | source-verified | Pass - shared operation, distinct service id |
| One hire entry | `hire-contractor.ts:190-1193`; `machinery.ts:1990,2058` | source-verified | Pass |
| One market entry | `machinery.ts:1954-1989,2053-2055` | source-verified | Pass |
| 8-week quotes | `machinery.ts:660,676-682,459-509` | source-verified | Pass |
| `contractorSource` | `src/farmbench/tools/registry/foundation.ts:897-989` | source-verified | Pass |
| External-labour gate | `hire-contractor.ts:197`; `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass |
| Not aliased to `hauling` | distinct service ids and separate `BASE_RATE_CENTS`/`PEAK_WEEK`/`BASE_POOL_CREW_DAYS` entries (`contractor-capacity.ts:60-99`) | source-verified | Pass - they share the handler branch, not identity |
| Not aliased to elevator delivery | `hire_contractor` vs `haul_load`/`schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:955+`) | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Order 72; M/A/E; external-labour gate.
- **Handler.** `hireContractorToolEntry`.
- **Engine mutation.** None here.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:737-765`).
- **Observation and alerts.** Market/status.
- **Ledger/NAV.** None here.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.
