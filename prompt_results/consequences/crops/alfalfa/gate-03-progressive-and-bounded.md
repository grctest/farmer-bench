# Gate 3 — Progressive and bounded (alfalfa)

Verdict: **Pass (source-derived; not re-probed).**

- Stand age decays 12% per year past age one down to a 0.65 floor (`alfalfaStandAgeFactor`, `src/farmbench/engine/crop-quality.ts:595`; `lat.md/crop-operations.md:72`), bounded.
- Water stress uses alfalfa Ky `{overall:1.1}` (`src/farmbench/engine/yield.ts:205`) through `etDeficitYieldFactor`.
- Forage quality degrades with bloom stage and rain (`alfalfaForageQuality`), bounded by grade bands.
- Wet-bale heating risk and storage decay progress at Night (`siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts`; `advanceStoredCropQuality`, clamped 0.95).
- Per-cut GDD accumulates on the stand; a cut lot is settled in integer tonnes.

Evidence: source-verified.
