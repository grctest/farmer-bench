# Stage 2 — Site and soil: best and worst ground

**Stage question:** Are soil class, pH, trafficability, compaction and stone read before interseeding, is the rotation interval 0 honoured, and are the +2% quality / −0.05 weed effects attributable to real cover biomass?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Soil-class multiplier at planting | `src/farmbench/engine/crop-completion.ts:810` | source-verified | confirmed |
| pH factor | `src/farmbench/engine/agronomy.ts:2012` (`phQualityFactor`) | source-verified | confirmed |
| Trafficability gate/reason | `src/farmbench/tools/registry-work-order-harvest.ts:303`; `observe-views.ts:1804`, `:2139` | source-verified | confirmed |
| Rotation interval cover_mix = 0 | `src/farmbench/engine/crop-quality.ts:1658` (`ROTATION_INTERVAL_YEARS`) | source-verified | confirmed |
| +2% quality after cover_mix | `crop-quality.ts:666` (`refinedRotationQualityFactor`) | source-verified | confirmed |
| −0.05 weed pressure after cover_mix | `crop-quality.ts:1727-1737` (`rotationWeedPressure`, `legumeBefore ? -0.05`) | source-verified | confirmed |
| These read the *preceding crop id*, not biomass | `crop-quality.ts:666`, `:1730` | source-verified | **flat flag, not biomass-attributable** |
| Compaction uplift | `crop-completion.ts:1187` | source-verified | confirmed |

## Full trace

`plant_crop`/`plant_intercrop` → field soil → `soilClassYieldMultiplier`/`phQualityFactor` → stand fitness → at termination, `fieldHistory` row written → next crop `refinedRotationQualityFactor`/`rotationWeedPressure` → next crop quality.

## Source-verified specifics

- The rotation interval of 0 means no mandatory gap: cover_mix can follow itself.
- The successor gets +2% quality and a −0.05 weed-pressure offset.

## Gaps

- The +2% and −0.05 effects are keyed on `last === 'cover_mix'`, a flat flag. They are **not** scaled by the biomass actually grown, contrary to the prompt's "attributable to the actual biomass grown". A failed, thin cover earns the same carry as a full one.
- No runtime probe.
