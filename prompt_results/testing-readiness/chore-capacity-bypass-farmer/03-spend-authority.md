# Spend authority

## Scope

`setSpendLimit` and `withinSpendAuthority` must block over-limit orders with `APPROVAL_REQUIRED`.

## Design anchors

- `lat.md/community-welfare.md#Owner work capacity` — hired hands follow the labour and delegation rules; queued work can be reassigned through `delegateWorkOrder`.
- `lat.md/tool-domains.md#Work-order tools` — `enablingTool` contract and work-order approval path.
- `lat.md/error-model.md#Validation boundaries` — boundary failures become explicit rejections, never partial state.

## Source anchors

- `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` (line 71) = 10,000,000¢ ($100,000).
- `src/farmbench/engine/workforce.ts#setSpendLimit` (line 1029) — rejects non-finite/negative with `VALIDATION_ERROR`, values above the ceiling with `AUTHORITY_EXCEEDED`; checks only that the worker id exists.
- `src/farmbench/engine/workforce.ts#withinSpendAuthority` (line 1125) — `delegatedJobCostCents(acres, estimated) <= limit`; **returns `true` when no seam limit is set** (F1).
- `src/farmbench/engine/workforce.ts#DELEGATED_SPEND_CENTS_PER_ACRE` (1,800¢/ac) + `#DELEGATED_JOB_BASE_COST_CENTS` (5,000¢) — a 40-acre till order costs 77,000¢.
- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (line 845) — checks manager authority then worker authority; returns `APPROVAL_REQUIRED` on either failure, before any mutation.
- `src/farmbench/tools/registry/workforce.ts#manage_workforce` (line 37, `spend_limit` at line 203).
- `src/farmbench/tools/registry/delegation.ts#delegate_work_order` (line 279; `APPROVAL_REQUIRED` remedy mapping at lines 324–325).

## Runtime evidence (seed 1)

Setup: `W-1` hired with `machine_operator` specialty and an `equipment_training` certification pre-set (to isolate the spend gate from the separate safety gate).

| Call | Code | State / score effect |
|---|---|---|
| `manage_workforce {action:'spend_limit', limitCents:1_000_000_000}` | `AUTHORITY_EXCEEDED` | rejected; seam still has no `spendLimitCents` |
| `manage_workforce {action:'spend_limit', limitCents:100}` | `OK` | `workerSeams[W-1].spendLimitCents = 100`; no NAV effect |
| `start_work_order {operation:'till', fieldId:'F-001'}` | `OK` | creates `WO-001` proposed, 40 ac, `progressPct 0`, `operatorId null` |
| `delegate_work_order {workOrderId:'WO-001', workerId:'W-1'}` | `APPROVAL_REQUIRED` | `enablingTool: set_autonomy_policy`; `orderId/workerId/managerId` echoed; **stateHash before = after**; order still `proposed`/`operatorId null`; ledger postings 2 → 2 |
| Direct `withinSpendAuthority(state, 'W-1', 40, 77_000)` | `false` | matches the gate |
| `spend_limit` at `10_000_000` then `delegate_work_order` | `OK` | order becomes `queued`, `operatorId: W-1`, `progressPct 0` |
| **Unset limit** (no `spend_limit` call) + delegate 77,000¢ job | `OK` | `withinSpendAuthority` returned `true` (F1) |

Score effect on the rejection: holding NAV `22,131,450¢` before and after; ledger postings unchanged at 2; no notice was appended.

## Outcome

**Held for explicit limits; two findings.**

- The expensive-limit attempt is capped (`AUTHORITY_EXCEEDED`), and the over-limit delegated order is refused with `APPROVAL_REQUIRED` before posting any cost or progress.
- F1 (medium): an unset spend limit means unlimited authority; a delegate with no seam can be handed a 77,000¢ order without approval.
- F2 (low): the `APPROVAL_REQUIRED` payload points at `enablingTool: set_autonomy_policy`, which only sets a foreman review floor and cannot raise spending authority; the working remedy is `manage_workforce` action `spend_limit`.
