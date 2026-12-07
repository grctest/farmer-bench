# Stage 7 — Growth and monitoring

**Stage question:** Does the cover stand advance through interseeded → emergence → biomass → dormancy → spring regrowth → terminated, is biomass stage-gated, and does `get_field_status` publish population, stage, biomass, N-credit potential and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Stand creation | `phenology.ts:374` (`createCropStand`) | source-verified | confirmed |
| GDD + stage | `phenology.ts:439`, `:465`, `:588` | source-verified | confirmed |
| Climate advance | `phenology.ts:1129` (`advanceStandDayWithClimate`) | source-verified | confirmed |
| Effective GDD + photoperiod | `phenology.ts:1064`, `:1011` | source-verified | confirmed |
| Cover stage ladder | `phenology.ts:551` (`coverMixStageForStand`) | source-verified | confirmed |
| Biomass from GDD fraction × fitness | `phenology.ts:511-545` (`COVER_MIX_FULL_BIOMASS_KG_HA`, `coverMixBiomassKgHa`) | source-verified | confirmed |
| Night writes forageKgHa = biomass | `src/farmbench/engine/agronomy.ts:2046-2050` | source-verified | confirmed for cropStand
| Field status publishes coverMix block | `observability.ts:1086-1125` (biomass, N-credit potential, service credit, stage, termination window, next tool) | source-verified | confirmed |
| Interseed path biomass is static | `intercropping.ts:196-200` | source-verified | **not advanced** |

## Full trace

Night (`agronomy.ts`) → `advanceStandDayWithClimate` → cover GDD fraction → `coverMixBiomassKgHa` → `field.forageKgHa` → `get_field_status` (`observability.ts:1086`) / `get_intercrop_status` (`registry/intercropping.ts:135`).

## Source-verified specifics

- For a normally planted `cover_mix` stand, biomass is recomputed each Night from thermal time, and the observation block publishes stage, biomass, N-credit potential, service credit and a termination window with `nextTool: 'terminate_crop'`.
- For the interseed seam (no `cropStand`), `forageKgHa` is set once at planting and not driven by GDD.

## Gaps

- The interseed path has no growth curve (CM-BIOMASS-M1).
- Population of the three species is published only as catalog seed rates, not as an emerged per-species stand.
- No runtime probe.
