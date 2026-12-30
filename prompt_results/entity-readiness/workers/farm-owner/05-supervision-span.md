# 05 — Task assignment, supervision and span of control

**Stage verdict: pass.**

## Trace

| Step | Evidence | Evidence class |
|---|---|---|
| Owner is non-replaceable root | `orgChart` prepends owner (`delegation.ts:112-121`); `assignReport` rejects `workerId === ORG_OWNER_ID` with `INVALID_REPORT` (`delegation.ts:240-242`) | source-verified |
| Supervision never assignable | `assignReport` requires `canSupervise(managerId)` (`delegation.ts:243-245`), which only admits owner or an employed foreman (`delegation.ts:61-71`) | source-verified |
| `OWNER_SPAN_OF_CONTROL = 10` | `delegation.ts:38`; enforced by `spanFor` and `assertOrgHierarchy` (`delegation.ts:92-95, 196-215`) | source-verified |
| `FOREMAN_SPAN_OF_CONTROL = 5` strictly smaller | `delegation.ts:42`; `spanFor` returns 5 for foremen (`delegation.ts:93-94`) | source-verified |
| Full span blocks with specific code | `assignReport` returns `SPAN_EXCEEDED` when `directReports(...).length >= spanFor(...)` (`delegation.ts:246-253`) | source-verified |
| Owner review unconditional | `verifyTask` allows `reviewerId === ORG_OWNER_ID` through every foreman-authority branch (`delegation.ts:303-383`) | source-verified |
| Delegation doesn't transfer authority | `verifyTask` restores owner as root reviewer; `foremanOverride` requires `reviewerId === task.managerId`, `autoVerify`, `taskReviewScore >= 0.9` (`delegation.ts:354-362`) | source-verified |
| `delegateWorkOrder` | owner/foreman may delegate; foreman restricted to own reports (`delegation.ts:845-900`); spend bounded by `withinSpendAuthority`/`MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:71,1039`) | source-verified |

## Evidence matrix

| Gate | Present? | Source |
|---|---|---|
| Exposed | yes — `assign_report`, `verify_task`, `get_org_chart`, `get_task_queue`, `delegate_work_order` | `tools/registry/delegation.ts` |
| Reachable | yes (after first hire; `get_org_chart` always) | `delegation.ts:29-139` |
| Executed | yes — hierarchy mutate + invariant check | `delegation.ts:233-261` |
| Effective | yes — span enforced with specific rejection; owner stays root | source-verified |
| Observable | yes — org chart nodes, `owner.directReports`, `spanUsed`, `spanLimit` | `observe.ts:6520-6534` |
| Settled / durable | yes — seams persisted and validated by `assertDelegationState` | `invariants-extra.ts:732` |
| Repeatable | not re-probed | — |

## Gaps

- None functional. **F-14 (Low)** notes `delegateWorkOrder` relies on the optional
  `isQualified` callback for `timeOffDays`/shift-cap, though the registry supplies it.
