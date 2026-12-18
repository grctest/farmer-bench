# Stage 6 — Wear, service and breakdown

**Verdict: Fully functional**
Seed `barn-shed-audit-2026` (recorded, not executed) · ruleset `realism_v1` · horizon 365 days · evidence class: **source-verified** unless noted.

## Claim → symbol → evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Structure condition decays from use/weather | `applyStructureWeatherDamage` (`infrastructure-assets.ts` 1307–1447); `applyFloodAssetExposure` (1742–1948) | source-verified | pass |
| Machines in use wear; stored machine condition governed by shelter | `machinery.ts#applyMachineWear` (265–295); `machinery-system.ts#layUpCoverActive` / `applyMachineColdExposure` (2408–2419, 2572–2649) | source-verified | pass |
| `COLD_WEAR_MULTIPLIER` is a live cold-work authority | `machinery.ts#COLD_WEAR_MULTIPLIER = 4` (167), used at `machinery-system.ts` 439 and tool callers (`registry/inputs.ts` 997, `registry-livestock.ts` 1840) | source-verified | pass |
| Failing structure changes services provided | `structureProvidesService` (`infrastructure-assets.ts` 1181–1185); `layUpCoverActive`; `barnCapacityLossHead` | source-verified | pass |
| `breakdownHazard` and `machineGrounded` still operate for equipment drawn from a failed shed | `machinery.ts#breakdownHazard` (301–311), `#machineGrounded` (722); `machine-capability.ts` 185, 220; `registry-work-order-activation.ts` 206, 1319 | source-verified | pass |
| Service actions reachable with cost and time | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, `src/farmbench/engine/shop.ts#openRepairJob`/`#completeRepairJob`, `repairMachine` | source-verified | pass |
| Failed structure observable with a specific code | `HOUSING_FULL` (with `failedBarns`), `SHED_FAILED`, `NO_COVERED_STORAGE`, `STRUCTURE_STORM_DAMAGE` notice | source-verified | pass |

## Complete end-to-end trace

- **Public tool / action and schema.** `repair_machine`, `manage_shop` (`shopToolEntries`), `draw_machine_from_layup`, `get_structure_status`, `get_machinery_status`; all provider-visible.
- **Registration and availability predicate.** Registered via `machineryToolEntries`/`shopToolEntries`; no hidden availability gate for repair.
- **Handler.** Wear handlers compute `baseWear = hours * wearFactor * 0.1` scaled by `weatherWearMultiplier` and overload uplift, capped at 5 points, and route every condition write through `withRecomputedResale` so resale never goes stale. Cold exposure charges one loss per machine per day with an annual cap (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`).
- **Engine mutation.** `applyMachineOdometer` runs unconditionally (`machinery-system.ts` 671, resolved F-EQ-02); `coldStartFailureRisk` and `COLD_START_UPSET_PCT = 0.25` (`machinery.ts` 1585) feed the cold-start alert; `machineGrounded` returns false work rate below `GROUNDED_CONDITION`.
- **Scheduler / Night caller.** `createMachinerySystem` runs the fleet wear/breakdown/odometer passes; `runScheduler` rechecks `machineGrounded` and machine capability before dispatch.
- **Persisted state and invariants.** `machine.condition`, `engineHours`, `laidUp`, `layUpStructureId` persist; `assertConditions` bounds condition; `assertStructureReferences` guards shed identity.
- **Observation / alert.** Work-order paused notices name `repair_machine`; `get_structure_status` names `repair_structure` when condition ≤ 20; `get_action_capacity` reflects grounded/laid-up units.
- **Ledger / NAV settlement.** Wear itself is a NAV haircut via resale recomputation; repair and shop jobs post `repairs`/`cash` once through the ledger once-key guards (`ledger.ts#repairLedgerOnceKey`, `postOnceKeyedLedgerEntry`).
- **Evidence class.** **source-verified**; constants are **committed-artifact**.

## Notes

A machine drawn out of a failed shed is not protected: `layUpCoverActive` and `machineStormSheltered` recheck the referenced shed's condition. The only residual gap is the bare-`laidUp`-with-no-shed-id stamp described in BS-SHELTER-CREDIT; no public tool creates that stamp today. Wear, breakdown, grounding and service reachability are all live and single-sourced.
