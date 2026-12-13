# Gate 4 — Propagating (cover mix)

Verdict: **Pass on follower-field effects; gap on weed escape** (source-verified).

Real couplers:

- Rotation quality: `refinedRotationQualityFactor` multiplies `×1.02` when the successor is rotation-credit-eligible and the last crop was `cover_mix` (`src/farmbench/engine/crop-quality.ts:665-668`; eligibility `rotationQualityCreditEligibleSuccessor` at `:633`).
- Weed pressure: `rotationWeedPressure` subtracts `0.05` when the previous crop was `cover_mix` (`crop-quality.ts:1727`), reaching the follower's quality factor at `:672-673`.
- Soil N: termination N enters `field.soil.nitrogenKgHa` via `applyNutrients`; the next crop's `nitrogenStressFactor` reads the soil pool.
- Shared labour: grazing debits cash/labour through `pay(...,'labor')` in the same ledger the rest of the farm uses; herd feed reserve is a shared resource.

Gap: there is no weed-escape propagation from a cover left standing or terminated after seed set. `advanceWeedSeedbank` exists but has no caller that passes `escaped: true` for a cover stand; the whole-field termination only applies a suppression multiplier. So `N2`/`N3` cannot raise the follower's `weedSeedbank` in current source.

Exact source symbols: `refinedRotationQualityFactor`, `rotationWeedPressure`, `rotationQualityCreditEligibleSuccessor`, `applyNutrients`, `advanceWeedSeedbank`.
Evidence class: source-verified.
