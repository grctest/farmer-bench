# Stage 5 — Honey flow

Does `apiaryBloomActive` and the bloom bonus translate into measurable daily honey gain?

Verdict: **Functional** (source-verified). Runtime honey accrual not re-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A (engine) | — |
| Registration/availability | Live | `createApiarySystem` (`src/farmbench/engine/bees.ts:971`). |
| Handler | Live | `updateColony` (`src/farmbench/engine/bees.ts:1210-1235`). |
| Engine mutation | Live | `nectarFlow` at `src/farmbench/engine/bees.ts:1213-1223`. |
| Scheduler/Night caller | Live | Nightly tick with `completedClock`. |
| Persisted state/invariants | Live | Colony honey/health/population persisted (`src/farmbench/engine/bees.ts:1416-1454`). |
| Observation/alert | Live | `bloomActive`, `inBloom`, `forageIndex` (`src/farmbench/engine/observe-views.ts:2757`, `:2801-2814`). |
| Ledger/NAV | Indirect | Colony value (`src/farmbench/engine/bees.ts:1448-1454`), harvest value (stage 6). |

## Per-stage trace

Nightly nectar flow per colony:

```
nectarFlow = inNectarSeason && queenright && !rented
  ? (daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard) / 4) * water.nectarFactor
  : 0
```

(`src/farmbench/engine/bees.ts:1213-1223`).

- `daily_nectar_flow_kg` from `apiary.json:16` (0.08 kg).
- `bloomMultiplier = bonus.nectarMultiplier * (apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR)` where `WILDFLOWER_GAP_FACTOR = 0.55` (`src/farmbench/engine/bees.ts:67`, `:1187-1189`).
- The `/4` matches four phases per day, so honey accrues per phase tick.
- `apiaryBloomActive` is consulted in the flow path, satisfying the prompt's check.

## Gap

- For colonies with no field seam, `bloomMultiplier` stays 1 and `blooming = inNectarSeason` (`src/farmbench/engine/bees.ts:1166-1191`), bypassing both the wildflower gap penalty and the field bloom bonus. See [F33-04](findings-and-fixes.md).
