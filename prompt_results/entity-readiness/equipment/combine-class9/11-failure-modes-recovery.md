# Stage 11 — Failure modes and recovery

**Stage verdict: Fully functional** (one disclosed observability gap in C9-TANK-OBS)

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Failure | Rejection code / effect | Enabling next tool | Evidence |
|---|---|---|---|
| Breakdown | `outOfService` + `readyTick`, order paused | `schedule_maintenance` / `repair_machine` | machinery-system.ts:484–509; scheduler recovery — source-verified |
| Empty fuel tank | dry-tank pause (no wear/hours that tick) | `refuel` | machinery-system.ts:511–517 — source-verified |
| Full grain tank | `GRAIN_TANK_FULL` at bind | `unload_grain` | machine-capability.ts:323–333 — source-verified |
| Mismatched header | 18% loss + 5% dockage (or refuse at activation) | `configure_machine` | harvest.ts#headerMismatchOutcome; activation :1422 — source-verified |
| Out-of-window settings | graded-lot haircut via `applyCombineLoss` | `configure_machine` | machinery-system.ts:1559–1582 — source-verified |
| Overdue calibration | base 2% rotor loss restored + 5% fuel uplift | `calibrate_equipment` | calibration.ts#calibrationOverdue; machinery-system.ts:1552 — source-verified |
| Rock ingestion | 25,000¢ + 2 days, `outOfService`/`readyTick` | `repair_machine` | harvest.ts#rockIngestionOutcome; crop-completion-harvest.ts:1072 — source-verified |
| Muddy / frozen field | `TRAFFICABILITY` / `WORK_WINDOW_CLOSED`, or priced wear/fuel with override | `manage_work_windows` / `install_tile` | work-windows.ts; soil.ts#isTrafficable — source-verified |
| Cold-start refusal | `coldStartRiskPct` 25% on summer fuel in freeze | `refuel` (winter) / `lay_up_machine` | machinery.ts#coldStartFailureRisk — source-verified |
| Missing parts | repair refused when part merely ordered | `manage_shop` (order parts) | shop.ts#openRepairJob — source-verified |
| 35-day-lead arrival after harvest | `LEAD_TIME_EXCEEDS_HORIZON` at buy | `buy_machine` (order earlier / used) | machinery.ts:970–985 — source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `pay_off_lien` → `release_lien` | lender.ts#lienSaleGuard — source-verified |
| Tier not qualified | `TIER_NOT_QUALIFIED` | `manage_workforce` certify `equipment_training` | equipment-acquisition.ts#machineTierAllowedFor — source-verified |
| Invariant violation post-invoke | `VALIDATION_ERROR` / `INVARIANT_VIOLATION`, state not committed | retry corrected call | dispatcher.ts:1618–1634 — source-verified |

## Complete trace

- **Public tool / schema.** All recovery actions are the same stage tools (`refuel`, `unload_grain`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `schedule_maintenance`, `relist_machine_auction`, `pay_off_lien`/`release_lien`, `manage_workforce` certify, `buy_machine`).
- **Registration / availability.** Single registrations; enabling-tool references are validated against provider-visible names by `enabling-tool-integrity.ts#validateRegisteredToolReference` (installed fail-closed by the registry).
- **Handler / engine mutation.** Rejection handlers return the original `state` (non-destructive); acceptance handlers post through `applyEffects` and `withRecomputedResale`. `dispatcher.ts` commits only after `assertStateInvariants` passes.
- **Scheduler / Night caller.** Night machinery pass handles breakdown, grounding, dry tank, cold exposure, odometer, lay-up and delivery notices; scheduler pauses/resumes bound orders with persisted `pausedReason`/`repairResumeWorkOrderIds`.
- **Persisted state / invariants.** `outOfService`, `readyTick`, `fuelTankL`, `grainTankBu`, `combineSettings`, `calibrationDays`, `laidUp`, `coldStartRiskPct`, `lien` markers; invariants run post-invoke.
- **Observation / alert.** `observe-alerts.ts` maps codes to enabling tools (`MACHINE_COLD_EXPOSURE → lay_up_machine`, `NEEDS_RELIST → relist_machine_auction`, `GRAIN_TANK_FULL → unload_grain`, `DRY_TANK → refuel`, etc.); `get_machinery_status` publishes readiness, parts, cold and calibration state.
- **Ledger / NAV.** A rejected harvest rolls back without minting a lot or consuming hours/cash/inventory (handlers return unchanged state and the dispatcher rejects invariant violations); accepted recovery posts once via ledger once-keys.
- **Rejection / rollback.** All enumerated codes are specific; no caller-controlled price or capacity can bypass a gate.

## Scope note

`GRAIN_TANK_FULL` is actionable on rejection but the tank fill is not proactively observable (C9-TANK-OBS, Medium) — the only gap in this otherwise fully recovered loop.

Back to the [pack index](README.md).
