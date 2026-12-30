# 12 — Failure modes and recovery

**Verdict: Fully functional (source-verified)** — every guard fails closed with a specific code,
leaves the state unchanged, and (where a remedy exists) names an `enablingTool`. No path found that
mints cash, duplicates the roller, or strands a queued order without an activation step.

## Evidence matrix

| # | Forced guard | Rejection code | Enabling tool | Evidence class | Result |
|---|---|---|---|---|---|
| 1 | Non-trafficable field at booking | `TRAFFICABILITY` (via `workWindowGateForOrder`) | `manage_work_windows` / `install_tile` | source-verified | PASS — order refused; `trafficOverride` forces with priced wear/fuel |
| 2 | Frozen ground mid-order | `FROZEN_GROUND` + `pauseWorkOrder` | `get_field_status` / resume | source-verified | PASS — paused, not silently completed |
| 3 | Missing tractor / bare power unit | `VALIDATION_ERROR` (field `machineId`), `IMPLEMENT_INCOMPATIBLE` | `configure_machine` | source-verified | PASS |
| 4 | Insufficient tractor hp | `IMPLEMENT_INCOMPATIBLE` (`requiredPowerHp: 75`) | `configure_machine` | source-verified | PASS |
| 5 | Missing / exhausted operator | `NO_OPERATOR` / `OPERATOR_EXHAUSTED` | `manage_workforce` / `rest_worker` | source-verified | PASS |
| 6 | Out of fuel | `FUEL_EMPTY` (`fuelTankL <= 5 L`) | `refuel` | source-verified | PASS — and the tick pauses `machine refuel — tank dry` |
| 7 | Grounded (< 40 condition) | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | `repair_machine` | source-verified | PASS — also pauses an active order |
| 8 | Overdue service (100 h / 500 km) | `DUE_SERVICE` | `schedule_maintenance` | source-verified | PASS |
| 9 | Mid-winter cold start (summer diesel) | `COLD_START_REFUSED` (`reason: summer diesel cannot start a cold machine`) | `refuel` | source-verified | PASS — applies to the tank-bearing power unit |
| 10 | Laid-up machine bound | `MACHINE_LAID_UP` | `unlay_machine` | source-verified | PASS |
| 11 | Late post-sowing roll | `ROLL_WINDOW_CLOSED` (`windowDays: 5`) | `manage_work_windows` | source-verified | PASS |
| 12 | Duplicate roller purchase | `DUPLICATE_EQUIPMENT` | `sell_machine` | source-verified | PASS |
| 13 | Insufficient cash to buy/lease | `INSUFFICIENT_CASH` | `borrow_operating_line` | source-verified | PASS |
| 14 | Rejected sale / auction | `LEASED_MACHINE`, `MACHINE_IN_USE`, `SALE_REQUIRES_LIEN_RELEASE`, `ALREADY_LISTED`, `AUCTION_CLOSED`, `NEEDS_RELIST`, `AUCTION_STATE` | `terminate_lease` / `cancel_work_order` / `release_lien` / `relist_machine_auction` | source-verified | PASS |
| 15 | Repair refusals | `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `REPAIR_ALREADY_PENDING`, `MACHINE_AT_FULL_CONDITION`, `ALREADY_SETTLED` | relevant | source-verified | PASS — returns the input state |
| 16 | Lay-up refusals | `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS` | relevant | source-verified | PASS — no partial ledger post |
| 17 | Invariants hold across failure/retry | `assertStateInvariants` (dispatcher post-invoke; `runTick`) | — | source-verified | PASS — the dispatcher rejects any mutation that breaks invariants |

## Trace

- **Public tools / actions / schemas.** All roller-relevant tools (`buy_machine`, `lease_machine`,
  `start_work_order`, `activate_work_order`, `configure_machine`, `refuel`, `repair_machine`,
  `schedule_maintenance`, `lay_up_machine`, `unlay_machine`, `sell_machine`, auction tools) return
  `{ code, data }`. Rejections carry `data.enablingTool` on the main paths.
- **Registration and availability predicate.** Same registry/phase gating as the stages above.
- **Handlers.** Each refusal branch returns `{ state, code, data }` without calling a mutator
  (except the deliberate once-keyed paths, which check the key first).
- **Engine mutation.** None on rejection — verified by every refusal returning the input `state`
  reference (also asserted in the committed suite).
- **Scheduler / Night caller.** `runScheduler` pauses rather than drops orders (grounding,
  breakdown, frozen ground, dry tank, operator exhaustion), and paused orders keep a
  resume/activation path (`resume_work_order`, `autoResumeDecision`).
- **Persisted state and invariants.** No state write on refusal; `assertStateInvariants` and
  `assertLedgerBalanced` run on post-invoke state in `src/farmbench/runner/dispatcher.ts`
  (`invokeToolCore`), and `runTick` runs summary + full invariants.
- **Observation / alert.** Refusal payloads and `FROZEN_GROUND` / `MACHINE_GROUNDED` /
  `MACHINE_BREAKDOWN` / `SERVICE_DUE` notices carry the enabling tool.
- **Ledger / NAV settlement.** No ledger post on refusal; once-keys (`hasLedgerOnceKey`,
  `postOnceKeyedLedgerEntry`) prevent a retry from double-posting.
- **Exact source symbols.** `src/farmbench/tools/registry-work-order-activation.ts`,
  `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`,
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
  `src/farmbench/runner/dispatcher.ts#invokeToolCore`.
- **Evidence class:** `source-verified`; committed tests exercise several refusal paths (`R-01` …
  `R-13` in `tests/unit/entity-readiness/equipment-roller.test.ts`) (`committed-artifact`).

## Findings raised

None.
