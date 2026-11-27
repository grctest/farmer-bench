# Stage 11 — Failure modes and recovery

**Stage verdict:** Partially functional. Most rejections are specific and non-destructive (`IMPLEMENT_INCOMPATIBLE`, `LABEL_VIOLATION`, `INVALID_TRAFFIC`/work-window codes, `INSUFFICIENT_INVENTORY`, `EXPIRED_STOCK`, `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `SPRAYER_UNCALIBRATED`, `MACHINE_OUT_OF_SERVICE`, `MACHINE_NOT_DELIVERED`, `NEEDS_RELIST`), and work-order pause/resume and repair recovery work. Gaps: the underpowered-tractor case is not actually rejected on the live path, short chemical inventory has no refill enabling tool, `SPRAYER_UNCALIBRATED` has no enabling tool, and high wind/rain rejections do not exist in standard runs.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 11.1 | Underpowered tractor → `IMPLEMENT_INCOMPATIBLE` specific code | source-verified | `machinery.ts#checkMachineConfigure:483-496` | Observable | Pass **only on explicit attach path** — SPS-60-02 |
| 11.2 | High wind / rain rejection code | source-verified | no hard block in standard; `work-order-label-checks.ts:232-235`, `registry-work-orders.ts:1108-1127` | Observable | **Fail** — SPS-60-09 |
| 11.3 | Untrafficable field rejection with enabling tool / priced override | source-verified | `registry-work-orders.ts:214-235`; `scheduler/work-orders.ts#trafficOverride` | Observable+recoverable | Pass |
| 11.4 | Missing/unlabelled chemical → `UNKNOWN_ID` / `VALIDATION_ERROR` | source-verified | `registry-work-orders.ts:904-923` | Observable | Pass (unknown product); unlabelled fails open — SPS-60-14 |
| 11.5 | Expired PHI/REI/plant-back/buffer → `LABEL_VIOLATION` with reasons | source-verified | `registry-work-orders.ts:1080-1127`; `work-order-label-checks.ts:406-421` | Observable | Pass |
| 11.6 | Missing pollinator notice → efficacy debit, not a block | source-verified | `crop-operations.ts:620-635` | Effective | Pass (priced) |
| 11.7 | Overdue calibration → `SPRAYER_UNCALIBRATED` notice, no enabling tool | source-verified | `machinery-system.ts:679-688` | Observable | Partial — SPS-60-11 |
| 11.8 | Grounded/broken sprayer → `MACHINE_OUT_OF_SERVICE` / paused order naming recovery tools | source-verified | `machine-capability.ts:74-92`; `machinery-system.ts:262-275`; `lat.md/tools.md:24` | Observable+recoverable | Pass |
| 11.9 | Failed cold start has gelling/cold-exposure notice and lay-up hint | source-verified | `machinery-system.ts:867-919,1124-1134`; `observe-alerts.ts:937` | Observable | Partial (sprayer excluded) — SPS-60-07 |
| 11.10 | Rejected repair debits nothing | source-verified | `machinery-repair.ts:45-71,73-79,98-114,123-139,197-199` | Observable+recoverable | Pass |
| 11.11 | Failed auction → `not_sold`/`NEEDS_RELIST` with 7,500¢ relist | source-verified | `machinery-auction.ts:141-144,321-421` | Observable+recoverable | Pass |
| 11.12 | Retry rebinds without double charge; no rejected job creates pest control/cash/residue | source-verified | `registry-work-order-zones.ts#bindRunnableCropWorkOrder:269-368`; `applySprayWorkOrder` only on completion; idempotency key `dispatcher.ts:1150-1151` | Settled | Pass |
| 11.13 | Short chemical inventory is a bare rejection, no queue/refill enabling tool | source-verified | `registry-work-orders.ts:1046-1051` | Observable+recoverable | **Fail** — SPS-60-06 |
| 11.14 | `buildObservation` discloses next enabling tool for most notices; enabling-tool references validated | source-verified | `observe-alerts.ts:359-372,1232-1241`; `enabling-tool-integrity.ts#validateRegisteredToolReference` | Observable | Pass with 11.7 exception |

## Full end-to-end trace

**Public tool/action + exact schema.** `spray_field`, `activate_work_order`, `configure_machine`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `manage_sprayer`, `relist_machine_auction`; all single registrations, generated schemas with aliases.

**Registration / availability predicate.** `TOOL_REGISTRY` uniqueness (`registry.ts:432-441`); `providerVisibleTools` hides only placeholders (`registry.ts:520`); `availableToolsForState` phase/state filter (`registry.ts:498-516`); enabling-tool hints validated against provider-visible names (`observe-alerts.ts:359-372`).

**Handler.** Rejection paths return `{state, code, data}` with unchanged state at each guard: creation (`registry-work-orders.ts:893-1127`), activation (`registry-work-order-activation.ts:98-252,562-609`), repair (`machinery-repair.ts:45-199`), acquisition (`registry/machinery.ts:321-424`), auction (`machinery-auction.ts:141-144`).

**Engine mutation.** Only accepted calls mutate: order create/activate/reserve/pause/resume, machine stamps, ledger postings. Dispatcher idempotency keys prevent replay of stale results with changed args (`dispatcher.ts:1150-1151`); batch rollback via `session-snapshot.ts`.

**Scheduler/Night caller.** `runScheduler` pauses broken/dry orders with reason codes and recovery hints (`machinery-system.ts:262-290`); `completeReadyRepairs` returns machines to service (`:493-533`); carry-over auto-resume decisions (`scheduler/carry-over.ts#autoResumeDecision`).

**Persisted state + invariants.** Non-destructive rejection means state identity/fields unchanged; invariants run at tick/snapshot (`invariants.ts#assertStateInvariants`); `assertDomainCapabilities` (`active-domains.ts`).

**Observation/alert.** `buildObservation` surfaces alerts, notices, deadlines, opportunities and enabling tools; phase-lock rejections report `lockedUntilPhase` (`lat.md/tools.md:24`).

**Ledger/NAV settlement.** Rejected calls post nothing; accepted retries post once via `applyEffects`/`postLedgerEntry`; NAV reads persisted state only.

**Exact source symbols.** `tools/registry-work-orders.ts#createSprayWorkOrder:893`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder:80`; `tools/registry/machinery-repair.ts#repair_machine.invoke:39`; `tools/registry/machinery-auction.ts:141`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts:359`; `runner/dispatcher.ts#invokeTool:798`.

## Findings raised here
- SPS-60-02, SPS-60-06, SPS-60-07, SPS-60-09, SPS-60-11, SPS-60-14 (all carried).
