# 95 Stage 4 — Shared labor and scheduling

| Gate | Evidence |
|---|---|
| Exposed | `runScheduler` (`scheduler/index.ts:678`), `createLaborSystem` (`labor-system.ts:865`), `dailyLaborCycle` (`:158`). |
| Reachable | One labour pool: owner + hired hands with specialty/skill gates (`operatorQualifiedForOperation`, `scheduler/index.ts:283+`); flower operation `cut_flowers` maps to specialty `flower_cutter` (`:263`), grain harvest to `machine_operator` (`:253`). |
| Executed | `flowerHarvestHeaderAllowed` rejects grain headers for flower crops (catalog `flower_cutter.crop_scope` authoritative; caller `scheduler/machine-capability.ts:863-870`, owner `application-constraints.ts:1478`). A cut order cannot silently bind a combine; vice versa a flower_cutter cannot take a grain harvest specialty slot. |
| Effective | Cut labour posts once per crop-year-cut (`postFlowerCutLabour`, `labor.ts:228`) inside the shared wage liability; contention queues via scheduler (activation path = capacity freeing, surfaced as QUEUED). |
| Observable | Work-order status/queuedReason surfaces binding failures (`plant_transplants` pattern, `crop-animal-expansion.ts:907-940`). |

**Stage verdict: Functional (source).** Runtime contention behavior not probed.
