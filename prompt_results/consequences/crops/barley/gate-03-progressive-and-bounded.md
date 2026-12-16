# Gate 3 — Progressive and bounded (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress uses the small-grain Ky `{overall:1.0, boot_anthesis:1.3}` (`src/farmbench/engine/yield.ts:202`) via `waterStressCropIdFor('barley') === 'small_grain'` (`yield.ts:243`).
- Protein responds continuously to effective N and is clamped to 7–16% (`barleyProteinPctFromNitrogen`, `src/farmbench/engine/crop-nutrients.ts`); the malting band is 9–12.5% (`maltingBarleyQuality`, `src/farmbench/engine/crop-quality.ts:1930`).
- Germination decays per 30 days in storage (`germinationDecayPctPer30Days`), and DON risk is bounded (`donAdjustedMycotoxinRisk`); storage decay clamps at 0.95 cumulative (`advanceStoredCropQuality`).

Evidence: source-verified.
