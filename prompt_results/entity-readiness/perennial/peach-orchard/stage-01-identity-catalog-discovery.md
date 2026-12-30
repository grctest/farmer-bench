# Stage 1 — Identity, catalog exclusion and discovery

## Scope

The block id is `peach` (Peach orchard, 800 chill hours, dormancy window 350–60,
thinning 90–150, bearing at 3 years, 1,500,000¢/acre establishment, 50¢/lb
fruit). Verify `PERENNIAL_PROFILES` loads `peach`, `isPerennialCropId` /
`isTrainingSystem` admit it, `get_perennial_profiles` exposes it, and that
orchard ids are genuinely absent from the annual crop catalog so no
`plant_crop` path can silently accept one. Check the display facts are
state/catalog-derived rather than caller-supplied.

**Verdict: pass.** All facts are code-constant profile data, exposed read-only;
`peach` is absent from the annual crop catalog and no annual planting path can
accept it.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `PERENNIAL_PROFILES.peach` exists with the published facts | pass | source-verified | `src/farmbench/engine/perennial-blocks.ts:145-159` — label `Peach orchard`, `chillHours: 800`, `dormantStartDay: 350`, `dormantEndDay: 60`, `thinStartDay: 90`, `thinEndDay: 150`, `bearingAgeYears: 3`, `biennialStrength: 0.12`, `targetCropLoadPct: 60`, `establishmentCostCentsPerAcre: 1_500_000`, `pruneCostCentsPerAcre: 22_000`, `thinCostCentsPerAcre: 30_000`, `yieldLbPerAcreAtBearing: 15_000`, `priceCentsPerLb: 50` |
| `isPerennialCropId('peach')` admits the id | pass | source-verified | `perennial-blocks.ts:263-265` — `Object.hasOwn(PERENNIAL_PROFILES, value)` |
| `isTrainingSystem` admits the four systems | pass | source-verified | `perennial-blocks.ts:233-238` (`open_center`, `vertical_shoot`, `pergola`, `spur_pruned`) and `:268-270` |
| `get_perennial_profiles` exposes `peach` | pass | source-verified | `src/farmbench/tools/registry/perennial-blocks.ts:582-637` — maps `Object.entries(PERENNIAL_PROFILES)`; order 150.85, domain `field_work`, phase `*`, `readOnly: true` |
| Profile facts are not caller-supplied | pass | source-verified | Handler `invoke: (state) => …` ignores `args` completely; all values come from the const profile; `noMonetizationPath`/`inHorizonSaleOutlet` derive from `bearingAgeYears` |
| `get_perennial_status` is also profile-derived | pass | source-verified | `registry/perennial-blocks.ts:639-733` — `Object.hasOwn(PERENNIAL_PROFILES, block.cropId)`; all figures from `state.fields`/`state.structures`/`state.clock` |
| `peach` is absent from the annual crop catalog | pass | source-verified | `src/farmbench/catalog/schemas.ts:44-62` (`CROP_IDS`, 17 ids, no orchard); catalog JSON directory `src/farmbench/catalog/data/crops/` has no `peach.json`; grep for `"peach"` in `catalog/data` returns nothing |
| Closed catalog guard exists | pass | source-verified | `src/farmbench/catalog/schemas.ts:92-94` `isCatalogCropId` (pure membership test over `CROP_IDS`), used by `src/farmbench/catalog/crops.ts:240` |
| No annual planting path accepts a peach crop id | pass | source-verified | `plant_field` (the annual planting verb; there is no `plant_crop` tool) looks up the crop catalog at `src/farmbench/tools/registry-work-order-planting.ts:724-733` and returns `UNKNOWN_CROP` when absent; and `field-work.ts:269-282` refuses a field that already carries a block with `PRECONDITION_FAILED` / `BLOCK_FIELD_OCCUPIED`, `enablingTool: remove_perennial_block` |
| Observation catalog advertises perennial crops independently | pass | source-verified | `src/farmbench/engine/observe.ts:543-547` publishes `perennialCrops: [{id, label, bearingAgeYears}]`; `get_perennial_profiles` also publishes `trainingSystems` from `TRAINING_SYSTEM_FACTORS` |

## End-to-end trace

| Trace element | Value |
|---|---|
| Public tool / action | `get_perennial_profiles` (order 150.85, phase `*`), `get_perennial_status` (order 150.8, phase `*`); tools registry `perennialBlockToolEntries` spread at `src/farmbench/tools/registry.ts:160` |
| Schema | Nodeclared `inputSchema` on either read tool → generated read schema from `fallbackInputSchema` (`registry.ts:100-110`); no identity args are required |
| Availability predicate | phase `*`; no `available(state)` predicate; no `prerequisite`; no `placeholder` |
| Handler | `invoke` in `registry/perennial-blocks.ts:582-637` / `:639-733` |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | not applicable |
| Persisted state | read only (`state.fields`, `state.structures`, `state.clock`) |
| Observation / alert | `buildObservation` carries `perennialCrops` (`observe.ts:543`) and per-field block view (`observe-alerts.ts:4372-4450`) |
| Ledger / NAV | no ledger move; profile costs are constants |
| Key symbols | `PERENNIAL_PROFILES` (`perennial-blocks.ts:112`), `isPerennialCropId` (`:263`), `isTrainingSystem` (`:268`), `TRAINING_SYSTEMS` (`:233`), `TRAINING_SYSTEM_FACTORS` (`:241`), `CROP_IDS` (`catalog/schemas.ts:44`) |

## Notes

- The profile facts match the prompt exactly. `chillHours` is published on the
  profile and surfaced through `perennialBlockView.chillRequiredHours`
  (`perennial-blocks.ts:1660`) and `chillAccumulatedHours`.
- `get_perennial_profiles` discloses `noMonetizationPath: bearingAgeYears > 1`
  and `inHorizonSaleOutlet` — derived from the profile, not caller input — so an
  agent can see before committing that the peach block has no in-year sale path.

## Evidence classes

- source-verified: every row above.
- runtime-probed: none.
- committed-artifact: `tests/unit/tools/perennial-block-schemas.test.ts`
  (schema parity) — cited, not re-run.
