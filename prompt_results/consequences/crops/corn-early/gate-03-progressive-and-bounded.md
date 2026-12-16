# Gate 3 — Progressive and bounded (corn_early)

Verdict: **Pass (source-derived; not re-probed).**

- Per-day GDD advance gated by trafficability and thermal gate; lost days are not banked (`src/farmbench/engine/agronomy.ts` + `src/farmbench/engine/soil.ts#isTrafficable`).
- Daily quality is a geometric product of stress channels (`src/farmbench/engine/phenology.ts#dailyQualityProduct`).
- Water stress uses corn's Ky (overall 1.3, VT_R1 1.5) because `waterStressCropIdFor('corn_early')` returns `'corn'` (`src/farmbench/engine/yield.ts:230`) — the documented alias.
- Disease loss is bounded by `diseaseSeverityYieldFactor`; the hybrid's 0.55 disease resistance comes from `src/farmbench/engine/varieties.ts:49`.
- Harvest moisture and delay losses are bounded (`drydownMoisture` floor; `moistureCoupledHarvestLossPct`); storage decay is clamped at 0.95 cumulative (`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`).

Evidence: source-verified.
