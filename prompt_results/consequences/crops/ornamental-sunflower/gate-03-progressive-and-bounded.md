# Gate 3 — Progressive and bounded (sunflower_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Per-cut GDD is 720 °C·d (`sunflower_flowers.json`); a cut requires `flowering`, so a lagging stand delays rather than resets.
- Vase-life decay is monotone (`advanceFlowerQuality`, `src/farmbench/engine/flower-quality.ts:153`), with the warm/no-cooler baseline 24 °C/55% RH (145-146).
- Grade cascade is bounded to `florist_a → b → c → cull` (`GRADE_ORDER`, 44).
- Water stress uses `sunflower_flowers` Ky `{overall:1.0, flowering:1.25}` (`src/farmbench/engine/yield.ts:220`).
- Heat/lodging are bounded by `floweringHeatYieldFactor` and stand quality; integer bunch quantities are enforced.

Evidence: source-verified.
