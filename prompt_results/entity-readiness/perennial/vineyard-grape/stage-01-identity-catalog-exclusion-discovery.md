# Stage 1 — Identity, catalog exclusion and discovery

## Scope

Verify the `grape` block exists as a published perennial profile with the
documented facts (Vineyard, 700 chill hours, dormancy 345–60, thinning 110–170,
3-year bearing, 2,200,000 ¢/acre, 80 ¢/lb), that `isPerennialCropId` /
`isTrainingSystem` admit it, that `get_perennial_profiles` exposes it, and that
orchard ids are absent from the annual crop catalog so `plant_crop` / `plant_field`
cannot silently accept one. Confirm display facts are catalog/state-derived, not
caller-supplied.

## Evidence matrix

| Check | Result | Evidence class | Source symbol |
|---|---|---|---|
| `PERENNIAL_PROFILES.grape` present with all facts | pass | source-verified | `perennial-blocks.ts#PERENNIAL_PROFILES` (`perennial-blocks.ts:112`, grape at 130-146) |
| `isPerennialCropId('grape')` true | pass | source-verified | `perennial-blocks.ts#isPerennialCropId` (263) |
| `isTrainingSystem` admits the 4 published systems | pass | source-verified | `perennial-blocks.ts#isTrainingSystem` (268), `#TRAINING_SYSTEMS` (233) |
| `grape` absent from annual `CROP_IDS` | pass | source-verified | `catalog/schemas.ts#CROP_IDS` (44-63: 17 annual ids, none perennial) |
| `grape` in any annual catalog file | pass (none) | source-verified | `rg 'grape' src/farmbench/catalog` → 0 hits |
| `get_perennial_profiles` exposes `grape` | pass | source-verified | `tools/registry/perennial-blocks.ts:582`, `get_perennial_profiles` returns `Object.entries(PERENNIAL_PROFILES)` |
| Profile facts are catalog/state-derived, not caller-supplied | pass | source-verified | `PERENNIAL_PROFILES` is a frozen `as const` registry; tool schema has no profile fields |
| Tool surface schema rejects unknown block inputs | pass | source-verified | `inputSchema.additionalProperties: false` on `establish_perennial_block` (registry line 154) |

## Complete trace

| Layer | Trace |
|---|---|
| Public tool / action + schema | `get_perennial_profiles` (read-only, phase `*`, no input args), `establish_perennial_block` (phase `M/A/E`, `additionalProperties: false`, required alternatives `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`). |
| Registration | `perennialBlockToolEntries` imported at `tools/registry.ts:90`, spread at `:160`; each name registered exactly once (verified no duplicate names). |
| Availability predicate | `toolsForPhase` + `isAgentAdmitted` (`tools/registry.ts:1092-1150`); no domain prerequisite, no `available()` gate; `field_work` is a default active domain (`active-domains.ts`). |
| Handler | `get_perennial_profiles` builds `profiles` from `Object.entries(PERENNIAL_PROFILES)` (`tools/registry/perennial-blocks.ts:582-636`); `establish_perennial_block` reads via `stringArgAny` → `isPerennialCropId`/`isTrainingSystem` → `establishBlock`. |
| Engine mutation | `establishBlock` reads the profile from the code registry, never from args (`perennial-blocks.ts:397-508`). |
| Scheduler / Night | None required for an identity read; no night mutation exists for the profile. |
| Persisted state + invariants | `PerennialBlockState.cropId` is typed `string` but `invariants-extra.ts:582-600` rejects any block whose `cropId` is not `isPerennialCropId`, and whose `trainingSystem` is not `isTrainingSystem`. |
| Observation / alert | `perennialBlockView` and `get_perennial_status` derive crop facts from `PERENNIAL_PROFILES[cropId]`; `buildObservation` field view reads the same view (`observe-alerts.ts:4372-4450`). |
| Ledger / NAV settlement | None for the read; establishment is stage 2. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`, `#isPerennialCropId`, `#isTrainingSystem`, `src/farmbench/catalog/schemas.ts#CROP_IDS`, `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`. |
| Evidence class | source-verified |

## Catalog exclusion detail (source-verified)

- `CROP_IDS` (`catalog/schemas.ts:44-63`) contains 17 annual/flower ids
  (`corn`, `corn_early`, `soybean`, `winter_wheat`, `oats`, `sorghum`,
  `sunflower`, `canola`, `pumpkin`, `dry_bean`, `barley`, `potato`,
  `sugar_beet`, `alfalfa`, `cover_mix`, `cut_flowers`, `sunflower_flowers`).
  No `grape`, `apple`, `peach`, `cherry` or `strawberry`.
- `plant_field` refuses a block field explicitly (`tools/registry/field-work.ts:273`,
  code `PRECONDITION_FAILED`, reason `BLOCK_FIELD_OCCUPIED`), and an annual
  planting path cannot resolve a perennial id because it is not a catalog crop.
- `get_perennial_profiles` is the discovery entry point; it publishes
  `realizableValueCentsPerAcre = 640000`, `noMonetizationPath: true`
  (`bearingAgeYears 3 > 1`), `inHorizonSaleOutlet: null`, and
  `yearsToBearing: 3`.

## Verdict

**Fully functional** (for the identity/exclusion/discovery gate; in-year
monetisation is covered by stage 5).

Finding: low-severity doc drift logged at `findings-and-fixes.md` F-3 (docs
tool list omits `sell_perennial_fruit` and `get_perennial_profiles`).
