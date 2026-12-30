# 11. Failure modes and recovery

## Scope

Enumerate the 150-hp tractor's rejection paths, their codes, non-destructiveness and enabling next tools; verify a rejected order rolls back.

## Trace

| Failure mode | Triggering tool | Code | State effect | Enabling recovery | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Breakdown | Night machinery pass | — (sets `outOfService`, pauses order reason `machine breakdown`) | `outOfService:true`, `readyTick`, order paused | `repair_machine` | `engine/machinery-system.ts` | source-verified |
| Empty tank | work order / Night | `FUEL_RESERVE_LOW` (notice); order paused reason `machine refuel — tank dry` | `fuelTankL` clamped at 5 L; no wear on dry tick | `refuel` | `fuelBurnAgainstReserve`, `machinery-system.ts` | source-verified |
| Grounded machine | activation / Night | `MACHINE_GROUNDED`; machine `grounded` status | order paused; activation refused | `repair_machine` / `schedule_maintenance` | `machineGrounded`, `machinery-system.ts` | source-verified |
| Frozen / untrafficable field | work order activation / Night | `FROZEN_GROUND` | order paused reason `frozen_ground`; rejection non-destructive | `get_field_status` | `machinery-system.ts`, `isFreezingSeason` | source-verified |
| Cold start risk | status / work | `coldStartRiskPct` (no dedicated refusal; hazard uplift) | `coldStartRiskPct` persisted | `refuel` with winter grade; `lay_up_machine` | `coldStartFailureRisk` | source-verified |
| Overdue calibration | Night / crop completion | `PLANTER_UNCALIBRATED`, `SPRAYER_UNCALIBRATED` | persisted stand/waste effect | `calibrate_equipment` | `applyCalibrationConsequences`, `crop-completion.ts` | source-verified |
| Missing parts (yard) | `repair_machine` | `PARTS_UNAVAILABLE` | no cash, no parts consumed | stock `spare-parts` or use dealer | `tools/registry/machinery-repair.ts` | source-verified |
| Lien-blocked sale | sell / list / settle / relist | `SALE_REQUIRES_LIEN_RELEASE` | no cash, no listing transition | `release_lien` | `lienSaleGuard` | source-verified |
| Rejected configure | `configure_machine` | `IMPLEMENT_INCOMPATIBLE` / `UNKNOWN_IMPLEMENT` / `UNKNOWN_HEADER` | no binding written | pick a compatible implement | `checkMachineConfigure` | source-verified |
| Tier / cash gate | `buy_machine` / `lease_machine` | `TIER_NOT_QUALIFIED`, `INSUFFICIENT_CASH`, `LEAD_TIME_EXCEEDS_HORIZON` | no asset created | `manage_workforce certify`, borrow, buy earlier | `buy_machine`, `lease_machine` | source-verified |
| Laid-up machine | `calibrate_equipment` etc. | `MACHINE_LAID_UP` | no stamp written | `unlay_machine` | `calibrateToolEntry` | source-verified |
| Replayed repair | `repair_machine` | `ALREADY_SETTLED` | no double posting | — | `repairLedgerOnceKey` | source-verified |
| Double acquire | `buy_machine` | `DUPLICATE_EQUIPMENT` | no asset created | `sell_machine` | `buy_machine` | source-verified |

## Rollback and harness safety

- `assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts` (line ~1660); a violation returns a `VALIDATION_ERROR` envelope with `reason: 'INVARIANT_VIOLATION'` and the state is not committed.
- Rejections return the original `state` object unchanged; they do not consume hours, cash or inventory.
- Handler throws are caught by dispatcher dispatch wrapper and converted to rejection envelopes without crashing the harness (dispatcher module).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Each failure code is specific and actionable | source-verified | codes listed above |
| Rejections are non-destructive | source-verified | handlers return unchanged `state` |
| Invariant failures roll back | source-verified | `dispatcher.ts` post-invoke `assertStateInvariants` |
| Replay guards prevent double posting | source-verified | `repairLedgerOnceKey`, auction once-key |

## Stage verdict

**Fully functional** (source-verified) — failure codes are specific, non-destructive, and carry an enabling next tool.
