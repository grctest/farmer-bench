# Stage 3 — Setup

## Intent

`lat.md/livestock.md#Poultry-lifecycle-and-hatchery` describes `register`, `set_eggs`, `place`, `light`, `molt`, and `status`, with owner-only Night hatching and a 21-day incubation / 126-day pullet rear / 63-day broiler grow-out.

## Surface trace

- `manage_poultry` is registered once at `src/farmbench/tools/registry/poultry.ts:23-143`, phase `M/A/E`.
- `registerPoultryCycle`, `setIncubatorEggs`, `advanceHatcheryNight`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`, and `advanceLayerProgramNight` live in `src/farmbench/engine/poultry.ts`.
- Owner-only Night execution is wired by `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:541-564`, called at `:593-604`).
- `assertPoultryState` is called from the invariant hub at `src/farmbench/engine/state/invariants.ts:116-118`.

## What works — runtime-probed

- All six action names executed through the dispatcher.
- `register` on `H-001` succeeded and repeat registration returned `ALREADY_CONTAINED`.
- A 100-egg batch hatched at Night with 83 chicks on seed 1, emitted `HATCH_COMPLETE`, and reached `rearing`; no worker was hired.
- `place` raised head count, stamped placement date, and enforced once-only placement.
- A placed layer batch reached `laying` after the rearing window.
- `light` and `molt` mutate real batch state; the year probe completed 1,460 ticks without harness errors.
- Generated schemas contain `action`, `herdId`, `eggs`, `batchId`, and `hours`.

## Prior finding re-status

### CF-18 — FIXED

`registerPoultryCycle` now seeds a laying batch for a mature layer flock (`src/farmbench/engine/poultry.ts:116-133`). The W4 regression test asserts 60 laying birds, 14-hour light, and a multiplier above 0.9 (`tests/unit/w4-poultry.test.ts:43-60`). The v5 runtime probe also observed immediate egg accrual from the registered opening flock. The 147-day registration blackout is closed.

## Broken or misleading

### CF-28 — only the first laying batch produces

`layerProductionFactor` uses `.find` for one laying batch (`poultry.ts:407-413`), and `productUnitsPerHead` scales from that single `layingHead` (`src/farmbench/engine/livestock-tick-helpers.ts:531-539`).

**Runtime-probed.** A registered 60-head opening flock plus an 83-chick placed batch did not add the second batch's output. After both were laying, `productUnits` was about 7,014, consistent with only the original 60-bird batch driving production. Buying additional layers into the existing herd likewise does not create a new laying batch.

### CF-32 — placement does not initialize chick age, weight, or cohort truth

`placeChicks` adds head and stamps the batch, but does not set `daysSinceBirth` or `avgWeightKg` (`poultry.ts:298-312`). The existing broiler herd grows during incubation, then new chicks inherit its aggregate weight.

**Runtime-probed.** One broiler bought as a seed bird reached 1.87 kg before 473 chicks were placed; after placement the whole 474-head herd carried that weight. This skips early growth and corrupts batch economics. Layer batches avoid the weight issue but still lack age, so brooder phase checks cannot work.

### CF-42 — action schema is permissive and bloated

The generated `manage_poultry` schema exposed 417 properties because common keys are merged into every fallback tool. `action` is only `type:'string'`; valid verbs are described in prose, not enumerated (`src/farmbench/tools/registry.ts:239-252`, `src/farmbench/tools/input-schema-fallbacks.ts:470-477`).

## Exact fixes

1. In `layerProductionFactor`, sum all laying batches' `birdCount`, apply the herd-head cap once, and reconcile batch counts on purchase, mortality, cull, and processing.
2. Add batch-specific age/weight fields or create a separate herd per placed batch. Initialize age/weight at hatch/placement and prevent the seed brood from advancing before hatch.
3. Give `manage_poultry` a hand-written schema with an action enum and per-action required arguments; stop merging unrelated common keys into typed tools.

## Verdict

**Exposed: yes. Reachable: yes. Functional: partial.** Owner-only hatching and the documented actions work, and CF-18 is fixed, but multi-batch production and placed-cohort biology are not correct.
