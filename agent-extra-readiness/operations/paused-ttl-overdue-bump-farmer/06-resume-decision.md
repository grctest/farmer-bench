# Stage 6 — Resume decision

## Question

Does `autoResumeDecision` follow bounded resume rules instead of a generic, non-mutating cancel — and is it actually wired into the paths that mutate state?

## Intended contract (docs)

`lat.md/scheduler.md#Carry-over and resume` (line 41): "`autoResumeDecision` is the re-validation state machine: a closed window cancels with a sunk-cost booking, an operator pause is never auto-resumed, and unmet gates hold the order until fresh conditions are observed." `carry-over.ts:323-329` repeats the ordering: 21-day cap and closed window cancel, operator pause never auto-resumed, unmet gates hold, then resume.

## What works

- The pure decision function encodes the intended ordering and is correct in isolation. Probe `probe-ops13.ts` `autoResumeDecision` on a seed-1 opening: age 20 → `resume`, age 21 → `resume`, age 22 → `cancel`; `windowOpen:false` → `cancel`; `status:'paused_operator'` → `hold`.
- It has real callers (contradicting the stale claim in `lat.md/agent-readiness.md:15,83`): `engine/scheduler/index.ts:1098` (`autoResumePlan` → `carry-over.ts:393`) and `tools/registry/scheduler.ts:898` (`get_work_order_resume`) and `:1029` (`resume_work_order`). The public barrels also export it (`public/engine.ts:309`, `public/engine-operations.ts:152`, `api-manifest.json:272`).
- The read path `get_work_order_resume` surfaces the decision (`allowed`, `action`, `decisionCode`, `reason`, `sunkCostCents`, `autoCancelPausedDays`) to the agent (`scheduler.ts:903-917`).

## What is broken or missing for an AI agent

- **The night path computes the decision but discards it.** `index.ts:1098-1104` builds `autoResumePlan` with `windowOpen: true` hardcoded (`:1100`); `:1105-1107` only counts `decision.action === 'resume'` into `plannedResumes`, which is written to `resumeTelemetry` (`:1114-1116`) and never applied. The documented cancel/hold branches cannot change state at night. (Also recorded in `agent-extra-readiness/operations/carryover-resume-farmer/findings-and-fixes.md#F2`.)
- **The cancel branch is a read-only rejection.** `tools/registry/scheduler.ts:1035-1047` returns `{action:'cancel', reason, sunkCostCents}` as a *rejection envelope* with the original `state` unchanged. Probe (inline `--seed 1`): `resume_work_order` on a 25-day paused order → `code WEATHER_WINDOW_CLOSED`, `data.action:'cancel'`, `sunkCostCents:0`, status stays `paused_operator`, ledger postings `1 → 1`. No `cancelWorkOrder`, no `postLedgerEntry`.
- **Generic cancels bypass the decision entirely.** The actual state-mutating cancels use hard-coded reasons `stale_paused_order` (`index.ts:1035`) and `overdue_window_closed` (`:1060`), and the public `cancel_work_order` tool (`scheduler.ts:329`) is available to the agent at any time. The decision's sunk-cost booking is never posted (a `src/`-wide search finds `sunkCostCents` only in `carry-over.ts` construction and tool response echoes).
- **Published policy helpers contradict the live decision.** `autoResumeAllowed` (`operational-rule-helpers.ts:13-18`) returns `pausedKind === 'weather' && windowOpen`, i.e. an operator pause can never resume — contradicted by the working breakdown resume in stage 7. `workOrderResumePriority` (`:8-10`, max priority) and `canResumePausedOrder` (`commercial-helpers.ts:81`) have no production callers; they are re-exported by `public/engine.ts:308,913,352` and `public/engine-misc.ts:94,104`, `public/engine-finance.ts:24`, so an agent reading the public API can form a wrong policy.

## Fix

1. Apply `autoResumeDecision` in the night block: on `resume` call `resumeWorkOrder`, on `cancel` call `cancelWorkOrder` + `postLedgerEntry(sunkCostCents)`, on `hold` keep paused with a reason notice. Replace hardcoded `windowOpen: true` (`index.ts:1100`) with a derived value.
2. In `resume_work_order` (`scheduler.ts:1035-1047`), execute the `cancel` action instead of only returning it; add a seed-1 regression asserting terminal status and a ledger posting.
3. Delete `workOrderResumePriority` and `canResumePausedOrder` (and their barrel/manifest exports), or wire them to `autoResumeDecision`/`sortPausedOrdersForResume`; replace `autoResumeAllowed` at `scheduler.ts:890` with a derived decision result and mark the legacy no-id response `advisory:true`.
4. Correct the stale `lat.md/agent-readiness.md:15,83` claims to reflect the live callers.

## Evidence citations

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:330-384`, `#autoResumePlan:387-395`; `src/farmbench/engine/scheduler/index.ts:1098-1116`, `:1035`, `:1060`; `src/farmbench/tools/registry/scheduler.ts#resume_work_order:986-1080`, `#get_work_order_resume:849-919`; `src/farmbench/engine/operational-rule-helpers.ts:8-18`; `src/farmbench/engine/commercial-helpers.ts:81`; `lat.md/scheduler.md#Carry-over and resume:41`; `--seed 1` probes `probe-ops13.ts` (`autoResumeDecision`) and the inline non-mutating-cancel probe.
