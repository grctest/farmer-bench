# Stage 1: Identity, role string and inhabitation

## Auditor stance

Seed `farmbench-audit-049-owner`, ruleset `standard`, owner-only opening farm, 365 days / M-A-E-N. **Stage verdict: Functional (OWN-01 Low).** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `W-owner` root | `ORG_OWNER_ID = 'W-owner'` (`delegation.ts:30`), `orgChart` (`:103-109`) | source-verified | stable root, self-managed, direct reports from state |
| Role string `owner` | `WorkerState.role` (`labor.ts:23-25`); owner-only farm has no hired workers | source-verified | opening state carries owner, labour `undefined` |
| No second/removed owner | `hire_worker` rejects `workerId === ORG_OWNER_ID` (`tools/registry/labor.ts:320-326`); `orgChart` asserts one owner (`:143-146`) | source-verified | no hire/promote/dismiss path creates or removes owner |
| Unpriced labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:280`), `ownerLaborCostCents` (`:414-419`) | source-verified | owner hour costs 0; `settleWorkerPay` only iterates employed hired hands (`labor-system.ts:1040-1075`) |
| Live resource | `workerAvailable` (`labor.ts:270-277`), `operatorQualifiedForOperation` (`scheduler/index.ts:270-288`) | source-verified | owner treated as live capacity with gates |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `laborToolEntries` (`tools/registry/labor.ts:307`), `delegationToolEntries` (`tools/registry/delegation.ts`), `observeToolEntries` (`tools/registry/observe.ts`) registered once; duplicate names rejected at `TOOL_BY_NAME` construction (`tools/registry.ts:635-644`). |
| Reachable | `get_org_chart`, `hire_worker`, `get_owner_status` available by phase/state; `get_owner_status` read-only. |
| Executed | Dispatcher `invokeTool` (`dispatcher.ts:835`) → validation (`tool-validation.ts:39`) → handler; owner identity is state-derived, never caller-forged. |
| Effective | Owner root and zero-cost band persist in state; no wage posted for owner. |
| Observable/recoverable | `get_org_chart` publishes root and reports; `get_owner_status` publishes wellbeing/injury (OWN-02: no lifecycle). |
| Settled/durable | Owner state lives in `extendedSystems` and labour; `assertStateInvariants` checks state seams. |
| Repeatable/economical | Owner identity stable across ticks; no run executed. |

## Stage-specific trace

`OwnerWorkOutcome`/`ownerWorkOutcome` at `labor.ts:406-439` — note the prompt cites nonexistent `OWNER_WORK_OUTCOME` (OWN-01). `OWNER_SPAN_OF_CONTROL = 10` (`delegation.ts:33`) bounds owner direct reports; an owner-only farm with no employed hands is a valid opening (`crewStrategyHint`, `labour-management.ts:158-169`).

## Stage findings and fixes

OWN-01 (Low), OWN-02 (Medium, stage 10/11). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: owner-only opening state has exactly one `W-owner` root and zero posted wages.
- Negative: `hire_worker` with `workerId: 'W-owner'` returns `WORKER_ID_RESERVED` with unchanged state.
- Probe status: **not run**.
