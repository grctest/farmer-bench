# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Owner id is one stable root | `ORG_OWNER_ID = 'W-owner'` (`src/farmbench/engine/delegation.ts:30`); `orgChart` synthesizes exactly one owner node with `role: 'owner'` and `managerId` itself (`delegation.ts:108-117`) | source-verified |
| No second owner can exist | `assertOrgHierarchy` throws `duplicate owner worker id W-owner` when an employed `W-owner` is persisted in `labour.workers` (`delegation.ts:144-153`) | source-verified |
| Labour/delegation tools registered | `laborToolEntries` (`src/farmbench/tools/registry/labor.ts`), `laborPayrollToolEntries` (`.../labor-payroll.ts`), `delegationToolEntries` (`.../delegation.ts`) | source-verified |
| No placeholder registration | Owner is an operator id, not a tool name; no owner-specific entry exists to shadow another | source-verified |

## Trace

- Public tool/action: scheduler work-order tools plus `get_org_chart`, `get_delegation_status`, `get_task_queue`, `verify_task`, `delegate_work_order`, `get_owner_status`.
- Registry entry: `delegationToolEntries`, `laborToolEntries`, `laborPayrollToolEntries`.
- Schema: per-tool fallback/required-argument schemas assembled by `exportToolSchemas`.
- Availability predicate: `availableToolsForState`.
- Handler: delegation/labour handlers.
- Engine mutation: `orgChart`, `delegateWorkOrder`, `verifyTask`.
- Scheduler/Night caller: `createSchedulerSystem`, `advanceDelegationNight`.
- Persisted state/invariants: `orgChart` is derived from `workerSeams[].managerId`; `assertOrgHierarchy`.
- Observation/alert: `delegationView` (`delegation.ts`).
- Ledger/NAV settlement: none at this stage.
- Exact source symbols: `ORG_OWNER_ID`, `orgChart`, `assertOrgHierarchy`.
- Evidence class: source-verified.

## Assessment

Pass. The owner is exposed as the root operator with exactly one identity. There is no separate "owner tool", which is correct for an operator entity, but discovery depends entirely on the observation tools above.
