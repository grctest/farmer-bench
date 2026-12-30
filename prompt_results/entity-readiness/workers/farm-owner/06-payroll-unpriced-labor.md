# 06 — Payroll and unpriced labour

**Stage verdict: pass (with the caller-side guarantee caveat, F-09).**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| `settleWorkerPay` skips owner | `advanceOwnerWellbeingTick` skips `worker.id === ORG_OWNER_ID` at `labor-system.ts:733-741` (returns `payAccruedCents: 0`, `lastSettledPayCents: ownerLaborCostCents(...)=0`) before `settleWorkerPay` is called (`:1000`) | source-verified |
| Owner wage expense never posted | `pay_payroll` settles only `state.labour.wagesPayableCents`; owner is absent from `labour.workers`, so no owner share enters the `labor` debit (`tools/registry/labor-payroll.ts:19-180`) | source-verified |
| Hired wages settle once | `pay_payroll` is the single debit of `wagesPayableCents`; same-day call draws down `payAccruedCents` (`labor-payroll.ts:19-180`; `labor-system.ts:1000-1005`) | source-verified |
| Owner hours visible without wage | `ownerHoursForState` / `get_action_capacity` / `get_owner_status` publish hours, overtime hours and budget; no ledger entry for them | `capacity.ts:562-581`, `observe.ts:6520` |
| Owner-only farm books | No owner wage liability exists; `Wages payable` bucket only reads `labour.wagesPayableCents` and worker withholdings (`scoring.ts:1700-1705`) | source-verified |
| Unpriced constant | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0` (`labor.ts:532`) — defined, exported, **no live consumer** (F-09) | source-verified |
| `settleWorkerPay` owner guard | none in the function itself (`labor.ts:402-459`) — the guarantee is caller-side (F-09) | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `pay_payroll`, `get_action_capacity`, `get_owner_status` | `TOOL_REGISTRY` |
| Reachable | yes — `pay_payroll` when wages payable > 0 | `labor-payroll.ts:27-42` |
| Executed | yes — `pay_payroll` posts one balanced ledger entry | `labor-payroll.ts:95-130` |
| Effective | yes — owner accrues no wage; ledger cost zero | source-verified |
| Observable | yes — wages payable on obs; owner hours separately | `observe.ts` |
| Settled / durable | yes — `wagesPayableCents` reconciled nightly and in liabilities | `scoring.ts:1700` |
| Repeatable | not re-probed | — |

## Gaps

- **F-09 (Low):** zero-wage guarantee is caller-side; `settleWorkerPay` lacks an owner guard
  and the published constant has no consumer.
