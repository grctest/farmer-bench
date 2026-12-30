# 07 — Repair and parts

## Scope

A public dryer repair that restores condition and clears the fault for a real
price and delay, parts/labour posting once, the `repairToolEntries` /
`repairStructureToolEntries` surfaces, and the `buy_automation` schema.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Repair surface | `repair_machine`, `repair_structure`, `recalibrate_sensor` | `repairToolEntries` 46, 46.5, 46.75, `machinery`/`observe`, `M/A/E` | per-machine / per-structure | `repair_structure` only iterates `state.structures`; no `state.dryer` branch | `state.structures` | codes | repairs/cash once | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | `source-verified` |
| Structure-only slice | `repairStructureToolEntries` | filter of `repairToolEntries` | — | keeps exactly `repair_structure` | — | — | — | `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` | `source-verified` |
| Dryer repair | none in tool surface | — | — | `serviceDryer` has no caller | — | `DRYER_BROKEN` names `repair_infrastructure_asset`, wrong for `state.dryer` | — | `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` | `source-verified` |
| Automation schema | `buy_automation` | `operations` 76 | handler | schema keys `action`, `assetKind`, `kind`, `linkedId`; no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu` | automation assets | — | equipment/cash | `src/farmbench/tools/input-schema-fallbacks.json#buy_automation` | `source-verified` |
| Double claim | — | — | — | `serviceDryer` returns `serviced: false` when at full condition; no tool reaches it | — | — | no once-key wrapper | — | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | no | no dryer repair action |
| Reachable | no | `repair_structure` requires `state.structures`; `state.dryer` is not one |
| Executed | no | `serviceDryer` is test-only |
| Effective | no | no condition restore |
| Observable | partial | `DRYER_BROKEN` names a tool that cannot repair a dryer |
| Settled / durable | no | — |
| Repeatable | no | — |

## Status

- Outcome: **Not functional**. Findings GD-03, GD-12.
