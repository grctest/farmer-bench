# Stage 3 — Forage restriction (smoke and bees)

**Intent.** Does a smoke work-window flag reduce bee flight / `forageIndex` in the simulation?

**Source-verified chain.** `bees.ts:919-923` resolves `smokeIndex` from `state.extendedSystems.workWindow.today.smokeIndex`, falling back to 80 when a `wildfire_smoke` event is active. That index enters `apiary-quality.ts#forageIndex:358` via `smokeForageFactor(smokeIndex)` (`:394`, helper at `:57`): onset 35, linear to 0 at 100. `bees.ts:1090-1098` passes it to the daily `forageIndex`, which multiplies `nectarFlow` through `updateColony`'s `forageWeather` (`:1100-1124`); settlement recomputes the same index (`bees.ts:1510-1519`), so smoke reduces contract fees too.

**Runtime probe:** `forageIndex` clean=1.0, smokeIndex 80=0.308 (same weather otherwise); `smokeHoneyTaintRisk` is separate (stage 4). Flight curtailment is live on both honey and contract paths.

**Verdict:** forage restriction is real and consequential; no finding at this stage.
