# Stage 6 — Payroll, unpriced labour, and off-farm income

Verdict: **Partially functional**. No owner wage is ever posted and off-farm wage work is blocked by owner unavailability with capped, once-per-phase cash posting. The advertised zero-cost constant is dead code, so the "unpriced band" is enforced by omission.

## Evidence matrix

| Trace element | Current reality (source-verified) | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `pay_payroll` (no owner args; schema generated), `record_ancillary_income` schema keys include `offFarmHours`, `ownerHours`, `wageCentsPerHour`, `fuelCents`, `laborCents`, `travelCents`, `clientId`. | `tools/registry/labor-payroll.ts:14-172`; `tools/registry/finance.ts:1613-1622`; `tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | Payroll tools phase M/A/E; `record_ancillary_income` phase M/A/E; no owner-only gating. | `tools/registry.ts:113-193` | source-verified |
| Handler | `pay_payroll` validates `state.labour` exists and `wagesPayable > 0`; ancillary handler gates wage-only income on `isOwnerUnavailable`, enforces phase/season caps and owner-hour conflict. | `tools/registry/labor-payroll.ts:24-33`; `tools/registry/finance.ts:1630-1647`, `:1753-1809` | source-verified |
| Engine mutation | Night `settleWorkerPay` runs only over `state.labour.workers`; owner absent. Ancillary posts balanced ledger entries for cash and costs. | `engine/labor-system.ts:708-886`; `tools/registry/finance.ts:1891-1944` | source-verified |
| Scheduler/Night caller | `advanceOwnerWellbeingTick` posts disability sick pay once waiting period met; `applyHouseholdNight` zeroes off-farm income when owner unavailable. | `engine/labor-system.ts:387-425`, `:466-551` | source-verified |
| Persisted state + invariants | `extendedSystems.ancillary` records phase/season caps; `householdSeam.ownerAvailable`; ledger cash reconciled to `finance.cashCents` each tick. | `engine/state/types.ts:219-225`; `engine/state/invariants.ts:89-104` | source-verified |
| Observation / alert | `get_upcoming_obligations` shows payable wall; higher-severity finance alert when payables exceed cash; `OWNER_SICK_PAY` notice. | `lat.md/finance.md:35` (committed map); `engine/labor-system.ts:413-423` | source-verified / committed-artifact |
| Ledger / NAV settlement | Owner labour: no ledger line. Off-farm income: `cash` debit / income credit, cost lines debited; capped once per phase; scoring reads cash through NAV. | `tools/registry/finance.ts:1891-1944`; `engine/scoring.ts#scoreFarmRun` | source-verified |

## Zero-cost verification

`OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`engine/labor.ts:201`), `ownerLaborCostCents` (`:212`) and `ownerWorkOutcome` (`:223`, returning `costCents: 0`) have **no live caller** outside public barrels (`public/engine.ts:655,672,676`; `public/engine-operations.ts:58-60`). The functional guarantee comes from the owner not being a `WorkerState`: `settleWorkerPay` (`engine/labor.ts:125-167`) is invoked only at `engine/labor-system.ts:865` over hired workers. Thus "owner labour never appears as a cash outflow" is source-verified, but not through the advertised constant.

## Gate assessment

- **Exposed / Reachable / Executed / Effective / Observable / Settled** — pass for payroll skip and capped off-farm posting.
- **Repeatable / economical** — not probed; no fixed-seed season run or NAV reconciliation executed. Structural settlement is source-verified only.

Findings: **FO-03** (High, dead owner-labour helpers), **FO-01** (Critical, fake owner worker would receive wages), **FO-04** (High, unreachable lifecycle means no long-run illness-cover path).
