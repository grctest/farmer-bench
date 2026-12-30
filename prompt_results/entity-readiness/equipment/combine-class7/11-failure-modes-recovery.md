# 11 — Failure modes and recovery

**Stage verdict: Fully functional (source-verified).** Every named failure has a
specific, non-destructive code and an enabling tool in the refusal payload; the
dispatcher commits `nextState` only on an accepted call, so a refusal does not
mint a lot, consume hours, cash or inventory.

## Evidence matrix

| Failure | Code | Enabling next tool | Evidence | Class |
|---|---|---|---|---|
| Empty tank | `FUEL_EMPTY` / `machine refuel — tank dry` pause | `refuel` | `engine/scheduler/machine-capability.ts`; `machinery-system.ts` | source-verified |
| Full grain tank | `GRAIN_TANK_FULL` | `unload_grain` | `machine-capability.ts` | source-verified |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` (+18% `headerMismatchOutcome` if acknowledged) | `configure_machine` | `machine-capability.ts`; `harvest.ts#headerMismatchOutcome` | source-verified |
| Out-of-window settings | accepted within physical bounds; priced loss; `COMBINE_SETTINGS_OUT_OF_BOUNDS` outside 0–30 / 400–1500 / 2–12 | re-enter within bounds | `registry-work-order-harvest.ts#parseHarvestSettingFields` | source-verified |
| Overdue calibration | `COMBINE_UNCALIBRATED` notice + 2% base loss (not a refusal) | `calibrate_equipment` | `machinery-system.ts#applyCombineLoss`; `crop-completion-harvest.ts` | source-verified |
| Rock ingestion | 25,000¢ + 2 days downtime (`outOfService`), no trap | `repair_machine` | `harvest.ts#rockIngestionOutcome`, `#applyHarvestDowntime` | source-verified |
| Muddy / frozen field | `FROZEN_GROUND` pause; `trafficOverride` accepted at ×1.5 wear + 10% fuel | `get_field_status` | `machinery-system.ts`; `machinery.ts#weatherWearMultiplier` | source-verified |
| Cold-start refusal | `COLD_START_REFUSED` (summer diesel, freezing) | `refuel` (winter diesel) or `lay_up_machine` | `machine-capability.ts`; `machinery.ts#coldStartFailureRisk` | source-verified |
| Missing parts | `PARTS_UNAVAILABLE` (yard), parts delay 0/5/2 dealer | order parts / `schedule_maintenance` | `machinery-repair.ts`; `machinery.ts#repairPartsDelayDays` | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `release_lien` | `machinery-auction.ts`; `lender.ts#lienSaleGuard` | source-verified |
| Grounded | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`) | `repair_machine` | `machine-capability.ts`; `machinery.ts#machineGrounded` | source-verified |
| Laid up | `MACHINE_LAID_UP` | `unlay_machine` | `machine-capability.ts` | source-verified |
| Lease expired | `MACHINE_NOT_DELIVERED` (`lease_expired`) | `buy_machine` | `machine-capability.ts` | source-verified |
| Service overdue | `DUE_SERVICE` | `schedule_maintenance` | `machine-capability.ts` | source-verified |
| Not delivered | `MACHINE_NOT_DELIVERED` | wait for `availableDay` | `machine-capability.ts` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | refusal surfaces on `activate_work_order`, `harvest_field`, `repair_machine`, `unload_grain`, `refuel`, `sell_machine`, auction tools |
| Registration | same tools as above; codes in `tools/tool-codes.ts` (e.g. `GRAIN_TANK_FULL`, `GRAIN_TANK_EMPTY`) |
| Handler / engine | refusals return the unchanged state object; `invokeToolCore` commits state only after `OK`; `assertStateInvariants` runs on the staged post-state in `runner/dispatcher.ts` |
| Duplicate prevention | idempotency key includes tool, args, phase, round; ledger once keys for repairs/auctions |
| Observation | refusal `data.enablingTool` is validated against the live registry (`enabling-tool-integrity`) |
| Harness safety | no throw on refusal paths; handler faults are classified `HARNESS_ERROR` and retained |

## Findings

- No Critical/High failure-mode defect. `overdue calibration` is a priced
  notice (2% base loss), not a refusal — behaviour matches the docs
  (`crop-operations#Harvest losses`, `machinery-labor#Machinery wear`).

## Runtime

Not probed.

