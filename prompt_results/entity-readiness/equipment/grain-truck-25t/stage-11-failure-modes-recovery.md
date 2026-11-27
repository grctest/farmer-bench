# Stage 11 — Failure modes and recovery (`grain_truck_25t`)

Verdict: **Partially functional**. Most rejection codes are specific and non-destructive with an enabling tool, but three failures remain: no GVW/axle rejection code exists, a failed work-order creation after booking consumption is non-atomic, and the observation fuel view is stale.

## Evidence matrix

| Failure | Code / recovery | Status | Source symbol(s) |
|---|---|---|---|
| Empty tank | `FUEL_RESERVE_LOW`, `machine refuel — tank dry` pause → `refuel` | Confirmed | `engine/machinery-system.ts:276-288,919-952` |
| Breakdown | `MACHINE_BREAKDOWN` → `repair_machine` then `activate_work_order` | Confirmed | `engine/observe-alerts.ts:1495-1550`; `tools/registry/machinery-repair.ts` |
| Missing parts / yard skill | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `NO_OPERATOR` | Confirmed | `tools/registry/machinery-repair.ts:98-132` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` → `release_lien` | Confirmed | `tools/registry/machinery.ts:526-539`; `machinery-auction.ts:158-173` |
| Not at elevator | `NOT_AT_ELEVATOR` → `haul_load` | Confirmed | `tools/registry/logistics.ts:980-990` |
| Slot / queue | `SLOT_REQUIRED`, `SLOT_FULL` (`nextAvailableDay`), `DELIVERY_DEFERRED` | Confirmed | `logistics.ts:689-701,902-912,1067-1080` |
| Over-weight axle / GVW breach | no rejection code | **Gap (GT-002)** | `engine/calibrated-livestock.ts:445-489` (no caller) |
| Out-of-exemption distance | `REGULATORY_BLOCK` via `cdlGateForHaul` | Confirmed | `engine/task-assignments.ts:274-304`; `scheduler/index.ts:293-305` |
| Spring frost axle limit | no rejection code | **Gap (GT-002)** | `engine/calibrated-livestock.ts:476-489` |
| Muddy / untrafficable approach | default pause, `trafficOverride` priced ×1.5 wear/fuel | Confirmed | `engine/scheduler/index.ts:724-728`; `engine/machinery.ts:75-140` |
| Cold-start refusal | 0.25 additive breakdown uplift + `FUEL_GELLING_RISK` → `refuel grade:'winter'` | Confirmed | `engine/machinery-system.ts:181-185,867-917` |
| Failed work-order creation after booking | rejected state still has consumed booking | **Gap (GT-005)** | `tools/registry/logistics.ts:721-753`; `tools/registry-work-orders.ts:184-313` |
| Fuel reserve readout | all machines report 0/0 and counted low | **Gap (GT-007)** | `engine/observe.ts:127-146` |

## Full trace

**Public tool / action + exact schema.** Failure recovery is reached through `refuel` (`tools/registry/machinery-logistics.ts:182-519`), `repair_machine` (`tools/registry/machinery-repair.ts:29-295`), `lay_up_machine` (`:705-810`), `schedule_delivery`/`haul_load`/`settle_elevator` (`tools/registry/logistics.ts`), `release_lien`, `activate_work_order` and `relist_machine_auction`. All schemas are generated closed keys from `tools/registry.ts:243-256` except `lay_up_machine`.

**Registration / availability predicate.** No duplicate registrations (assertion at `registry.ts:431-441`); rejection codes are part of `CANONICAL_TOOL_ERROR_CODES` via `tools/tool-codes.ts`, and `classifyToolError` maps thrown input errors to `VALIDATION_ERROR`/`HARNESS_ERROR` (`dispatcher.ts:1390-1407`).

**Handler → engine mutation (rollback).** Validation failures in `haul_load` return `{ state }` unchanged for unknown field/lot, insufficient inventory, `SLOT_REQUIRED`, insufficient funds (`:628-711`). The same is true of sale/lien rejects. The notable exception: after booking consumption at `:721-741`, `createOperationWorkOrder` may still fail (`FIELD_IS_ENERGY_SITE`, `CAPACITY_EXCEEDED`, etc. at `tools/registry-work-orders.ts:194-313`) and `haul_load` returns `result` whose `result.state` is the mutated `bookedState` (`:753`) — grain, cash and hours are untouched, but the delivery slot is consumed.

**Scheduler / Night caller.** Breakdown/dry pauses come from `createMachinerySystem.run` (`engine/machinery-system.ts:262-290`); recovery requires explicit activation (`autoResumeDecision` in `engine/scheduler/carry-over.ts`). `inventory`/`lotId` validation in `bin_entry` and `applyHaulWorkOrder` throws `TypeError` on unavailable grain (`engine/crop-haul.ts:34-38`) which `classifyToolError` would surface as `HARNESS_ERROR` if invoked through a tool path that bypasses the pre-check.

**Persisted state + invariants.** Rejections leave `outOfService`, `readyTick`, `laidUp`, `scheduled` and inventory seams validated by `assertStateInvariants` (`invariants.ts:795-903`, `invariants-foundation.ts:265-363,539-571`); no rejection writes cash or equipment outside `applyEffects`.

**Observation / alert.** `noticeEnablingTool` (`engine/observe-alerts.ts:1495-1562`) maps breakdown/fuel/lien/cold codes to actionable tools; `tools.md:24` records that a `paused_operator` `machine breakdown` order surfaces both `repair_machine` and `activate_work_order`. `buildObservation`'s `fuel` view is stale (GT-007) but `get_machinery_status` remains a correct fallback.

**Ledger / NAV settlement.** No ledger or NAV mutation on any rejection path; the one non-atomic booking consumption changes only `scheduled` quantity.

**Exact source symbols.** `tools/registry/logistics.ts:617-852,853-932,934-1085`; `tools/registry-work-orders.ts:184-313`; `tools/registry/machinery.ts:526-539`; `tools/registry/machinery-auction.ts:158-173,318-426`; `tools/registry/machinery-logistics.ts:182-519,704-810`; `tools/registry/machinery-repair.ts:98-132`; `engine/machinery-system.ts:181-185,262-290,867-952`; `engine/observe-alerts.ts:921-939,1495-1562`; `engine/observe.ts:127-146`; `engine/task-assignments.ts:274-304`; `engine/calibrated-livestock.ts:445-489`; `runner/dispatcher.ts:1390-1407`.

**Evidence class.** `source-verified` throughout. No runtime probe; "no harness crash" claims are source-level only.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ~ (missing compliance fails, stale observation) · Observable+recoverable ~ (GT-007; enabling tools mostly present) · Settled+durable ✓ · Repeatable ✓.
