# Gate 3 — Progressive and bounded (potato)

Verdict: **Pass (source-derived; not re-probed).**

- Blight quality is `clamp(1 − 0.6 × pressure, 0.4, 1)` (`potatoBlightQuality`, `src/farmbench/engine/crop-quality.ts`), bounded.
- Cure returns storability in 0.45–0.95 and curing days from soil temperature (`potatoCureOutcome`, 139), and 30-day storage loss is bounded 1–12%; cellar rot share accrues 0–60% from warm/wet days past the catalog root window (`potatoCellarRotSharePct`).
- Storage aging is clamped at 0.95 cumulative (`advanceStoredCropQuality`); Night shrink/heating run from `market-system.ts`.
- Water stress uses potato's Ky `{overall:1.1, tuber_initiation_bulking:1.25}` (`src/farmbench/engine/yield.ts:203`).

Evidence: source-verified.
