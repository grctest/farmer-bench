# Stage 3 — Trust signal

Question: do `RUMOUR_RELIABILITY` and `rumourTruthRate` produce a per-rumour trust value the agent can actually read and weigh?

## What works

- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY` is a closed tag→band table (0.35 weather_claim … 0.75 land_equipment_sale) and `rumourReliability` throws on an unknown tag (source-verified).
- `rumourItem` publishes `reliability`, `calibratedReliability` (alias) and `confidence` (band × draw) on every delivered row; `RumourItem.evidenceStrength` is documented as a reproducibility key, not calibrated evidence.
- The price tag's direction accuracy is drawn against `rumourReliability('price')` in `seededPriceRumourClaim`, so the band does influence the claim.

## What is broken or missing

- `src/farmbench/engine/info-network.ts#rumourTruthRate` is a deprecated alias of `clampRumourDraw`. Its only references are the public barrels (`public/engine.ts`, `public/engine-misc.ts`) and `api-manifest.json`; no internal consumer calls it (source-verified by grep). It is a published helper with no caller.
- The bands are priors, not measured hit rates: `TownBoardRumour.reliabilityBasis` is `'published-tag-band'` and `trackRecord` is `'not-recorded'`, so an agent can weigh them but cannot learn whether they were right.
- `confidence = reliability * draw` mixes the band with a uniform draw; the observation also publishes `evidenceStrength` (the draw), so the two fields together disclose the band trivially. Not a leak of hidden truth, but it makes `confidence` look calibrated when it is not.

## Evidence

- Source-verified: `info-network.ts` lines 146–187, 232–259, 261–324, 736–755; `public/engine-misc.ts` lines 82–95.
