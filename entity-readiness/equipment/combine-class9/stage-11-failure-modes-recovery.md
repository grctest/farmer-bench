# Stage 11 — Failure modes and recovery

Verdict: **Partially functional**. Most rejections are specific and non-destructive with an actionable next tool and no rollback hazard; rock downtime and combine-setting failures do not behave as advertised.

## Evidence matrix

| Failure mode | Rejection / behavior | Evidence class | Source symbol(s) |
|---|---|---|---|
| Breakdown | `outOfService`, `readyTick`, bound orders paused; alert names `repair_machine` + `activate_work_order` | source-verified | `engine/machinery-system.ts:229-290`; `engine/observe-alerts.ts#noticeEnablingTool` |
| Empty tank | `pauseWorkOrder` reason `machine refuel — tank dry`; `FUEL_RESERVE_LOW` notice → `refuel` | source-verified | `machinery-system.ts:255,276-289,923-952` |
| Full grain tank | **No rejection / no state** (CC9-002) | source-verified | no tank state or `unload_grain` tool |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` at order creation and activation; enabling tool `configure_machine` | source-verified | `tools/registry-work-order-harvest.ts:144`; `engine/scheduler/machine-capability.ts:142-218` |
| Out-of-window settings | Silently accepted; loss via different model, no specific rejection | source-verified | `tools/registry-work-order-harvest.ts:182-218`; `engine/harvest.ts:189-239` |
| Overdue calibration | `CALIBRATION_STATUS` notice + 5% fuel uplift; no graded-bushel consequence | source-verified | `engine/machinery-system.ts:334-353`; `engine/calibration.ts:257-266` |
| Rock ingestion | 25,000¢ posted; `readyTick` set but machine not grounded (CC9-003) | source-verified | `engine/harvest.ts:357-374`; `engine/crop-completion.ts:1003-1017,1336-1347` |
| Muddy / frozen field | Wear/fuel multipliers applied; grounding via `machineCapabilityVerdict` | source-verified | `engine/machinery.ts:95-140`; `machine-capability.ts:81-92` |
| Cold-start refusal | Probabilistic 0.25 added to breakdown odds → `outOfService`; `FUEL_GELLING_RISK` notice | source-verified | `engine/machinery.ts:998-1004`; `machinery-system.ts:182-185,205-217,867-917` |
| Missing parts | `PARTS_UNAVAILABLE` (yard) / `partsStatus:'ordered'` + 5-day peak delay (dealer) | source-verified | `tools/registry/machinery-repair.ts:119-157,163-176` |
| 35-day-lead acquisition after harvest | `MACHINE_NOT_DELIVERED` at activation; `availableDay`/`delivered` disclosed | source-verified | `machine-capability.ts:93-104`; `tools/registry/machinery.ts:249-255` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'` | source-verified | `tools/registry/machinery.ts:526-540`; `machinery-auction.ts:158-173,348-363` |

## Full trace

**Public tool / action + exact schema.** Rejection-producing tools: `refuel`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `buy_machine`, `sell_machine`, auction tools, `activate_work_order`, `harvest_field`. All use generated closed schemas with aliases (`tools/registry.ts:243-256`, fallback keys); domain rejections map to `rejected` via `tools/tool-codes.ts#DOMAIN_REJECTION_CODES`.

**Registration / availability predicate.** See Stages 1–10; each recovery tool is provider-visible and phase-gated `M/A/E` (maintenance `E`). No placeholder/shadow registrations.

**Handler → engine mutation on rejection.** Every cited handler returns `{ state, code, data }` **without** mutating state on its rejection branch (e.g. `machinery-configure.ts:76-87,92-138,154-160`; `machinery-logistics.ts:195-205,251-257,343-357`; `machinery-repair.ts:45-59,98-115,123-131,197-199`; `machinery.ts:321-363,418-424,523-540`). `invokeTool` (`runner/dispatcher.ts:798-867`) caches results but commits state only for successful envelopes; `invokeBatch` rolls back transactionally (`:1590-1644`). Therefore a rejected harvest rolls back without minting a lot or consuming hours/cash/inventory — source-verified, not runtime-probed.

**Scheduler / Night caller.** Recovery paths are agent-driven (`refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `configure_machine`, `calibrate_equipment`, `release_lien`); Night passes only elapse downtime/deliveries/lay-up and do not auto-resume work orders (`machinery-system.ts:301-314`, `completeReadyRepairs` at `:493-533`). `lat.md/tools.md` documents the non-auto-resume rule and the paused-order recovery alert.

**Persisted state + invariants.** Rejection branches leave seed fields untouched; invariants re-run on persisted reads (`engine/state/invariants.ts:89`), so a rejected call cannot leave invalid machine/auction/seam state.

**Observation / alert.** `buildObservation` (`engine/observe.ts:1669`) publishes notices/deadlines; `noticeEnablingTool` (`engine/observe-alerts.ts`) attaches next tools; `get_machinery_status` and `get_contractor_market` expose readiness.

**Ledger / NAV settlement.** No ledger post on rejection branches (all `applyEffects` calls occur after validation). Rejected harvest mints no lot, so no receivable/NAV change.

**Exact source symbols.** `engine/machinery-system.ts:229-290,867-952`; `engine/machinery.ts:998-1004`; `engine/harvest.ts:357-374`; `engine/crop-completion.ts:1003-1017`; `tools/registry/machinery-configure.ts:76-160`; `tools/registry/machinery-logistics.ts:195-368`; `tools/registry/machinery-repair.ts:45-199`; `tools/registry/machinery.ts:526-540`; `runner/dispatcher.ts:798-867,1590-1644`; `engine/observe-alerts.ts#noticeEnablingTool`.

**Evidence class.** `source-verified` throughout; rollback claim is source-derived, **not runtime-probed**.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✗ for full-grain-tank, settings, rock downtime (CC9-002/003/006) · Observable+recoverable ✗ for those three · Settled+durable ✓ (non-destructive rejections) · Repeatable ✓.
