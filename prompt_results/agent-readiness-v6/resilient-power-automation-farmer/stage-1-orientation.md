# Stage 1 — Orientation

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status`; grid state, generator capacity/fuel, installed load, rule/asset condition, service deadlines, enabling tools.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | four status tools registered once. | source-verified |
| Reachable | phase `'*'` reads. | source-verified |
| Executed | read-only projections. | source-verified |
| Effective | `powerAvailable` + installed load derived; switch condition disclosed. | source-verified |
| Observable/recoverable | `installedSwitchConditionPct`, low-reserve alert, outage alerts with enabling tools. | source-verified |
| Settled/durable | no cash effect. | source-verified |
| Repeatable/economical | stable repeated reads. | source-verified |

## Complete trace
- **Tool/action and schema:** `get_power_status`, `get_automation_status`, `get_infrastructure_status`, `get_machinery_status`.
- **Handler:** `operations.ts#get_power_status:996` (now emits `installedSwitchConditionPct` and purchase-install note).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** `assertInfrastructureState`.
- **Observation/alert:** `observe-alerts.ts` outage/power alerts.
- **Ledger/NAV:** none.
- Exact symbols: src/farmbench/tools/registry/operations.ts#get_power_status:996; src/farmbench/engine/power-system.ts#powerAvailable:155 / #installedAutomationLoadKw:144; src/farmbench/engine/observe-alerts.ts:1158,1911.

## Positive path
Read power/automation status before an outage; see fuel, load and switch condition.

## Negative / guard path
Read with no generator asset; assert status names the missing transfer switch (now disclosed).

## Findings raised in this stage
M-39-1 observability half fixed; helper gate remains (Stage 2).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
