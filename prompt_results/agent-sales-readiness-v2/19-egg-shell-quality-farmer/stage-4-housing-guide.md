# Stage 4 — Housing guide

Design intent: guide-compliant housing must pay a premium through a live sale path.

Current source: `HOUSING_GUIDE_MATRIX` is defined at `engine/housing.ts:177` with `eggPremiumMultiplier: 1.12` for free-range (`:185`) and `1` for confinement (`:201`); `eggPremiumMultiplierFor` (`:288-289`) is the accessor (the prompt's `eggPremiumMultiplier` name does not exist — F19-03). The live sale uses `eggHousingPremiumMultiplier` (`registry-livestock-sales.ts:240-254`), which resolves persisted `housingId`/`housing` to a housing kind and calls `eggPremiumMultiplierFor`; its result multiplies `baseRevenueCents` at `:981`.

Runtime caveat (F19-05, Medium): importing `housing.ts` before `grazing.ts` under Node ESM throws `ReferenceError: Cannot access 'HOUSING_GUIDE_MATRIX' before initialization` — `grazing.ts:100` calls `eggPremiumMultiplierFor` at module-evaluation time while the matrix is still in TDZ. Importing `grazing.ts` first works (`rangePct = 0.12`). Fix: move `HOUSING_GUIDE_MATRIX` above any module-init derived constant, or make the derived premium a literal with a sync assertion. [runtime-probed]

Verdict: **premium is live; module-init order is fragile.** [source-verified + runtime-probed]
