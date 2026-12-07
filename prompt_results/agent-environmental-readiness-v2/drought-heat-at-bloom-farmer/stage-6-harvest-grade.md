# Stage 6 — Harvest and grade

Does drought-depressed nectar change extractable honey and cash?

Verdict: **Functional** (source-verified). Runtime totals not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees harvest`. |
| Registration/availability | Reachable | `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:62`). |
| Handler | Live | `:171-269`. |
| Engine mutation | Live | Honey removed from colony, lot minted, ledger posted. |
| Scheduler/Night caller | Live | Tool action. |
| Persisted state/invariants | Live | Inventory + colony. |
| Observation/alert | Live | Capacity and grade fields in tool data (`:184-190`, `:322-411`). |
| Ledger/NAV | Live | Lot value (`:195`). |

## Per-stage trace

- `harvestCapacity` (`src/farmbench/engine/apiary-quality.ts:913-945`) clears `min(honeyKg, extraction, storage)`. Lower honey from drought/heat simply means less to clear, so the cash effect flows through quantity rather than a separate drought multiplier.
- Grade from `honeyGrade` (`:128-180`) and `apiaryStorageQuality` (`:339-391`); caller moisture/purity/temp args are ignored and echoed (`registry-apiary-harvest.ts:237-247`).
- Extraction labour is engine-priced (`apiary-quality.ts:208-240`).

## Notes

- No gap specific to this lens. The drought/heat effect on harvest is through the honey already accrued in stage 5 and the pollination settlement in stage 5.
