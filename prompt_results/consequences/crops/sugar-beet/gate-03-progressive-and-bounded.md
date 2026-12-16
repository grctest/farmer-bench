# Gate 3 — Progressive and bounded (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- Sugar/tare/value-factor bands are bounded: sucrose 11–21% (base 16.5), tare 4–20% (base 6), value factor clamped 0.75–1.2 (`SUGAR_BEET_QUALITY_BANDS`, `src/farmbench/engine/crop-quality.ts:259,309-310,323-354`).
- Clamp decay progresses with days and condition: rot multipliers 1/1.8/2.4/3 for protected/warm/wet/frozen (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`), no instant wipe.
- Frost exposure is 0.5% per sub-zero degree, capped at 5% (`rootFrostExposureLossPct`).
- Storage aging is clamped at 0.95 cumulative (`advanceStoredCropQuality`), with Night shrink/heating from `market-system.ts`.

Evidence: source-verified.
