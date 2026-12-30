# Recovery

## Scope

After a rejection the session remains usable and no half-applied mutation survives.

## Design anchors

- `lat.md/error-model.md#Validation boundaries` — boundary failures become explicit rejections, never partial state; handlers return the original state with the rejection.
- `lat.md/tool-domains.md#Work-order tools` — result codes carry an `enablingTool` remedy so an agent can recover.

## Source anchors

- `src/farmbench/engine/delegation.ts#delegateWorkOrder` (line 845) — all authority/qualification checks return `{ok:false}` without constructing a next state.
- `src/farmbench/tools/registry/delegation.ts#delegate_work_order` (line 279) — uses the caller's `state` for a rejection, so no half-applied mutation is committed.
- `src/farmbench/engine/workforce.ts#setSpendLimit` (line 1029) — returns `{ok:false, state}` on `VALIDATION_ERROR`/`AUTHORITY_EXCEEDED`, leaving the existing seam untouched.
- `src/farmbench/tools/registry/workforce.ts` `spend_limit` branch (line 203) — returns the unchanged state on failure.

## Runtime evidence (seed 1)

Sequence: qualified `W-1`, `spend_limit: 100`, `start_work_order(till F-001)` → `WO-001`, then `delegate_work_order` → `APPROVAL_REQUIRED`.

| Check | Observed |
|---|---|
| `stateHash` before / after rejection | `2ba66838…` / `2ba66838…` (identical) |
| `workerSeams[W-1].spendLimitCents` | `100` before and after |
| `notices.length` | `0` before and after |
| Ledger postings | `2` before, `2` after |
| Order `WO-001` | `proposed`, `operatorId null`, `progressPct 0` before and after |
| Immediate next call `get_work_orders` | `OK` (`status: ok`) |
| Next call `manage_workforce {action:'status', workerId:'W-1'}` | `OK` |
| `roundsLeft` after recovery calls | `5` (session still live) |
| `assertStateInvariants(state)` | valid |
| `AUTHORITY_EXCEEDED` rejection (1e9 limit) | returned the original state; no `spendLimitCents` seam written |

## Outcome

**Held.** Rejected spend/delegation calls are pure refusals: no seam, notice, ledger, order or NAV mutation survives, and the session continues accepting tools.

## Note

The rejection carries `enablingTool: set_autonomy_policy`, which is the wrong recovery tool for a spend refusal (see F2); the session still recovers once the caller learns to use `manage_workforce` action `spend_limit`.
