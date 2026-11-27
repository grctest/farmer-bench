# Stage 2 — Foreman setup — hands-off delegator

## Stage verdict

Partially functional.

## Scope

Hire with `hire_worker role=foreman` or `promote_worker`, then `assign_report` to build a bounded org tree; trace employment, role, manager seams, span-of-control limits, cycle rejection and enabling-tool hints.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `promote_worker` `registry/labor.ts:394`; `assign_report` `delegation.ts:45`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `workerId`, `managerId`, `role` aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `canSupervise` guard `labor.ts:747`, `:764`; first-hire availability | Enforced | source-verified |
| Handler | `assignReport` `delegation.ts:156` | Real handler | source-verified |
| Engine mutation | manager seam written; `assertOrgHierarchy(next)` `:178` | Mutates | source-verified |
| Scheduler / Night caller | `advanceDelegationNight` `labor-system.ts:549` | Runs | source-verified |
| Persisted state / invariants | `assertOrgHierarchy`, `assertDelegationState` | Guarded | source-verified |
| Observation | `orgChart` readout | Observable | source-verified |
| Ledger / NAV / scoring | no direct cash | N/A | source-verified |

## Positive path

`promote_worker` requires an already employed hand and sets `canSupervise: true` (`labor.ts:435`); `assign_report` validates manager foreman status and span (`canSupervise`, `FOREMAN_SPAN_OF_CONTROL`) and rejects cycles/unknown managers through `assertOrgHierarchy`. An ordinary hand cannot become a supervisor through a caller label alone.

## Negative / guard path

When `assign_report` targets a non-foreman, the error payload returns `enablingTool: 'hire_worker'` (`labor-performance.ts:94-96`), but the correct action for an existing hand is `promote_worker` (`labor.ts:384-430`). The hint sends the agent to the wrong tool.

## Exact citations

- `src/farmbench/tools/registry/labor.ts#promote_worker` (`:394`, `:435`)
- `src/farmbench/tools/registry/delegation.ts#assignReport` (`:45`)
- `src/farmbench/engine/delegation.ts#canSupervise` (`:46`)
- `src/farmbench/engine/delegation.ts#assignReport` (`:156`)
- `src/farmbench/engine/delegation.ts#assertOrgHierarchy` (`:125`)
- `src/farmbench/tools/registry/labor-performance.ts` (`:94`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| HD-03 | Low | Wrong enabling tool (`hire_worker`) on `FOREMAN_NOT_AUTHORISED`. |
