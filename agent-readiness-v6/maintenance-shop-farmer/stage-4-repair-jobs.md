# Stage 4 — Repair jobs

## Stage verdict

Partially functional. Shop open/complete and dealer/yard repair enforce part/bay/cash gates and ground machines with recovery; bay capacity is a fixed constant and no runtime replay of work-order pause/resume was executed (source-verified; runtime not re-probed).

## Scope

Verify `manage_shop action=open|complete` versus `repair_machine vendor=dealer|yard`: parts/bay/skill/cash gates, quote basis, downtime, out-of-service state, condition gain, completion idempotency and work-order pause/resume recovery.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_shop` in `src/farmbench/tools/registry/shop.ts#shopToolEntries` (:57, :77); `repair_machine` in `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `machineId`, `vendor`, `parts` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | Shop open/complete and repair invokes. | source-verified |
| Engine mutation | `src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`; `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#readyTickAfterDays`, `#repairQuoteCents`, `#dealerRepairQuoteCents`; `DEFAULT_SHOP_BAY_HOURS = 16` at `shop.ts:35`. | source-verified |
| Scheduler / Night caller | Downtime ticks down; machine returns ready. | source-verified |
| Persisted state / invariants | `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`; `assertStateInvariants`. | source-verified |
| Observation | Shop status and alerts for stalled jobs. | source-verified |
| Ledger / NAV / scoring | Repair cost via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

An agent opens a job with parts and bay hours available; the machine is grounded, `completeRepairJob` raises condition once and posts the quote-based cost, then the machine returns to service.

## Negative / guard path

Missing parts/bay/cash rejects opening; an early or duplicate completion is rejected; a grounded machine pauses its work order. The bay cap has no upgrade tool (MSH-08).

## Citations

`src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`, `DEFAULT_SHOP_BAY_HOURS` (:35); `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#repairQuoteCents`, `#dealerRepairQuoteCents`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`.

## Stage findings

- **MSH-08 — Low — still-open:** fixed 16-hour bay cap with no setter; see findings-and-fixes.md.
