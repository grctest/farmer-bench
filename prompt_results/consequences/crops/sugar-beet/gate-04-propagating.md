# Gate 4 — Propagating

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

| Spread path | Mechanism | Evidence |
|---|---|---|
| Clamp rot across lots | `advanceStoredCropQuality` iterates every root lot; condition multiplier per lot | `crop-quality.ts:1218`, `:1540` |
| Frost across unprotected lots | `applyRootFrostExposure` maps every root-weight lot, skipping `protected` | `crop-quality.ts:480` |
| Rough lifting → tare | 6% breakage raises tare at harvest lot | `crop-completion-harvest.ts:1149` |
| Rotation pressure | `ROTATION_INTERVAL_YEARS.sugar_beet = 3`; refined rotation factor reads last four seasons | `crop-quality.ts:1645`, `:640` |
| Plow obligation | `PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet = 'sugar_beet_plow_due'` | `field-history.ts:791` |
| Coop/fallback cash | `CONTRACT_FALLBACK_FACTOR` prices unsigned lots | `timing-curves.ts:1111` |

**Gap:** sugar beet is absent from `UNHARVESTED_HISTORY_MARKERS`
(`field-history.ts:694`), so skipped harvest does not propagate the unharvested
carryover fitness penalty through `unharvestedCarryoverFitnessFactor`.
[Enhanced: no planting row is written at all - `withPlantingHistoryQuality`
(`field-history.ts:669`) has no caller and every history writer records a
harvest yield - so the skipped season adds no rotation-pressure row either,
and the marker path cannot fire for any crop.] **Verdict: partially pass.**
