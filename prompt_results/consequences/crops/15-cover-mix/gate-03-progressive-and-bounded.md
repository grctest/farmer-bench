# Gate 3 — Progressive and bounded

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `terminate_crop` (cover), `terminate_intercrop`, `graze_cover_crop` |
| Handler | `applyCoverTermination`, `terminateIntercrop`, `grazeCoverCrop` |
| Engine mutation | Whole-field N = `38 lb/ac × 1.12085 × biomassFraction` where `biomassFraction = min(1, biomassKgHa / COVER_MIX_FULL_BIOMASS_KG_HA)` (`src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `COVER_MIX_FULL_BIOMASS_KG_HA = 6178` in `src/farmbench/engine/phenology.ts`) |
| Clamps | `biomassKgHa` clamped to `[0, 6178]`; fraction clamped to 1; seedbank multiplied by 0.85 and stays within the invariant band 0..1; `advanceWeedSeedbank` clamps 0..1 |
| Integer quantities | N rounded to whole kg/ha; service cents rounded (`5000 × acres`); forage rounded to 2 dp |
| Persisted before/after | biomass 6178 → N ≈ 42.6 kg/ha; biomass 800 → N ≈ 5.5 kg/ha (whole field). Intercrop path: any biomass → 43 kg/ha |
| Exact source symbol | `applyCoverTermination`, `coverMixBiomassKgHa`, `COVER_MIX_FULL_BIOMASS_KG_HA`, `terminateIntercrop` |
| Evidence class | source-verified |

## Bounds assessment

- The **whole-field** N credit is progressive in biomass and bounded by the full-stand constant. Grazing reduces `forageKgHa`, so a later whole-field terminate is proportionally smaller.
- The **intercrop** N credit is a constant: `terminateIntercrop` reads `INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa` (43 kg/ha) with no biomass factor. A 30-day-old thin stand and a full canopy bank identically (CM-01).
- The weed-seedbank suppression is a one-time `× 0.85` at termination; there is no progressive seed-set accumulation tied to the cover (CM-05).
