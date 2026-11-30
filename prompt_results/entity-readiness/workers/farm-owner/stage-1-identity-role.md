# Stage 1 — Identity, role string and inhabitation (owner)

Scope: verify `W-owner` is the stable root, role string `owner`, owner-only opening valid, and labour unpriced. `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `W-owner` root | `ORG_OWNER_ID` (`delegation.ts:30`), `orgChart` (`:103`) | source-verified | stable self-managed root |
| Role string `owner` | `WorkerState.role` (`labor.ts:57`); owner-only opening | source-verified | no hired worker required |
| No second/removed owner | `hire_worker` rejects reserved id (`tools/registry/labor.ts:322-328`) | source-verified | no role mutation path for owner |
| Unpriced labour | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:428`), `ownerLaborCostCents` (`:562-567`) | source-verified | every owner hour costs 0 |
| Live resource | `workerAvailable` (`labor.ts:418-425`), `operatorQualifiedForOperation` (`scheduler/index.ts:280-289`) | source-verified | owner gates as live capacity |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `get_org_chart`, `hire_worker`, `get_owner_status` (read-only) |
| Registration / availability | `laborToolEntries`, `delegationToolEntries`, `observeToolEntries`; names deduped at `registry.ts:636-645` |
| Handler | inline handlers in respective registries |
| Engine mutation | owner identity is state-derived, never caller-forged |
| Scheduler/Night caller | `createLaborSystem` Night pass (`labor-system.ts:719`) |
| Persisted state / invariants | `extendedSystems.ownerLifecycle`, labour seams; `assertStateInvariants` |
| Observation / alert | `get_owner_status` (OWN-02: no lifecycle), `buildObservation` (has lifecycle) |
| Ledger/NAV settlement | no wage posted for owner (`settleWorkerPay` iterates employed hired hands only) |
| Evidence class | source-verified (no runtime probe) |

## Findings

OWN-01 (Low), OWN-02 (Medium, stages 10/11). `OwnerWorkOutcome`/`ownerWorkOutcome` at `labor.ts:554/573`. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: owner-only opening has exactly one `W-owner` root and zero owner wages.
- Negative: `hire_worker` with `workerId:'W-owner'` returns `WORKER_ID_RESERVED` unchanged.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `OWN-01`, `OWN-02`. No runtime provider or full suite was run.
