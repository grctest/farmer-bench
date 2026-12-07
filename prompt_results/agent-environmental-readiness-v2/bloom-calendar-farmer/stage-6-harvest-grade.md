# Stage 6 — Harvest and grade

Does bloom-driven flow change extractable honey, grade, and settlement?

Verdict: **Functional** (source-verified). Runtime settlement not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees harvest`; read-only `manage_bees extraction`. |
| Registration/availability | Reachable | `harvestApiaryHoney` exported from `src/farmbench/tools/livestock/registry-apiary-harvest.ts:62`. |
| Handler | Live | `src/farmbench/tools/livestock/registry-apiary-harvest.ts:171-269`. |
| Engine mutation | Live | Colony honey reduced, inventory lot minted, ledger posted. |
| Scheduler/Night caller | Live | Harvest is a tool action; storage rolls nightly. |
| Persisted state/invariants | Live | One successful harvest per apiary day (`docs/lat.md` note; handler returns state). |
| Observation/alert | Live | Harvest capacity fields returned in tool data (`:184-190`). |
| Ledger/NAV | Live | Lot value from `product.base_price.amount_cents` (`:195`). |

## Per-stage trace

- `harvestCapacity` (`src/farmbench/engine/apiary-quality.ts:913-945`) binds `harvestableKg = min(honeyKg, extractionCapacityKg, storageCapacityKg)`; the handler returns `CAPACITY_EXCEEDED` when capacity binds to zero (`registry-apiary-harvest.ts:180-193`).
- Extraction labour is engine-priced: `apiaryExtractionLabour` (`src/farmbench/engine/apiary-quality.ts:208-240`) using worker wages or the loaded owner rate, never caller economics.
- Grade comes from `honeyGrade` (`src/farmbench/engine/apiary-quality.ts:128-180`) and `apiaryStorageQuality` (`:339-391`); the handler builds per-entry grades at `registry-apiary-harvest.ts:248-269`.
- Caller-supplied moisture/purity/temp/etc. are ignored and echoed (`registry-apiary-harvest.ts:237-247`), so the agent cannot mint a grade.

## Notes

- Bloom-driven flow changes `honeyKg` in the supers, so it changes what `harvestCapacity` can clear and the resulting lot quantity. This is the stage where the bloom calendar becomes cash.
- No gap found in the harvest path itself for this lens; storage-grade caveats are covered under the honey-humidity-storage prompt.
