# Stage 4 - Per-zone cut counts

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Per-zone flower harvest | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` | Mints a lot per zone cut |
| Distinct lot per cut | source-verified | `harvestZone` (`-cutN` suffix, `cutNumber` field, line 1406/1445) | Unique per zone/year/cut |
| Cut counter persisted on the stand | source-verified | `harvestZone` (`flowerCycle.cutsThisYear + 1`, exhaustion check lines 1285-1305) | Cycle-exhausted cut rejected |
| Per-zone history row | source-verified | `src/farmbench/engine/crop-zones.ts#appendZoneHistory` | One row per cut |
| Rollup does not collapse stands | source-verified | `src/farmbench/engine/crop-zones.ts#fieldRollupCropId` | Used by grid tick; single-crop rollup
| Harvest fan-out | source-verified | `src/farmbench/engine/zone-fanout.ts#planHarvestFanout`; `src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields` | Per-zone orders with settings |
| Per-zone cut labour | source-verified | `src/farmbench/engine/labor.ts#postFlowerCutLabour` (scope `field:zone` via `flowerCutPostingKey`) | Cannot dedupe two zones into one posting |
| Zone observability cut count | source-verified | `src/farmbench/engine/zone-observability.ts` (`cutCount: lots.length`, line 639) | Derived from lots, not the stand counter (F96-03) |

## Trace

- Public tool/action + schema: `harvest_field` with zone scope; `create_work_order` harvest.
- Registration/availability: field_work; ready zone stand required.
- Handler: `createZonedHarvestWorkOrder` -> `harvestZone`.
- Engine mutation: zone stand reset/clear, bunch lot, zone history, nutrient/residue settlement.
- Scheduler/Night: `runScheduler`; per-zone cut labour.
- Persisted state/invariants: `FlowerCuttingState` per zone stand; `assertHistoryAndGradedLots`.
- Observation/alert: zone alerts with flower grade/vase life (ZO-05).
- Ledger/NAV: cut labour per zone scope; lot inventory.
- Repeatability: second cut in every zone until exhausted.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional for per-zone counts (source-verified). The cut count published by observation is lot-derived (Low, F96-03).
