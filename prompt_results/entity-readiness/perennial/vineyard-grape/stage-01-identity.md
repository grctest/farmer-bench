# Stage: Identity, catalog exclusion and discovery

Verdict: **Fully functional**

Establishment of a block identity that is deliberately outside the annual crop catalog.

| Claim | Source symbol | Gate | Evidence |
|---|---|---|---|
| `grape` profile exists (chill 700, dormant 345-60, thin 110-170, bearing 3y, est 2,200,000c/ac, 80c/lb) | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (85-171) | Exposed | source-verified |
| crop id and training system guards | `#isPerennialCropId`/`#isTrainingSystem` (236-243) | Exposed | source-verified |
| read-only discovery tool | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` (458-514, order 150.85, phase '*') | Exposed | source-verified |
| not an annual catalog crop | `src/farmbench/catalog/schemas.ts#CROP_IDS` (43-64) | Exposed | source-verified |
| planting path validates against catalog object, not a block id | `src/farmbench/tools/registry-work-order-planting.ts` (633-641) | Reachable | source-verified |
| display facts are constant/state-derived | `get_perennial_profiles` (468-513); `get_perennial_status` (525-587) | Effective | source-verified |

Trace: exactly one registry entry per tool (grep `name: '<tool>'` returns 1 for all nine perennial tools). `providerVisibleTools` includes every non-placeholder tool; none of the perennial tools is a placeholder. `availableToolsForState` has no `available`/`prerequisite` predicate for them, so the only gate is the phase string ('M/A/E' for mutations, '*' for reads). Handler data is derived from `PERENNIAL_PROFILES` and persisted block state; no caller-supplied label is echoed as a display fact. The exported helper `isCatalogCropId` (schemas.ts:91) has no caller anywhere in the repo (see finding L-03); actual exclusion is enforced by the catalog lookup in the planting handler, so the outcome still holds.
