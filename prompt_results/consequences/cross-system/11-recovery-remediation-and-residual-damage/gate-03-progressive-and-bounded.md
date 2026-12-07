# Gate 3 — Progressive and bounded

**Verdict: pass.**

Cure, withdrawal, drying, parts/downtime and replacement lead time are bounded with integer settlement and no arbitrary instant reset.

| Field | Trace |
|---|---|
| Public tool/action and schema | treatment, dry, repair, replant |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `livestock-health.ts#withdrawalTicksRemaining`, `#isWithdrawalComplete`; `drying.ts#estimateDrying` (dry-matter-preserving shrink, capped); `machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`; `perennial-blocks.ts#removeBlock` |
| Scheduler/Night caller | withdrawal/ready clocks advance with ticks |
| Persisted state | startedTick, withdrawalTicks, readyTick, moisturePct, block yield history |
| Observation/alert | withdrawal countdown, shop ready |
| Recovery action | observe the course, then sell/complete |
| Buyer/disposal gate | hold blocks early sale |
| Ledger/NAV settlement | costs rounded to integer cents at posting |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`; `src/farmbench/engine/drying.ts#estimateDrying` |
| Evidence class | source-verified |

Notes: `estimateDrying` computes shrink as `(100-moisture)/(100-target)` and costs the wet bushels; it does not instantly relabel a wet lot as dry.
