# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All enabling tools (`refuel`, `repair_machine`, `calibrate_equipment`, `lay_up_machine`, `manage_workforce`, `release_lien`, `relist_machine_auction`, `configure_machine`) provider-visible. |
| Reachable | PASS | Rejection codes carry specific `reason`/`enablingTool`; enabling-tool references validated against provider-visible names. |
| Executed | PASS | Handlers return unchanged state on refusal (no partial writes); dispatcher validates post-invoke state. |
| Effective | PASS | Recovery tools mutate persisted truth and clear the stalled condition. |
| Observable and recoverable | PASS | Alerts map each machinery code to a tool (`observe-alerts.ts` ~4416–4437). |
| Settled and durable | PASS | No cash/hours/inventory consumed on rejected work; invariant gate guards commit. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace — enumerated failure modes

| Failure | Rejection code | Source authority | Next enabling tool |
|---|---|---|---|
| Breakdown / grounding | `MACHINE_BREAKDOWN`, `MACHINE_GROUNDED` | `machinery-system.ts#createMachinerySystem` pauses bound orders | `repair_machine` / `schedule_maintenance` |
| Empty tank / reserve | `FUEL_RESERVE_LOW`, dry-order pause | `machinery.ts#fuelBurnAgainstReserve`, `machinery-system.ts` dry pause | `refuel` |
| Grounded field (frozen/mud) | `WORK_WINDOW_CLOSED`, `TRAFFICABILITY`, `frozen_ground` pause | `work-windows.ts#workWindowGate`, `machinery-system.ts:532–540` | `manage_work_windows` / `install_tile` / `trafficOverride` |
| Cold-start refusal | `COLD_START_UPSET`, `coldStartRiskPct` | `machinery.ts#coldStartFailureRisk` 0.25 summer-in-freeze | `refuel` (winter) / `lay_up_machine` |
| Overdue calibration | `PLANTER_UNCALIBRATED`, `SPRAYER_UNCALIBRATED`, `FROZEN_GROUND`, `MACHINE_LAID_UP` | `calibration.ts#calibrationOverdue`, `machinery-logistics.ts#calibrateToolEntry` | `calibrate_equipment` |
| Missing parts | `PARTS_UNAVAILABLE`, `NO_OPERATOR`, `INSUFFICIENT_SKILL` | `machinery-repair.ts#repairToolEntries`, `shop.ts#onHandParts` | `manage_shop` / `hire_worker` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `lender.ts#lienSaleGuard` | `release_lien` / `pay_off_lien` |
| Rejected configure | `IMPLEMENT_INCOMPATIBLE`, `CROP_SCOPE_MISMATCH`, `MACHINE_LAID_UP` | `machinery.ts#checkMachineConfigure`, `machine-capability.ts#machineCapabilityVerdict` | `configure_machine` |
| Late acquisition | `LEAD_TIME_EXCEEDS_HORIZON`, `TIER_NOT_QUALIFIED` | `tools/registry/machinery.ts#machineryToolEntries`, `equipment-acquisition.ts#machineTierAllowedFor` | `buy_machine` early / `manage_workforce certify` |
| Auction reserve fail | `NEEDS_RELIST`, `ALREADY_LISTED` | `machinery-auction.ts#auctionToolEntries` | `relist_machine_auction` |

All listed refusals return the original `state` object (or a narrowly-scoped, non-destructive state change such as closing a stale auction listing), so rejected work orders roll back without consuming hours, cash or inventory. `runner/dispatcher.ts:1620` runs `assertStateInvariants` on any mutated state; enabling-tool hints are checked by `enabling-tool-integrity.ts#validateRegisteredToolReference` against provider-visible names. `runTick` is wrapped by invariant checks so a refusal cannot crash the harness.

- **Symbols.** `machinery.ts#machineGrounded`, `#fuelBurnAgainstReserve`, `#coldStartFailureRisk`; `machinery-system.ts#createMachinerySystem` pause branches; `machinery-logistics.ts#calibrateToolEntry`, `#layUpToolEntry`, `#refuelToolEntry`; `machinery-repair.ts#repairToolEntries`; `machinery-auction.ts#auctionToolEntries`; `lender.ts#lienSaleGuard`; `observe-alerts.ts` code→tool map; `runner/dispatcher.ts` invariant gate.

## Entity-specific checks

- Every named failure has a specific, non-destructive code and an actionable next tool — source-verified.
- A 21-day-lead acquisition arriving too late is refused at buy time, not after cash is spent — source-verified.
- Rejected work orders roll back without consuming hours/cash/inventory and cannot crash the harness (invariant gate at dispatcher) — source-verified wiring; runtime not probed.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
