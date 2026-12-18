# Stage 1 — Identity, catalog exclusion and discovery

Result: **fully functional** (source-verified). Gates E/R/X/F/O/S/P all pass.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_perennial_profiles` is one registry entry at order 150.85, `field_work`, phase `*`, `readOnly: true`; `get_perennial_status` at 150.8. Single-registration grep confirmed. | source-verified |
| Reachable | No `available`/`prerequisite` gate on either tool; `availableToolsForState` applies none. `phase '*'` passes every window. | source-verified |
| Executed | Both handlers are inline in `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`; no dispatcher probe. | source-verified (dispatcher not probed) |
| Effective | `profiles` maps `Object.entries(PERENNIAL_PROFILES)`; grape row carries the declared facts. | source-verified |
| Observable | The read tools disclose bearing age, windows, cost, yield/price, `noMonetizationPath`, training factors, owner-hour gate. | source-verified |
| Settled/durable | Read-only; no ledger/NAV write. | source-verified |
| Repeatable | Pure projection of the static profile table. | source-verified |

## Complete trace

- **Public tool / schema.** `get_perennial_profiles` has no hand-written schema;
  `registry.ts#fallbackInputSchema` + `COMMON_TOOL_ARG_KEYS` generate a closed
  generated schema. `get_perennial_status` likewise. Both are exported by
  `exportToolSchemas` via `providerVisibleTools` and are not in
  `PLACEHOLDER_TOOL_NAMES` (source-verified).
- **Handler.** `tools/registry/perennial-blocks.ts:562-606` and `:619-704`.
- **Engine mutation.** None. `engine/perennial-blocks.ts#PERENNIAL_PROFILES` is a
  `const` table; grape is line 130-145 with `label: 'Vineyard'`, `chillHours: 700`,
  dormant `345/60`, thin `110/170`, `bearingAgeYears: 3`, `biennialStrength: 0.07`,
  `targetCropLoadPct: 70`, `establishmentCostCentsPerAcre: 2_200_000`,
  `pruneCostCentsPerAcre: 28_000`, `thinCostCentsPerAcre: 26_000`,
  `yieldLbPerAcreAtBearing: 8_000`, `priceCentsPerLb: 80`.
- **Identity guards.** `#isPerennialCropId` (`:264`) is `Object.hasOwn` over the
  profile table; `#isTrainingSystem` (`:269`) admits exactly `open_center`,
  `vertical_shoot`, `pergola`, `spur_pruned` (`:234-239`).
- **Catalog exclusion.** `catalog/schemas.ts#CROP_IDS` (`:44-62`) has no
  `grape`, `apple`, `peach`, `cherry`, `strawberry` or any orchard id;
  `#isCatalogCropId` (`:92`) is pure membership, and planting resolves against
  the catalog (`tools/registry-work-order-planting.ts:724` → `UNKNOWN_CROP`).
  No `plant_crop` path can accept a block id (source-verified).
- **Display facts.** All values returned by `get_perennial_profiles` come from
  `PERENNIAL_PROFILES` and `TRAINING_SYSTEM_FACTORS`, never from caller args
  (source-verified). Caveat: `chillHours` is *not* published by either read
  tool; the 700 figure exists only inside the profile table (finding PG-09).
- **Observation.** `get_field_status` attaches `#perennialBlockView` and
  `perennialQualityFactorForField` (`tools/registry/observability.ts:578-587`).
- **Invariants.** `state/invariants-extra.ts#assertCropAnimalCareState`
  (`:530-547`) validates `isPerennialCropId`, `isTrainingSystem`,
  established day 1..365, load 0..100 and history ≤ 4.
- **Ledger/NAV.** None at discovery.

## Regressions

- Positive (not run): a provider call to `get_perennial_profiles` returns a
  grape row with the published facts and `noMonetizationPath: true`.
- Negative (not run): `establish_perennial_block cropId=grape` succeeds on a
  free field, while `plant_field crop=grape` is refused `UNKNOWN_CROP`.
