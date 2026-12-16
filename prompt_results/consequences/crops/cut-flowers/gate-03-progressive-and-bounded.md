# Gate 3 — Progressive and bounded (cut_flowers)

Verdict: **Pass (source-derived; not re-probed).**

- Per-cut GDD is 650 °C·d (`cut_flowers.json`), accumulating on the stand; a cut requires `flowering`, so a lagging stand delays the cut rather than resetting.
- Vase-life decay is monotone: `advanceFlowerQuality` (`src/farmbench/engine/flower-quality.ts:153`) reduces quality each night, with `NO_COOLER_TEMPERATURE_C = 24` and `NO_COOLER_RH_PCT = 55` (145-146) as the warm/no-cooler baseline.
- Grade cascade is bounded to the ordered ladder `florist_a → b → c → cull` (`GRADE_ORDER`, `flower-quality.ts:44`).
- Water stress uses `cut_flowers` Ky `{overall:1.0, flowering:1.3}` (`src/farmbench/engine/yield.ts:219`).
- Integer bunch quantities are enforced by the lot and sale paths.

Evidence: source-verified.
