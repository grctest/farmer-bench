# 04 — Cover path and urgency premium

**Docs:** `lat.md/machinery-labor.md#Hiring, morale, comp`, `lat.md/scheduler.md#Delegation`. **Source:** `tools/registry/labor.ts:94-95,559-569,682`, `tools/registry/delegation.ts#assign_report`/`#delegate_work_order`/`#verify_task`, `engine/labour-management.ts#hiringCost`/`#resignationRisk`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `hire_worker` short-notice while owner unavailable | `URGENCY_HIRE_PREMIUM_CENTS = 5_000` (`registry/labor.ts:95`) added once at `:562-569`, echoed at `:682` | guarded |
| `assign_task` to a worker | registered in `registry/labor.ts` | guarded |
| `assign_report` to a foreman | registered in `registry/delegation.ts` | guarded |
| `delegate_work_order` while owner down | registered; not in owner-capability map so callable | guarded |
| Premium applied twice | derived per hire call from `isOwnerUnavailable`; no double-post path found | guarded |

## Citation note

The prompt attributes "urgency premium" to `engine/labour-management.ts`; the constant and application are actually in `tools/registry/labor.ts:95,559-569` (`labour-management.ts` owns market depth / `resignationRisk`). Navigation drift only, recorded as LOW in `findings-and-fixes.md`.

## Verdict

**HELD.** Cover path is reachable and the premium is visible in the tool response.
