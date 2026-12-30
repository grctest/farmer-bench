# Stage 1 — Identity, catalog exclusion and discovery

## Scope

Confirm the `strawberry` identity (`Strawberry planting`, 400 chill hours,
dormancy window 340–60 wrap, thinning 90–150, bearing age 1 year, 600,000¢/acre
establishment, 14,000 lb/acre at 110¢/lb) is a published block profile, that it
is excluded from the annual crop catalog, that identity facts are
state/catalog-derived rather than caller-supplied, and that discovery tools
expose it.

## Design intent (docs)

`lat.md/crops.md` § "Orchard and perennial husbandry" (L142–164): "Managed
orchard and vineyard blocks are optional field records with code-level
profiles; orchard ids stay out of the annual crop catalog and never enter
catalog-validated planting paths." `PERENNIAL_PROFILES` publishes a
one-year-bearing strawberry profile; `get_perennial_profiles` exposes it with
`inHorizonSaleOutlet: 'sell_perennial_fruit'` and the provisional tag.
`lat.md/tool-catalog.md` L167–169 names `perennialBlockToolEntries` as the
surface.

## Trace

- **Tool surface:** `get_perennial_profiles` (order 150.85, read-only, phase
  `*`) and `get_perennial_status` (order 150.8, read-only, phase `*`) are
  single entries in `perennialBlockToolEntries`
  (`src/farmbench/tools/registry/perennial-blocks.ts` L582, L639), spread once
  into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` L90, L160).
  `TOOL_BY_NAME` construction throws on duplicate names (L946–954).
- **Availability:** neither tool has `available`/`prerequisite`; both pass
  `isAgentAdmitted` (`registry.ts` L1000) and are provider-visible via
  `providerVisibleTools` (L1006) and `exportToolSchemas` (L1208).
- **Schema:** both are zero-argument read-only tools; no required args.
- **Profile identity — state-derived:** `PERENNIAL_PROFILES.strawberry` carries
  the exact published values: `label: 'Strawberry planting'`, `chillHours: 400`,
  `dormantStartDay: 340`, `dormantEndDay: 60`, `thinStartDay: 90`,
  `thinEndDay: 150`, `bearingAgeYears: 1`, `biennialStrength: 0.05`,
  `targetCropLoadPct: 75`, `establishmentCostCentsPerAcre: 600_000`,
  `pruneCostCentsPerAcre: 12_000`, `thinCostCentsPerAcre: 18_000`,
  `yieldLbPerAcreAtBearing: 14_000`, `priceCentsPerLb: 110`.
- **Type guards:** `isPerennialCropId` (L263–265) is an `Object.hasOwn` check
  over `PERENNIAL_PROFILES`; `isTrainingSystem` (L268–270) checks
  `TRAINING_SYSTEMS` (L233–238).
- **Catalog exclusion:** `CROP_IDS` (`src/farmbench/catalog/schemas.ts`
  L44–62) lists 17 annual crops and no `strawberry`/orchard id;
  `isCatalogCropId` (L92–94) is the closed guard used by
  `catalog/crops.ts#cropDefinition`. A block `strawberry` id resolves to no
  catalog crop price.
- **Planting path:** `plant_field` refuses a field carrying a block
  (`src/farmbench/tools/registry/field-work.ts` L273–283,
  `BLOCK_FIELD_OCCUPIED`); block establishment also refuses an occupied field
  (`establishBlock` L416–430, `FIELD_OCCUPIED`).
- **Discovery facts:** profiles report `noMonetizationPath: false`,
  `inHorizonSaleOutlet: 'sell_perennial_fruit'`, `yearsToBearing: 1`,
  `realizableValueCentsPerAcre: 1_540_000`, training systems with yield/cost
  factors, and the `provisional` block for strawberry
  (`tools/registry/perennial-blocks.ts` L606–633).
- **Status view:** `get_perennial_status` maps live
  `state.fields[].perennialBlock`, reads `state.structures` for salvage, and
  emits `yearsToBearing`, `paybackBeyondHorizon`, and alerts count
  (L642–729). No caller-supplied identity/economics is read.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| `strawberry` profile present with stated values | `perennial-blocks.ts#PERENNIAL_PROFILES` L182–197 | source-verified |
| `isPerennialCropId('strawberry')` true | L263–265 | source-verified |
| `isTrainingSystem` admits all four published systems | L233–238, L268–270 | source-verified |
| `strawberry` absent from annual catalog | `catalog/schemas.ts#CROP_IDS` L44–62 | source-verified |
| No annual planting path accepts `strawberry` | `field-work.ts` L273–283; `isCatalogCropId` L92–94 | source-verified |
| `get_perennial_profiles` exposes strawberry + provisional tag | registry L606–633 | source-verified |
| Identity facts catalog/state-derived | registry L606–729 | source-verified |
| Exactly one registry entry per tool | `registry.ts` L946–954, L160 | source-verified |

## Gate checklist

- Exposed: PASS — one entry each, domain `field_work`, phase `*`, provider-visible.
- Reachable: PASS — no prerequisites; callable at any phase.
- Effective: PASS — profile/state truth only; caller cannot inject values.
- Observable: PASS — returns bearing, windows, costs, horizon flag, provisional tag.

## Outcome

**Functional** for identity and discovery. No finding for this stage.
`chillHours` is surfaced as `chillRequiredHours`/`chillAccumulatedHours` but is
informational only (no harvest gate consumes it); current docs do not claim a
chill gate.

Evidence class: `source-verified`. Runtime: not re-probed.

