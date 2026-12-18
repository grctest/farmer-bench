# Stage 8 — Beneficial and wildlife interaction

**Verdict: Not functional (entity-specific).** The shared suppression functions
are live, but neither biological channel can act on `potato_pvy` /
`potato_blackleg`: no beneficial organism targets a disease, so
`release_beneficials` is refused on potato and `beneficialSuppression` returns 1;
wildlife species do not include potato, so `wildlifeFieldFactor` returns 1.
(PP-04 Medium.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `wildlifeFieldFactor`, `release_beneficials` all exported/registered. |
| R | fail (entity) | `beneficialTargetsCrop(beneficialId, 'potato')` is false for every catalogued beneficial; no wildlife species hosts potato. |
| X | pass (generic) / fail (entity) | Release handler refuses before cash (`INCOMPATIBLE_BENEFICIAL`); live suppression caller exists but cannot fire. |
| F | fail (entity) | Suppression multiplier is exactly 1 for both potato disease ids and for potato wildlife. |
| O | partial | `activeBeneficialReleaseView` and `get_wildlife_status` publish state, but no release can be created for these diseases. |
| S | pass | No cash/inventory mutation on a refused release. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Beneficial catalog | `beneficials.ts#BENEFICIAL_PROFILES` 21–54 | source-verified | Targets only `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite`; no disease target. |
| Crop gate | `beneficials.ts#beneficialTargetsCrop` 315–322; `#cropRelevantPestIds` 306–310 | source-verified | potato relevant ids = late_blight/PVY/blackleg; no intersection → false. |
| Live suppression | `beneficials.ts#beneficialSuppression` 356–378; `#cropRelevantBeneficialSuppression` 331–353 | source-verified | Returns 1 when no release targets the id; `MIN_SUPPRESSION = 0.4` floor (63). |
| Live caller | `agronomy.ts#fieldPestSuppression` 844–856, called at 1715–1741 | source-verified | Uses `pestProfileIdsForPressure` (excluding provisional unless settled), so even the id list omits PVY/blackleg by default. |
| Advisory helper | `beneficials.ts#beneficialFieldFactor` 279–286 | source-verified | Used in `field-work.ts:790` scouting only; not a settlement driver. |
| Wildlife | `wildlife.ts#WILDLIFE_PROFILES` 32–84; `#wildlifeFieldFactor` 504+ | source-verified | Species crops: corn/soybean/alfalfa/wheat/sunflower; no potato → factor 1. |
| Tool refusal | `field-work.ts#release_beneficials` 1724+; handler check at `beneficials.ts:145` | source-verified | `INCOMPATIBLE_BENEFICIAL` before ledger write. |

## Complete trace

- `release_beneficials` on a potato field calls the handler which checks
  `beneficialTargetsCrop(beneficialId, cropId)` (`beneficials.ts:145`). For every
  catalogued beneficial the target ids are insect pests, while
  `cropRelevantPestIds('potato')` is the three disease ids, so the check fails
  and the tool refuses before any cash or inventory moves.
- Even if a release were somehow persisted, `beneficialSuppression(field,
  'potato_pvy'|'potato_blackleg', clock)` scans active releases and matches
  `targetPestIds.includes(pestId)` (366–373); no profile lists either id, so
  `strongest` stays 0 and the function returns exactly 1 (376–378). The live
  `cropRelevantBeneficialSuppression` caller in `agronomy.ts#fieldPestSuppression`
  therefore cannot reduce the persisted loss for these diseases (same conclusion
  as the late-blight audit's PLB-02).
- `wildlifeFieldFactor` returns 1 for crops absent from `WILDLIFE_PROFILES`
  (potato is absent), so the wildlife trailing factor in `fieldPestQuality`
  (`agronomy.ts:1742`) is inert for potato.
- `beneficialFieldFactor` is correctly treated as a scouting/advisory helper
  (`field-work.ts:790`), not a settlement driver — this part of the prompt's
  intent is satisfied.
- There is no "beneficial release" recovery path for a PVY/blackleg outbreak,
  which matters for stage 10 recovery options.

## Findings

- PP-04 (Medium) — add a disease-targeting beneficial (and register it), or stop
  advertising a beneficial-release enabling tool for these diseases. Exact fix
  and regressions in [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes).

Runtime behaviour was not re-probed; no dispatcher probe.
