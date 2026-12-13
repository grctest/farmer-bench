# Stage 2 - Transplants

Persona: high-input premium flower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Flower ids are transplant-compatible | source-verified | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS` (`cut_flowers` at line 51, `sunflower_flowers` at line 59) | Present with days-to-ready, window, cell cost and establishment bonus - the prompt's HI-04 lead is resolved |
| Raising batches is bounded and dated | source-verified | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#TransplantBatchState` | Batch has id, field, crop, cells, health and dates |
| Batch consumed once at planting | source-verified | `src/farmbench/engine/transplants.ts#useTransplantBatch`, `#restoreTransplantBatchAfterAbandonedPlanting` | Consumed only after a planting order binds; restored on pre-stand cancellation |
| Batch health affects establishment | source-verified | `src/farmbench/engine/transplants.ts#advanceTransplantNight`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` | Greenhouse disease pressure lowers batch health; settlement applies it |
| Alerts for batch expiry | source-verified | `src/farmbench/engine/transplants.ts#transplantAlerts` | Published to observation/greenhouse status |
| Tool surface | source-verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`raise_transplants`, `plant_transplants`) | Registered in field_work |

## Trace

- Public tool/action + schema: `raise_transplants`, `plant_transplants` (crop, field, cells, batch id).
- Registration/availability: expansion group; raise requires a protected structure/nursery, plant requires a ready batch and a field.
- Handler: `raiseTransplants`/`useTransplantBatch` through the registry entry.
- Engine mutation: batch record on the greenhouse seam; planting consumes cells and applies establishment factors.
- Scheduler/Night: `advanceTransplantNight` in the shared night passes.
- Persisted state/invariants: batch sequence high-water mark prevents id reuse; greenhouse bounds via `assertGreenhouseState`.
- Observation/alert: `transplantAlerts` with enabling tool.
- Ledger/NAV: cell cost posts; batch is a recorded asset, not a free planting.
- Repeatability: second batch raised after the first is consumed/expired.

## Gate verdict

Exposed: yes. Reachable: yes (protected structure plus cash). Executed: yes. Effective: yes (health and establishment). Observable: yes. Settled: cost posts once. Repeatable: yes.

Stage verdict: fully functional (source-verified).
