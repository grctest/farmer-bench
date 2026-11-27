# Stage 6 — Yield factor mechanics (`apple`)

**Stage verdict: Partially functional.** Every term of `perennialBlockFactor` is implemented and consumed by `harvestBlock`; the `agronomy.ts` consumer is unreachable for a pure block field.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| Base `0.25 + age/(bearingAgeYears×1.5)` | S | `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor:646–647` | pass |
| Unpruned ×0.85 | S | `src/farmbench/engine/perennial-blocks.ts:648` | pass |
| Overload `×(1 − min(0.25,(load−target)×0.005))` | S | `src/farmbench/engine/perennial-blocks.ts:649–652` | pass |
| Biennial ×(1−0.18) only when last > mean over **non-advisory** history | S | `src/farmbench/engine/perennial-blocks.ts:653–659` | pass |
| Noise ×(0.97 + noise×0.03) on `agronomy.yield_noise` stream | S | `src/farmbench/engine/perennial-blocks.ts:660–667`; `src/farmbench/core/rng.ts#RNG_STREAMS:13` | pass |
| Clamp [0.6, 1.2], rounded to 1e-3 | S | `src/farmbench/engine/perennial-blocks.ts:668` | pass |
| Factor consumed in `agronomy.ts` | S | `src/farmbench/engine/agronomy.ts:1165` | pass (call exists) |
| Factor live for a pure orchard block field | S | `plant_field` refuses occupied fields (`registry/field-work.ts:116`), so no `cropStand` coexists with a block through public tools | **fail P-06** |
| Factor persisted on the block | S | inputs (`cropLoadPct`, `lastPruneYearIndex`, `yieldHistory`) persist; the computed factor is not stored | pass (by design) |

## Full trace

- **Tool/action** — no dedicated tool; the factor is computed inside `harvestBlock` and read by `get_perennial_status` indirectly through yield history.
- **Registration/availability** — n/a (engine helper with two live callers: `harvestBlock` and `createAgronomySystem`).
- **Handler** — `harvest_perennial_block` forwards the run seed so the noise term is seed-addressable (`registry/perennial-blocks.ts:166–174`).
- **Engine mutation** — `recordBlockYield` appends the rounded quality factor to bounded history (`MAX_BLOCK_YIELD_HISTORY = 4`, `perennial-blocks.ts:156`, `:423–430`). Advisory records are filtered out of the biennial mean at `:653`.
- **Scheduler/Night** — noise uses `rngPhaseCoordinate(clock.yearIndex,'night','perennial',field.id)` and `uniform(seed,'agronomy.yield_noise',clock.day,phase,0)`; no Night mutation.
- **Observation** — `get_perennial_status` reports `yieldHistory` and training factors; the computed factor itself is not published.
- **Ledger/NAV** — the factor drives `quantityLb` and grade in `harvestBlock:458–477`, so it reaches lot value and, if the sale worked, cash (see stage 8).
- **Invariants** — each history score is bounded 0–1 and history length ≤4 (`invariants-extra.ts:391–395`).

For a four-year apple block at bearing age the base is `0.25 + 4/6 ≈ 0.917`; unpruned becomes `≈0.779`, which falls into the US No. 2 grade band (≥0.7). With training factors capped at 1.15 and factor clamp 1.2, maximum gross realizable value is `20,000 × 45 × 1.38 = 1,242,000¢/ac`, still below the 1,800,000¢/ac establishment cost.
