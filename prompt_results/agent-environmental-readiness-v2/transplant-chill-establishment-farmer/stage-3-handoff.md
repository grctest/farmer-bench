# Stage 3 — Hand-off

Does `useTransplantBatch` consume one plug batch once and set the field
population from the persisted factor?

## Evidence matrix

| Capability | Wired? | Source | Evidence class |
| --- | --- | --- | --- |
| Tool exists | Yes | `src/farmbench/tools/registry/crop-animal-expansion.ts:969` | source-verified |
| Batch consumed once | Yes (filtered out) | `src/farmbench/engine/transplants.ts:420-426` | source-verified |
| Field bonus persisted | Yes | `transplants.ts:400-413` | source-verified |
| Health factor persisted | Yes | `transplants.ts:410-412` | source-verified |
| Bonus reaches population | Yes | `crop-completion.ts:930-934`, `crop-zone-commit.ts:275-288` | source-verified |
| Restored on abandoned planting | Yes | `transplants.ts:118-163` | source-verified |

## Per-stage trace

- **Tool/schema:** `plant_transplants` / use-batch action.
- **Registration/availability:** crop-animal-expansion registry.
- **Handler:** `useTransplantBatch` (`transplants.ts:354`).
- **Engine mutation:** removes batch, writes `transplantBonusPct`,
  `transplantHealthPct`.
- **Scheduler/Night caller:** planting settlement reads the markers.
- **Persisted state/invariants:** bonus bounded `0..0.05`
  (`invariants-foundation.ts:97-98`).
- **Observation/alert:** field view (`observe-views.ts:582-586`).
- **Ledger/NAV:** via yield.
- **Source symbol:** `useTransplantBatch` (`transplants.ts:354`).
- **Evidence class:** source-verified.

## Assessment

Fully functional: one-shot consumption, persisted markers, restore path, and
reaches population.
