# Stage 01 - Identity, catalog and acquisition

**Stage question:** Does `bulk_tank` resolve once as a specialist T1 construct asset with 2,200,000 c new / 1,100,000 c used / 50,000 c lease and a 14-day lead; does a used purchase arrive at condition 58 with 2,000 hours; do `buyMachine`/lease debit cash once and activate only after the lead?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Catalog row: 2,200,000 / 1,100,000 / 50,000 c, lead 14, `milk_capacity_l: 2000`, specialist T1, capability `construct` | `src/farmbench/catalog/data/equipment.json` (bulk_tank row) | source-verified | Confirmed |
| Duplicate machine ids rejected | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (lines 191-204) | source-verified | Confirmed |
| Used unit arrives condition 58, 2000 hours | `src/farmbench/tools/registry/machinery.ts` (lines 1154-1156, `USED_MACHINE_CONDITION`) | source-verified | Confirmed |
| `milk_capacity_l` copied onto the machine | `src/farmbench/tools/registry/machinery.ts` (lines 1185-1187) | source-verified | Confirmed |
| Lead stamped and horizon-checked | `src/farmbench/tools/registry/machinery.ts` (lines 959-975, 1214-1222) | source-verified | Confirmed |
| Used purchase forces lead 0 | `src/farmbench/tools/registry/machinery.ts` line 882 | source-verified | Gap |
| T1 needs no tier qualification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (lines 38-50) | source-verified | Confirmed |
| Lease also gates tier and stamps lead | `src/farmbench/tools/registry/machinery.ts` lines 1675-1681, 1824 | source-verified | Confirmed |
| No thermostat calibration stamp at purchase | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (lines 332-347) | source-verified | Gap |

## Trace

`buy_machine` / `lease_machine` (TOOL_REGISTRY, machinery domain) -> catalog row via `context.catalog.equipment` -> tier gate `machineTierAllowedFor` -> cash/loan check -> `dayOrdinal + leadTimeDays` availability stamp -> machine record with `milkCapacityL`, `fullConditionValueCents`, resale basis -> `applyEffects` posts the equipment/cash legs -> `buyMachine` appends to `state.machinery.machines` (`src/farmbench/engine/equipment-acquisition.ts#buyMachine`). Delivery is observed by `machineDelivered` and a Night `applyDeliveryNotices` notice. NAV reads the machine through `scoreFarmRun` (`src/farmbench/engine/scoring.ts`, line 574).

## Source-verified specifics and gaps

- The catalog identity, display name, prices, 14-day lead and 2,000 L capacity are all exactly as the prompt states (source-verified).
- A used purchase is deliberately immediate (`leadTimeDays = used ? 0 : ...`). The prompt's "activate the tank only after the lead time" therefore does not hold for used kit. This is a design choice, not a crash, but it is a prompt/reality mismatch (BT-03).
- `bulk_tank` has capability `construct`, so `deliveredCalibrationDays` does not stamp `thermostat`; a new or used tank begins at 0.6 cooler capacity until the agent runs `calibrate_equipment {kind:'thermostat'}` (BT-01).
- No duplicate catalog entry and no second registration exist.
