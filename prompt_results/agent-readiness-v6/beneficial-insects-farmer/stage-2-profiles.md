# Stage 2 - Profiles

Can the agent discover each beneficial's target pests, efficacy, cost, persistence, species/crop fit, and trade-offs before spending?

Verdict: **Functional** with a narrow catalogue (source-verified; bands provisional).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) is published through `src/farmbench/engine/observe.ts:328-337` (`catalogues.beneficials`) with `enablingTool: 'release_beneficials'`. | source-verified |
| Reachable | Observation is a phase-`*` read; no prerequisite. | source-verified |
| Executed | `beneficialProvenanceId` (`beneficials.ts:236-244`) maps each id to its provisional/source register row; `src/farmbench/catalog/provisional.ts:838-870` registers the four release bands with `beneficial-efficacy-unverified`. | source-verified |
| Effective | The same `BENEFICIAL_PROFILES` object is consumed by the release handler (`field-work.ts:1737-1790`), suppression math (`beneficials.ts:283-383`) and the greenhouse handler (`greenhouse.ts:142-214`); there is no second table. | source-verified |
| Observable | Targets, cost per acre, efficacy and persistence are all in the profile row; `economicThreshold`-style trade-off advice exists for wildlife but not for beneficials. | source-verified |
| Recoverable | n/a (read). | n/a |

## Trace

- Profiles: `lady_beetle` (soybean aphid; 0.35 efficacy; 1,800 c/ac; 30 d), `lacewing` (soybean aphid, corn rootworm; 0.30; 2,200; 35 d), `parasitic_wasp` (corn rootworm; 0.40; 2,600; 25 d), `predatory_mite` (corn rootworm; 0.25; 2,000; 28 d).
- Crop fit is derived, not stored: `cropRelevantPestIds` (`beneficials.ts:310-314`) scans `PEST_PROFILES` for profiles whose `cropIds` include the crop, and `beneficialTargetsCrop` intersects that set with the organism's targets.
- Trade-offs an agent can read: higher efficacy costs more per acre and usually persists less (wasp 0.4/2,600/25 d vs lady beetle 0.35/1,800/30 d); multi-guild organisms (lacewing) trade lower efficacy for breadth.
- Provisional status: the bands are `confidence: low` estimates with no field trial; a 365-day economic result from them is a model output, not a validated return.

## Notes

- Only two pest guilds (soybean aphid, corn rootworm) are targeted by any organism, and only eight field crops appear in `PEST_PROFILES`, so every other crop has no compatible beneficial (finding BI-02, Medium). The profile rows themselves are complete for what exists.
