# Stage 8 — Cancellation, penalties and failure modes

**Verdict: Partially functional.** Rejection paths are specific and non-destructive, but there is no cancel-order or return-machine action, and a repeat financed purchase can crash the harness through a recycled loan id.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | No `cancel_machine_order` / `return_machine` tool is registered; `cancel_work_order` is for field work orders only. |
| Reachable | Pass | Failure paths return the unmodified `state`. |
| Executed | Pass (source-verified) | Rejections are code-typed and classified to `rejected`/`HARNESS_ERROR` as appropriate. |
| Effective | Partial | Failed paths cannot mint cash or deliver a machine; cancellation has no implementation (ED-06). |
| Observable + recoverable | Partial | Specific codes exist, but no recovery path for an already-placed order. |
| Settled + durable | Pass | Auction relist fee posts once; failed paths post nothing. |
| Repeatable + economical | Fail on repeat | ED-01 yields `HARNESS_ERROR` on a legitimate second financed cycle after a sale. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine`, `repair_machine`, `relist_machine_auction` with specific rejection codes; no cancel/return tool found | `src/farmbench/tools/registry/machinery.ts:309`; `src/farmbench/tools/registry/machinery-repair.ts:33`; `src/farmbench/tools/registry/machinery-auction.ts:321`; repository-wide name search | source-verified |
| Registration / availability | Relevant tools phase `M/A/E`; `cancel_work_order` belongs to scheduler domain and cannot cancel a machine order | `src/farmbench/tools/registry/scheduler.ts`; `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | `UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `DUPLICATE_MACHINE`, `LOAN_LIMIT_EXCEEDED`, `INSUFFICIENT_CASH`, `UNKNOWN_LISTING`, `AUCTION_STATE`, `NEEDS_RELIST`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | `machinery.ts:321-424, 523-547`; `machinery-auction.ts:128-173, 334-362` | source-verified |
| Engine mutation on failure | Handler returns original `state` (no loan, no machine, no posting) | `machinery.ts:374-424`; `machinery-repair.ts:197-199` | source-verified |
| Scheduler / Night caller | None for cancellation | `src/farmbench/engine/tick.ts:26-43` | source-verified |
| Persisted state + invariants | Sold machine removed; term loan remains; id history not persisted | `src/farmbench/engine/equipment-acquisition.ts:47-68`; `src/farmbench/core/ids.ts:117-131` | source-verified |
| Observation / alert | `reason`/`enablingTool` on lien and relist rejections; no cancel enabling tool | `machinery.ts:530-538`; `machinery-auction.ts:206-221, 352-362` | source-verified |
| Ledger / NAV settlement | No posting on rejections; relist fee once; sale posts once | `machinery-auction.ts:381-405`; `machinery.ts:597-610` | source-verified |
| Error classification | Unexpected `TypeError`/`RangeError` from handler → `HARNESS_ERROR`, `harness:true` | `src/farmbench/tools/tool-codes.ts:667-681`; `src/farmbench/runner/dispatcher.ts:1390-1406` | source-verified |

## Full trace

Failure paths are non-destructive: `buy_machine` validates equipment/options/loan/cash before any applyEffects (`machinery.ts:317-424`); `repair_machine` validates machine, condition gain, vendor, operator and parts before debiting (`machinery-repair.ts:41-199`); `settle_machine_auction` gates on `UNKNOWN_LISTING`, `AUCTION_CLOSED`, `NEEDS_RELIST`, lien and work-order binding (`machinery-auction.ts:123-173`). `relist_machine_auction` requires `status === 'not_sold'`, checks cash, and posts 7,500¢ once (`:337-412`). Rejection codes are specific and classified by `toolStatusForCode`.

Two gaps: (1) there is no registered tool to cancel a placed machine order or return a delivered machine, so "cancelling an order" and "returned machine" have no defined handler outcome (ED-06); (2) ED-01 — after selling a financed machine, `nextSequenceNumber` can reuse its `machineId`, and `issueTermLoan` throws `TypeError('term loan <id> already exists')` (`src/farmbench/engine/finance.ts:388-390`), which `classifyToolError` maps to `HARNESS_ERROR` (`tool-codes.ts:680`) and the dispatcher records as a harness fault (`dispatcher.ts:1391-1405`). This fails the repeatability gate.
