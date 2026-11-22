# Stage 5 — Job wiring

Question: are stop rules enforced **inside the actual spray job loop** — creation, activation, progression, settlement? **No.** The ticket's `stopRule` is parsed, persisted, and then ignored by every live stage of the work order.

## What works

- The spray work order is a real, capacity-bound operation. `createOperationWorkOrder(..., 'spray', ...)` (`src/farmbench/tools/registry-work-orders.ts:1133-1153`) builds an `effectData.kind:'spray_field'` order; `maybeActivateCropWorkOrder` (`:1155-1158`) binds a machine/operator or queues it ([[lat.md/tool-domains#Work-order tools]], [[lat.md/scheduler#Capacity]]). [[lat.md/scheduler#Work orders]]
- Settlement is real and multi-faceted. `crop-completion.ts:1246` routes completed spray orders to `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts:778-816`), which via `applySprayWorkOrderCore` (`:451-816`) consumes inventory (`L` lots), posts a `crop_protection`/`inventory` ledger entry (`:501-520`), applies over-rate burn (`:523-527`), sub-label resistance (`:540-550`), coverage/drift efficacy (`:554-623`), `sprayDamage` (`:698-709`), REI (`:639-669`), plant-back, weed-seedbank effects, and calls `applySprayDriftComplaints` (`:737`). [[lat.md/crop-operations#Operation handlers]]
- Ticket fields are carried end-to-end into `effectData`: `sprayTicketEffectFields(ticketParsed.ticket)` at `registry-work-orders.ts:1151`, from `extractSprayTicketFields` (`spray-ticket-terms.ts:505-548`). So the data the stop engine would need is present at completion time.
- Legal label cuts are checked at creation via `applySprayLabelChecks` (`registry-work-orders.ts:1115`), and standard jobs are blocked for `BLOCKING_LABEL_REASONS` (`PHI`/`REI`/`PLANT_BACK`/`BUFFER` at `work-order-label-checks.ts:226-227`). [[lat.md/compliance-trade#Application label checks]]

## What is broken or missing for an AI agent

- **F-01/F-02 — no stop gate at any job stage.** `weatherForSprayStop` / `sprayStopBreach` / `priceSprayStopBreach` are absent from `createSprayWorkOrder`, `maybeActivateCropWorkOrder`, `advanceWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`), the scheduler tick (`src/farmbench/engine/scheduler/index.ts#runScheduler`), `applySprayWorkOrder`, and `applyCropWorkOrderCompletion`. There is no `paused_stop_rule` status, no mid-job weather recheck, and no breach charge on completion.
- **F-05 — stored stop rule is a write-only field.** `effectData.stopRule` is written at `registry-work-orders.ts:1151` and is never read by any consumer. A grep of `sprayStopBreach` finds no reference in `crop-completion.ts`, `crop-operations.ts`, or any scheduler file. The persona can set a cutoff and watch it have zero effect.
- **F-05 — creation-time checks are not stop rules.** `applySprayLabelChecks` uses a snapshot `windMph` and `hoursSinceRain` (stage 6), records non-blocking violations, and the caller explicitly books anyway (`registry-work-orders.ts:1113-1114`). It does not consult the ticket cutoff, and the scheduler does not re-evaluate weather as hours pass.
- **F-06 — no recovery affordance.** When weather blocks field work generically, the only agent-facing message is "check conditions and call activate_work_order to resume" (`observe.ts:915-916`); it does not name the cutoff, the breached reason, or a recheck tool. [[lat.md/tools#Observations]]

## How to fix

1. Add a pre-perform stop gate in `src/farmbench/engine/scheduler/index.ts#runScheduler` for `spray` operations: before each progress slice, call `weatherForSprayStop` (completion/control-day weather) + `sprayStopBreach` with the order's `effectData.stopRule`; on breach, set `paused_stop_rule` with `resumeConditions` and a `SPRAY_STOP_BREACH_AVOIDED` notice naming the reason and the `resume_work_order` tool. [[lat.md/scheduler#Scheduling loop]]
2. At `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, re-check breach before applying chemistry; if breached, route to `priceSprayStopBreach` (stage 3) so the violation and drift complaint are charged, and echo `breached`, `reasons`, and `penaltyCents` in the settlement result.
3. Add `stopRule` to the typed tool schema (stage 1) and emit a tool result field `stopRuleActive: true` on creation so the agent gets positive confirmation that the cutoff is armed.
4. Add a dispatcher-level seeded test: create a spray order with a `stopRule` that the seed guarantees to breach, activate it, advance to completion, and assert a pause or priced breach — not a clean completion.

## Evidence

`src/farmbench/tools/registry-work-orders.ts:1115,1133-1158`; `src/farmbench/engine/crop-completion.ts:1246`; `src/farmbench/engine/crop-operations.ts:451-816,778-816`; `src/farmbench/tools/work-order-label-checks.ts:226-227`; `src/farmbench/engine/observe.ts:896-917`; `src/farmbench/engine/spray-ticket-terms.ts:226-316`. Runtime probe unavailable (environment EIO), see folder README.
