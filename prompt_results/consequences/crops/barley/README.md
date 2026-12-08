# Consequence audit — barley

Scope: the `barley` (spring type) stand, protein/malting grade, Fusarium/DON, drying/storage and the
malting/feed outlets. Runtime behaviour was **not re-probed**.

## Run identity

seed `1` (seeds `2`, `3` not run), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon 365 days (730 for rotation/Fusarium and year-boundary claims),
`realism_v1` for zone/weather seams. Evidence: **source-verified**, **committed-artifact**,
**historical** (leads only). No **runtime-probed** claims.

## Overall verdict

**Partially functional -> Partially functional** (unchanged; economic result still not probed).
Technical: the malting-grade gate, germination decay, Fusarium timing and the grain profile are wired.
Economic: the 95 bu/ac lot at 450¢/bu and the malting premium cannot be asserted without a dispatcher
probe.

### Enhancement pass
Re-verified against current source: 1 confirmed, 1 corrected, 0 invalidated, 0 new.
- B1 corrected: `MALTING_PROTEIN_BAND_PCT` is `{ min: 9, max: 12.5 }`
  (`src/farmbench/engine/crop-quality.ts:1862`), so the `crop-nutrients.ts:130` comment is right
  and the plan-stated 11.5–13.5% band is the stale text.
- B2 confirmed: the 12/5/1 step (`crop-quality.ts:2145-2153`) is also re-derived at settlement
  from holding days (`crop-quality.ts:2322-2333`).
Runtime behaviour was not re-probed (seed 1 / standard / 365-730 days).

## Key source-verified anchors

- Catalog `src/farmbench/catalog/data/crops/barley.json`: GDD 4/28/1100, plant Mar 20–Apr 25
  (opt Mar 25–Apr 10), harvest Jul 5–Aug 10, 95 bu/ac, 450¢/bu, 90 lb/ac seed, 0.85 stand, N ref 80,
  flags `stubble_crop`/`storage_sensitive`/`straw_yielding`, water peak `heading`.
- Ky `small_grain: { overall: 1.0, boot_anthesis: 1.3 }` (`src/farmbench/engine/yield.ts:198`);
  stage map `flowering → boot_anthesis` (`yield.ts:263`).
- Malting: `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1888`) consumed at
  `crop-quality.ts:2334`; protein band `MALTING_PROTEIN_BAND_PCT`, moisture >13.5 and germination
  <95 reject (`crop-quality.ts:1919`–`1926`).
- Germination decay: `germinationDecayPctPer30Days` (`crop-quality.ts:2145`).
- Fusarium: `fusariumTimingAdjustment` (`crop-quality.ts:1964`).
- Handling: `grain` profile, safe storage 12–13%, severe 15%, test weight 48 lb/bu, max drying air
  43 °C (`src/farmbench/catalog/data/grain-handling.json:94`).
- Settlement: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`), malting
  premium `MALTING_PREMIUM_CENTS_PER_BU = 150` (`market-sale-paths.ts:713`), barley moisture dock
  (`market-sale-paths.ts:659`).

## Technical vs economic

- Technical: **supported** for the malting gate and decay; **partial** for the protein-band
  documentation.
- Economic: **plausible, not re-probed**.

## Files

`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
