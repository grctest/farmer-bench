# Stage 1 — Identity, catalog exclusion and discovery

## Scope

Confirm the `apple` block identity (`Apple orchard`, 900 chill hours, dormancy
window 350–70 wrap, thinning 100–160, bearing age 4, 1,800,000¢/acre
establishment, 45¢/lb fruit) is a published block profile, that it is excluded
from the annual crop catalog, that all identity facts are state/catalog-derived,
and that the discovery tools expose it.

## Design intent (docs)

`lat.md/crops.md` § "Orchard and perennial husbandry" (L142–164): "orchard ids
stay out of the annual crop catalog and never enter catalog-validated planting
paths"; profile tools expose bearing ages, windows and costs.

## Trace

- **Tool surface:** `get_perennial_profiles` (read-only, phase `*`) and
  `get_perennial_status` (read-only, phase `*`) are single entries in
  `perennialBlockToolEntries`
  (`src/farmbench/tools/registry/perennial-blocks.ts` L582 and L639), spread
  once into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` L90, L160).
  `TOOL_BY_NAME` construction throws on duplicate names (L946–955).
- **Availability:** no `available`/`prerequisite` predicate on either tool; both
  are admitted (`isAgentAdmitted`, no `placeholder`/`agentSafe:false`).
- **Schema:** both are zero-argument read-only tools; no required args.
- **Profile identity:** `PERENNIAL_PROFILES.apple`
  (`src/farmbench/engine/perennial-blocks.ts` L112–127) carries the exact
  published values: `label`, `chillHours: 900`, `dormantStartDay: 350`,
  `dormantEndDay: 70`, `thinStartDay: 100`, `thinEndDay: 160`,
  `bearingAgeYears: 4`, `biennialStrength: 0.18`, `targetCropLoadPct: 65`,
  `establishmentCostCentsPerAcre: 1_800_000`, `pruneCostCentsPerAcre: 24_000`,
  `thinCostCentsPerAcre: 32_000`, `yieldLbPerAcreAtBearing: 20_000`,
  `priceCentsPerLb: 45`.
- **Type guards:** `isPerennialCropId` (L263–265) and `isTrainingSystem`
  (L268–270) are pure membership checks over `PERENNIAL_PROFILES` and
  `TRAINING_SYSTEMS`.
- **Catalog exclusion:** `CROP_IDS`
  (`src/farmbench/catalog/schemas.ts` L44–62) contains 17 annual crops and no
  `apple`/`grape`/`peach`/`cherry`/`strawberry`; `isCatalogCropId` (L92–94) is
  the closed guard used by `catalog/crops.ts#cropDefinition` (L240). A block
  `apple` id therefore resolves to no catalog crop/price.
- **Planting path:** `plant_field` refuses any field carrying a block
  (`src/farmbench/tools/registry/field-work.ts` L273–283,
  `BLOCK_FIELD_OCCUPIED`).
- **State-derived display:** `get_perennial_profiles` maps
  `Object.entries(PERENNIAL_PROFILES)` (registry L606–631);
  `get_perennial_status` maps live `state.fields[].perennialBlock` and reads
  `state.structures` for salvage (L642–729). No caller-supplied identity or
  economics is read.
- **Discovery facts:** profiles report `noMonetizationPath: bearingAgeYears > 1`
  (true for apple) and `inHorizonSaleOutlet: null`; status reports
  `yearsToBearing` and `paybackBeyondHorizon`.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| `apple` profile present with stated values | `perennial-blocks.ts#PERENNIAL_PROFILES` L112–127 | source-verified |
| `isPerennialCropId('apple')` true | L263–265 | source-verified |
| `isTrainingSystem` admits published systems | L268–270, `TRAINING_SYSTEMS` L233–238 | source-verified |
| `apple` absent from annual catalog | `catalog/schemas.ts#CROP_IDS` L44–62 | source-verified |
| No `plant_crop` path accepts `apple` | `field-work.ts` L273 + catalog lookup | source-verified |
| `get_perennial_profiles` exposes apple | registry L606–631 | source-verified |
| Identity facts are catalog/state-derived | registry L606–631, L642–729 | source-verified |
| Exactly one registry entry per tool | `registry.ts` L946–955, L160 | source-verified |

## Gate checklist

- Exposed: PASS — one entry each, correct domain (`field_work`), phase `*`,
  provider-visible.
- Reachable: PASS — no prerequisites; callable at any phase.
- Effective: PASS — profile/state truth only; no caller labels.
- Observable: PASS — returns bearing, windows, costs, horizon flag.

## Outcome

**Functional** for identity and discovery. No finding. `chillHours` is surfaced
as `chillRequiredHours`/`chillAccumulatedHours` but is informational only (no
harvest gate consumes it); this is consistent with the current docs, which do
not claim a chill gate.

Evidence class: `source-verified`. Runtime: not re-probed.

