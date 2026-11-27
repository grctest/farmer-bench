# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Rejection codes are specific and mostly non-destructive, enabling tools are disclosed, and idempotency prevents double-charge on replay. But the headline "unattached/underpowered" rejection is not reliably raised (FC-01) and repeated attach cycles add switch distance without an hour charge (FC-12). Runtime not re-probed.

## Persona trace

The agent drives eight guard paths — underpowered tractor, no-till refusal, wet/frozen field, missing operator, grounded/broken cultivator, failed cold start, rejected repair, failed auction — and expects specific non-destructive codes, an enabling-tool hint, and a retry that rebinds tractor/field without double fuel or double till.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `start_work_order`, `activate_work_order`, `refuel`, `repair_machine`, `list/settle/relist_machine_auction`; schemas admit the guard arguments (`input-schema-fallbacks.json`) | source-verified | Exposed | Pass |
| Registration / availability predicate | each registered once; phase M/A/E; `availableToolsForState` filters domain prerequisites (`tools/registry.ts:498-517`) | source-verified | Reachable | Pass |
| Handler | `createOperationWorkOrder` returns `TILLAGE_SYSTEM_CONFLICT` (`registry-work-orders.ts:203-213`); `activateOperationWorkOrder` returns capability code (`registry-work-order-activation.ts:561-570`); `repair_machine` returns `INSUFFICIENT_CASH`/`PARTS_UNAVAILABLE`/`INSUFFICIENT_SKILL` before mutation (`machinery-repair.ts:197-199,123-132,108-114`); auction returns `NEEDS_RELIST`/`AUCTION_CLOSED` (`machinery-auction.ts:131-147`) | source-verified | Executed / Observable | Pass |
| Engine mutation | Rejections return `state` unchanged; `applyEffects` only runs after all guards (`machinery.ts:463-483`, `machinery-repair.ts:236-262`); failed reserve settlement keeps `complete` status with `settlementFailedReason` (`scheduler/index.ts:114-143`) | source-verified | Effective | Pass |
| Scheduler / Night caller | Non-trafficable pause (`scheduler/index.ts:549-565`), breakdown pause (`machinery-system.ts:262-290`), dry-tank pause (`:276-288`), paused-order recovery alerts referencing `repair_machine`+`activate_work_order` (`lat.md/tools#Observations`) | source-verified | Effective | Pass |
| Persisted state + invariants | paused statuses and reasons persist (`work-orders.ts:59-74`); cash/ledger invariant rechecked each tick (`invariants.ts:698-700`) | source-verified | Settled | Pass |
| Observation / alert | `buildObservation` names enabling tools and next steps; `enabling-tool-integrity` validates references (`engine/enabling-tool-integrity.ts`, installed at `registry.ts:444`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | Idempotency key = callId + content hash of name/args/phase/day/year (`dispatcher.ts:774-793`); validation before handler (`:1169-1179`); normalization after validation (`:1385-1389`); no rejected order changes cash/soil/weeds | source-verified | Settled | Pass |
| Exact weak guard | `machineCapabilityVerdict` till branch lacks attachment/hp enforcement unless caller passes `attachmentId` (`machine-capability.ts:108-126`; `registry-work-order-activation.ts:764-862`) — underpowered/no-attachment case silently succeeds (FC-01) | source-verified | Effective | Fail |

## Full trace

1. **Public tool/action + schema**: guard arguments are expressible; rejection codes are in the canonical `ToolResultCode` union (`tool-codes.ts`), and unknown codes fail loudly at the dispatcher seam.
2. **Registration/availability**: no shadow registrations for guards.
3. **Handler → engine mutation**: every guard returns before `applyEffects`; `assertStateInvariants` runs on the reconciled state each tick.
4. **Scheduler/Night caller**: weather/operator pauses carry reasons; a repaired machine can auto-resume only through the explicit, gated recovery path.
5. **Persisted state/invariants**: paused work orders and failed-auction listing status persist; nothing is silently dropped.
6. **Observation/alert**: each rejection carries a specific code and, where relevant, `enablingTool`.
7. **Ledger/NAV**: dispatcher idempotency and one-shot posting prevent double cash/soil effects on retries; the only double-charge risk is repeated attach distance (FC-12).
8. **Evidence class**: all `source-verified`; no runtime probe.

## Gate assessment

Exposed/Reachable/Executed/Observable/Settled Pass; Effective **Fail** for the underpowered/unattached guard (FC-01); Repeatable source-pass with residual (FC-12), runtime not re-probed. Wet/frozen, no-till, operator, grounded, dry-tank, repair and auction guards are specific and non-destructive.
