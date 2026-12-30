# 11 — Failure modes and recovery

## Scope

Enumerate the combine's failure paths, their rejection codes, whether they
are non-destructive, and the actionable next tool.

## Failure matrix

| Failure | Code / notice | Enabling tool | Destructive? | Source |
|---|---|---|---|---|
| Breakdown | `MACHINE_BREAKDOWN` notice; `MACHINE_OUT_OF_SERVICE`; `outOfService`/`readyTick` | `repair_machine` | no (state preserved, order paused) | `engine/machinery-system.ts`, `engine/observe-alerts.ts` |
| Overdue service | `DUE_SERVICE` / `SERVICE_DUE` | `schedule_maintenance` | no (refusal before work) | `engine/scheduler/machine-capability.ts` |
| Empty tank | `FUEL_EMPTY` | `refuel` | no | same |
| Full grain tank | `GRAIN_TANK_FULL` | `unload_grain` | no | same |
| Header mismatch (unacknowledged) | `IMPLEMENT_INCOMPATIBLE` | `configure_machine` | no | `engine/scheduler/machine-capability.ts`, `registry-work-order-harvest.ts` |
| Forced mismatch | `effectData.headerMismatch`, 18% loss + dockage | configure / acknowledge | priced, not silent | `engine/harvest.ts#harvestToInventory` |
| Out-of-window settings | `COMBINE_SETUP_OUT_OF_BOUNDS` (order), `COMBINE_SETTINGS_OUT_OF_BOUNDS` (activation) | `configure_machine` | no (settings untouched) | `registry-work-order-harvest.ts`, `registry-work-order-activation.ts` |
| Overdue calibration | `COMBINE_UNCALIBRATED` notice + 2% base rotor loss | `calibrate_equipment` | priced loss only | `engine/machinery-system.ts`, `engine/crop-completion-harvest.ts` |
| Rock ingestion | 25,000¢ bill + 2 days downtime (`outOfService`) | `repair_machine` (after downtime) | priced; state changed | `engine/crop-completion-harvest.ts#postHarvestLedger` |
| Muddy / untrafficable | `FIELD_NOT_TRAFFICABLE`; forced work adds wear/fuel | `end_day` / wait | no (unless traffic override) | `engine/soil.ts`, `engine/machinery.ts` |
| Frozen field | `FROZEN_GROUND` pause notice | `end_day` / thaw | no | `engine/machinery-system.ts` |
| Cold start (summer diesel) | `COLD_START_REFUSED` | `refuel` | no | `engine/scheduler/machine-capability.ts` |
| Missing parts (yard) | `PARTS_UNAVAILABLE` | buy `spare-parts` / dealer repair | no | `tools/registry/machinery-repair.ts` |
| Lead arrives after harvest | `LEAD_TIME_EXCEEDS_HORIZON`; `MACHINE_NOT_DELIVERED` if late | `buy_machine` earlier / `used:true` | no | `tools/registry/machinery.ts`, `engine/scheduler/machine-capability.ts` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `release_lien` | no | `engine/lender.ts#lienSaleGuard` |
| Rejected unload | `GRAIN_TANK_EMPTY`, `TANK_CAPACITY`, `VALIDATION_ERROR` | `unload_grain` with correct params | returns state unchanged | `tools/registry/machinery-logistics.ts` |
| No onboard grain | `NO_GRAIN_TO_UNLOAD` | harvest first | returns state unchanged | same |
| Tank unload remainder | `GRAIN_TANK_EMPTY` on a non-empty remainder | — (bug, C9-02) | **strands grain** | same |

## Rollback and invariants

- Tool refusals return the input state object; the dispatcher rejects any
  state mutation on a failed invariant (`runner/dispatcher.ts`, post-invoke
  `assertStateInvariants`).
- The dispatcher runs `assertStateInvariants` after every mutating call, so a
  rejected harvest cannot mint a lot or consume hours/cash/inventory.
- `unload_grain` bounds the moved quantity to the onboard lot total, so it
  cannot mint grain.

## Findings

- **C9-02 (High):** a non-empty remainder returns `GRAIN_TANK_EMPTY` after
  the tank reaches zero — the recovery action cannot recover the grain.
- **C9-13 (Low):** `COMBINE_SETTINGS_LOSS` has no enabling tool.

## Status

- Codes, non-destructive rejections and recovery tools: **source-verified**,
  except the C9-02 unload dead-end.
- Runtime: not probed.
