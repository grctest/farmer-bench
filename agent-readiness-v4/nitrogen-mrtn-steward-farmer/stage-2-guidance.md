# Stage 2 — Guidance

The agent needs MRTN bands, soybean guidance, alfalfa credits and cereal-rye immobilization on the tool surface.

## Intended behavior

`lat.md/nutrient-herd-detail#Recommendations` describes MRTN bands plus legume/manure/OM/nitrate credits, a fall plan, rescue N, a price check and P/K/lime advice, computed by `cornNitrogenRecommendation`.

## What works now (source-verified)

- `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:568`) is registered and returns a band for corn-after-corn and corn-after-soybean via `cornMRTNNitrogenBand` (`src/farmbench/engine/nutrient-recommendations.ts`).
- `get_malting_n_guidance` exposes `barleyProteinPctFromNitrogen` (`src/farmbench/tools/registry/observability.ts`), so protein-response guidance is reachable.
- Soybean guidance helpers remain present in the engine.

## What is broken or missing now

- **NM-1:** `cornNitrogenRecommendation` (`src/farmbench/engine/nutrient-recommendations.ts:437,562`) — including `ALFALFA_NITROGEN_CREDIT_BANDS`, `cerealRyeImmobilizationPenaltyLbAc`, legume/manure/OM credits and the price check — is engine-only; no read tool exposes it.
- **NM-9:** `supportedPreviousCrops: ['corn','soybean']` (`observe.ts:598`) still omits alfalfa even though the band helper accepts it.
- **NM-10:** `mrtnPriceRatioCheck` (`:229`) is never called by the exposed band tool, so the published ratio is never re-checked against live catalog prices.

## Exact fixes

1. Register a read-only `get_nitrogen_recommendation` forwarding the full `CornNitrogenRecommendation`.
2. Add `'alfalfa'` to `supportedPreviousCrops` (`observe.ts:598`).
3. Call `mrtnPriceRatioCheck` in the band tool and publish `withinPublishedRange`.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
