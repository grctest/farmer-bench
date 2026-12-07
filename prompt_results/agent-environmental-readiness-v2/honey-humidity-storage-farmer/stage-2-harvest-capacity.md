# Stage 2 — Harvest capacity

Is extraction capacity real?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees harvest`; read-only `manage_bees extraction`. |
| Registration/availability | Reachable | `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:62`). |
| Handler | Live | `:171-229`. |
| Engine mutation | Live | `harvestCapacity` clamps harvestable kg (`src/farmbench/engine/apiary-quality.ts:913-945`). |
| Scheduler/Night caller | Live | Tool action. |
| Persisted state/invariants | Live | One harvest per apiary day; partial harvests allowed. |
| Observation/alert | Live | `extractionCapacityKg`, `storageCapacityKg`, `capacityNote` (`registry-apiary-harvest.ts:184-190`). |
| Ledger/NAV | Live | Extraction labour posted (`apiary-quality.ts:208-240`). |

## Per-stage trace

- `harvestCapacity` returns `harvestableKg = min(honeyKg, extractionCapacityKg, storageCapacityKg)` with `extractionBinding`/`storageBinding` flags (`src/farmbench/engine/apiary-quality.ts:929-944`).
- Per-worker-day throughput is `HONEY_EXTRACTION_KG_PER_WORKER_DAY`, used in `extractionLabour` (`:182-205`).
- The handler returns `CAPACITY_EXCEEDED` when capacity binds to zero (`registry-apiary-harvest.ts:180-193`) and otherwise mints a capacity-limited partial lot.
- Labour cost is engine-owned from worker wages or the loaded owner rate (`apiary-quality.ts:208-240`); caller `crewSize`/`hourlyWageCents` are ignored (`registry-apiary-harvest.ts:237-247`).

## Notes

- Capacity genuinely gates honey entering storage; no gap in this stage.
