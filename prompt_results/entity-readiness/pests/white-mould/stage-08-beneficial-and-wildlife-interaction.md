# Stage 8 — Beneficial and wildlife interaction

**Verdict: Fully functional (neutral for this disease by design).** The live
settlement path folds beneficial and wildlife factors into the same field quality
that carries white-mould pressure. No `BENEFICIAL_PROFILES` entry targets a disease,
so a release correctly contributes a factor of 1 for white mould; the documented
`beneficialFieldFactor` is confined to an advisory read.

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status` registered once. |
| R | pass | Reachable in field_work; releases refuse crops/targets with no published guild. |
| X | pass | `releaseBeneficials` charges and stores a capped record; agronomy applies suppression. |
| F | pass (neutral for disease) | Factors multiply field quality; no beneficial targets `white_mould`. |
| O | pass | Active-release view, wildlife status, field status publish factors. |
| S | pass | Records bounded, winter-killed across years; invariant-safe. |
| P | not re-probed | No second-season runtime replay. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Beneficial profiles | `beneficials.ts#BENEFICIAL_PROFILES` 21–54 | source-verified | Targets only `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` — all insects. |
| Live suppression | `beneficials.ts#beneficialSuppression` 356–379, `#cropRelevantBeneficialSuppression` 331–353 | source-verified | `MIN_SUPPRESSION=0.4` floor; factor 1 when no targeting release. |
| Agronomy fold | `agronomy.ts#fieldPestSuppression` 844–862; call 1715–1741 | source-verified | Passes active pest ids from `pestProfileIdsForPressure`, so white-mould-only pressure gets factor 1. |
| Advisory helper | `beneficials.ts#beneficialFieldFactor` 279–299; caller `field-work.ts:790` | source-verified | Used in `get_field_status` advisory quality, not settlement. |
| Wildlife factor | `wildlife.ts#wildlifeFieldFactor` 504–530 | source-verified | Trailing multiplier in `fieldPestQuality` (`agronomy.ts:1742`), gated by `economicThresholdForSpecies`. |
| Threshold floor | `wildlife.ts#economicThresholdForSpecies` 320–337 → `pests.ts#economicThresholdPressure` | source-verified | Same live threshold authority as stage 5. |

## Complete trace

- `releaseBeneficials` (`beneficials.ts:129–...`) checks `beneficialTargetsCrop`
  (315–322), which intersects the beneficial's `targetPestIds` with
  `cropRelevantPestIds(cropId)` (all published profiles for that crop). A soybean field
  passes because its aphid/mite profiles are relevant; the suppression for
  `white_mould` is still 1 because no beneficial profile lists that pest id.
- Settlement: `agronomy.ts:1715–1741` calls `fieldPestSuppression(field, cropId, clock,
  activePestIds)` where `activePestIds = pestProfileIdsForPressure(soybean, components,
  {stage, settledProfileId})`. For white-mould-only pressure this contains
  `white_mould`; `cropRelevantBeneficialSuppression` narrows to relevant ids and
  returns `beneficialSuppression(field,'white_mould') = 1`. Correct neutral result.
- `wildlifeFieldFactor` is a separate trailing multiplier (1 when no wildlife seam),
  also folded into `fieldPestQuality` at 1742. It shares the economic-threshold
  authority but not white-mould pressure — a distinct guild.
- `beneficialFieldFactor` appears only in the advisory `get_field_status` computation
  (`field-work.ts:790`), never in a settlement caller — correctly advisory.

## Findings

- No finding. The absence of a disease-targeting beneficial is a published-catalog
  scope limit, not a missing live path for white mould.

## Resolved since prior audit

"beneficialSuppression live; wildlifeFieldFactor trailing" is confirmed, with the
added precision that neither can suppress `white_mould` because no beneficial profile
targets a disease.

**Evidence class:** **source-verified**; no runtime probe.
