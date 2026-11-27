# Verification ledger — flower cutting crew

Seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks.

| Claim | Evidence class | Result |
|---|---|---|
| No flower-cutting specialty | source-verified | `workforce.ts#WORKER_SPECIALTIES:29-34` |
| No flower-cut work-order operation or mapping | source-verified | `work-orders.ts:16-45`, `scheduler/index.ts:234-254` |
| No `stemCutRate` / per-cut hours | source-verified | repository-wide search; `labor-system.ts:746,880-898` |
| Flower cut persists grade/bunches and uses skill | source-verified | `crop-completion.ts#applyFlowerHarvestCompletion:1250-1427` |
| Owner labour posted at 0 hours | source-verified | `labor-system.ts:839` |
| PPE/heat/filing/injury mechanics are live | source-verified | `labour-compliance.ts`, `safety-system.ts`, `labor-system.ts:218-220,360,938` |
| No cut-specific task/duty kind | source-verified | `task-assignments.ts:55-130`, `workforce.ts:296-320` |
| Invariants run every tick | source-verified | `tick.ts#runTick` |
| Four-window profitability with booked hours | not re-probed | no dispatcher probe authorized |
| Misspelled `labor-management.ts` citation | source-verified (drift) | live authority is `labour-management.ts` |

No `bun test`, full check chain or live model provider was invoked. No files outside this output folder were modified.
