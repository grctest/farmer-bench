# Stage 4 — Colony poisoning

Does `spray_adjacent` exposure actually damage colony strength and honey gain?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees place` with `spray_adjacent`. |
| Registration/availability | Reachable | `registry-livestock-bees-actions.ts:121`. |
| Handler | Live | `createApiarySystem` drift path `src/farmbench/engine/bees.ts:1115-1164`. |
| Engine mutation | Live | `driftHealthLoss` applied `:1253-1258`; `sitingHazard` reduces nectar `:1218-1221` and `forageWeather` `:1233`. |
| Scheduler/Night caller | Live | Nightly apiary tick. |
| Persisted state/invariants | Live | Health, population, `driftExposureFactor`. |
| Observation/alert | Live | `HIVE_*` hazard notices `:1276-1288`; view fields. |
| Ledger/NAV | Indirect | Colony value `:1448-1454`. |

## Per-stage trace

- `spray_adjacent` placement sets a 90 m drift standoff (`src/farmbench/engine/bees.ts:187-191`), so `driftExposure` is high when wind carries toward the hives (`:1115-1127`).
- On a successful draw, `driftHealthLoss = 5` health points (`:1150`) and is subtracted at `:1253-1258`.
- The siting hazard fallback for `spray_adjacent` is `0.15 * driftExposure` (`:1162-1164`), which directly reduces nectar flow (`:1218-1221`) and forage weather (`:1233`).
- Honey gain is therefore reduced both immediately (nectar multiplier) and through colony health/population.

## Notes

- `spray_adjacent` is genuinely worse than `near_bloom`/`yard` for drift. No gap in this stage.
