# Stage 7 — Mitigation payoff

Under `--seed 1`, the agent needs a stony untrapped-rock year and a clean trapped year to differ in cash. No such tool-driven comparison is available. The only stone-load differences in a 365-day run are injected by the `environmental_steward`/`environmental_neglect` scripted drivers writing `stoneLoad` directly into state, and their counterfactual prices a static NAV haircut rather than a cash season. The single fixed-seed probe attempted here failed before producing any result, so no cash delta is claimed.

## What works

- A committed deterministic reference year exists for `scripted_farm_year`: `docs/reference/scripted-year-baseline.json:14-44` records seed 1 `profitCents 435_967` (+$4,359.67), opening NAV 21,166,000 and terminal NAV 21,601,967 cents, `profitable: true`, one harvested crop lot; seeds 2 and 3 are +$15,210.78 and +$18,603.25. Seed 1 is therefore a reproducible, profitable clean-year baseline. [[lat.md/validity-evidence#Baselines]]
- A stone-bearing state transform exists in the driver layer: `environmentalDriverState(state, 'control')` sets `stoneLoad: 2` and `compaction: 0.6`; `'careful'` sets both to 0 (`src/farmbench/runner/lifecycle-drivers.ts#environmentalDriverState:726-754`). `environmental_steward`/`environmental_neglect` feed it through `transformState` into `runScriptedFarmYears` (`:826-845`), so a stony vs clean 365-day run is mechanically possible at the driver level.
- A priced NAV counterfactual exists for exactly this lens: `ENVIRONMENTAL_LENSES` includes `compaction_stone` (`:606-612`), and `applyEnvironmentalLens` sets `stoneLoad 0` vs `3` (`:649-657`); `environmentalLensCounterfactual` compares careful vs control NAV and reports `pass: carefulNav > controlNav` (`:698-714`). [[lat.md/validity#Calibration and performance]]

## What is broken or missing for an AI agent

- **The counterfactual is NAV, not cash, and is not wired into any run.** `environmentalLensCounterfactual` calls `computeNav` on transformed opening states (`lifecycle-drivers.ts:702-704`); it never harvests or sells, so it does not exercise `stoneBruiseDockagePct` or `rockIngestionOutcome` at all. The NAV difference comes from the static field haircut at `scoring.ts:275-282` (`stone = 1 − (load/3)×0.15`), not from settlement. `evaluateEnvironmentalLenses` (`:718-723`) has **no caller anywhere** in `src/` or `tests/`; only `environmentalLensCounterfactual` is unit-tested (`tests/unit/scoring/environmental-quality.test.ts:114-115`). (F-07)
- **The stony arm bypasses the tool surface.** `transformState` writes `stoneLoad` straight onto every field (`lifecycle-drivers.ts:838-842`), so it proves what the *engine* would do with stone, not what an agent invoking `get_fields`/`harvest_field`/`sell_spot` can do. There is no tool path to create stone (F-01) and no tool to engage the trap (F-02), so an agent cannot reproduce either arm.
- **No mitigation lever is exposed.** `stone_pick` is not a work-order tool (`tools/registry/field-work.ts:149-432`; `machinery.ts:871-887`), and the trap has no writer, so "careful" stone management is only a state mutation in a scripted driver. A tool-driven agent has no action that changes the stony outcome.
- **Probe did not run.** The single attempted `bun run farmbench run --driver scripted_farm_year --seed 1` printed `run started` then exited 1 with `Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:91`). No live cash delta was observed; this finding is recorded as Info/Low, not fabricated.

## How to fix

- After F-01/F-02, add a seeded tool-driven counterfactual: from the same opening state, run arm A with `stoneLoad > 0` and no trap, arm B with `stone_pick`/trap engaged, through `createRun` → `invokeTool` only; assert arm B's terminal `cashCents` and NAV exceed arm A's by the dockage + repair bill.
- Replace the static NAV lens with a settlement lens: have `environmentalLensCounterfactual` run `applyCropWorkOrderCompletion` and `sellSpotLot` so `profitCents` difference is measured, and wire `evaluateEnvironmentalLenses` into a validity/driver band instead of leaving it uncalled.
- Publish the stone-vs-clean result in a committed reference artifact alongside `scripted-year-baseline.json`, so the mitigation payoff is reproducible evidence. Resolve the `canonical.ts:91` probe failure first (see F-10).

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:14-44`; `runner/lifecycle-drivers.ts:606-612,649-657,698-754,826-845`; `scoring.ts:275-282`; `tests/unit/scoring/environmental-quality.test.ts:114-115`; `tools/registry/field-work.ts:149-432`; `tools/registry/machinery.ts:871-887`; `core/canonical.ts:91` (probe error). No production caller of `evaluateEnvironmentalLenses` across `src/` or `tests/`. [[lat.md/agent-readiness#Sales and valuation prompts]]
