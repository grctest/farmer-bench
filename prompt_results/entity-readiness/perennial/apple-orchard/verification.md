# Verification

Re-derived 2026-12-29 from the current `src/` and non-test `lat.md/` tree.
Evidence classes used: `source-verified` for every check below. No
`runtime-probed` claim is made. No `bun test`, full check chain or live model
provider was run.

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | Read directly from current source at the cited path/symbol/line |
| `committed-artifact` | Not used: no committed run artifact was relied on |
| `runtime-probed` | Not used: no fixed-seed dispatcher probe was executed |
| `historical` | Not used: no prior audit conclusion was reused as current truth |

## Probe configuration recorded (not executed)

- seed: `scenario-farm-year`
- ruleset: `realism_v1`
- opening scenario: `farm-year-1y`
- horizon: 365 crop-year days (one crop year)

A minimal fixed-seed public-dispatcher probe needs explicit operator
authorization; none was requested, so runtime behaviour is reported as
not re-probed.

## Source anchor checks

| Anchor | File present | Symbol present | Exported | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | yes | `source-verified` (L112) |
| `src/farmbench/engine/perennial-blocks.ts#PerennialCropId` | yes | yes | yes | `source-verified` (L255) |
| `src/farmbench/engine/perennial-blocks.ts#isPerennialCropId` | yes | yes | yes | `source-verified` (L263) |
| `src/farmbench/engine/perennial-blocks.ts#isTrainingSystem` | yes | yes | yes | `source-verified` (L268) |
| `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEMS` | yes | yes | yes | `source-verified` (L233) |
| `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS` | yes | yes | yes | `source-verified` (L241) |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | `source-verified` (L397) |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock` | yes | yes | yes | `source-verified` (L511) |
| `src/farmbench/engine/perennial-blocks.ts#thinFruit` | yes | yes | yes | `source-verified` (L565) |
| `src/farmbench/engine/perennial-blocks.ts#applyBlockWork` | yes | yes | no (module-private) | `source-verified` (L611) |
| `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | `source-verified` (L961) |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | `source-verified` (L1465) |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | `source-verified` (L647) |
| `src/farmbench/engine/perennial-blocks.ts#MAX_BLOCK_YIELD_HISTORY` | yes | yes | yes | `source-verified` (L260) |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` | yes | yes | yes | `source-verified` (L1124) |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` | yes | yes | yes | `source-verified` (L278) |
| `src/farmbench/engine/perennial-blocks.ts#removeBlock` | yes | yes | yes | `source-verified` (L1324) |
| `src/farmbench/engine/perennial-blocks.ts#blockStructureId` | yes | yes | yes | `source-verified` (L273) |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | yes | yes | yes | `source-verified` (L1872) |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockView` | yes | yes | yes | `source-verified` (L1523) |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | `source-verified` (L912) |
| `src/farmbench/engine/agronomy.ts` | yes | n/a | n/a | `source-verified` (L1880 call) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | `source-verified` (L5848 highlights, L6270 payback) |
| `src/farmbench/engine/observe-alerts.ts` | yes | n/a | n/a | `source-verified` (L4372 block view) |
| `src/farmbench/engine/observe-views.ts` | yes | n/a | n/a | `source-verified` (L7612 alerts) |
| `src/farmbench/engine/state/invariants-extra.ts` | yes | n/a | n/a | `source-verified` (L582 block validation) |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | yes | `source-verified` (L44; no `apple`) |
| `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | yes | yes | yes | `source-verified` (L144–734) |
| `src/farmbench/tools/registry.ts` | yes | n/a | n/a | `source-verified` (L90 import, L160 spread) |

## Design-doc references

| Reference | Resolved | Evidence |
|---|---|---|
| `lat.md/crops.md` § "Orchard and perennial husbandry" | yes (L142–164) | `source-verified` |
| `lat.md/tool-catalog.md` | yes | `source-verified` |
| `lat.md/tool-domains.md` | yes | `source-verified` |
| `lat.md/tool-plumbing.md` | yes | `source-verified` |
| `lat.md/land-water.md` | yes | `source-verified` |
| `lat.md/crop-operations.md` | yes | `source-verified` |
| `lat.md/marketing-channels.md` | yes | `source-verified` |
| `lat.md/events-markets.md` | yes | `source-verified` |
| `lat.md/finance.md` | yes | `source-verified` |
| `lat.md/scoring.md` | yes | `source-verified` |
| `lat.md/invariants.md` | yes | `source-verified` |
| `README.md`, `CHANGELOG.md` | yes | `source-verified` |

## Method checks performed

| Check | Result | Evidence |
|---|---|---|
| Registry name uniqueness | `TOOL_BY_NAME` construction throws on duplicate `tool.name`; all nine apple-block tools appear once | `source-verified` (registry.ts L946–955) |
| Provider visibility | No `placeholder: true` / `agentSafe: false` on any perennial tool; all pass `isAgentAdmitted` | `source-verified` |
| Phase gating | Care/harvest/sell/record/remove are `M/A/E`; profiles/status are `*` | `source-verified` |
| Catalogue exclusion | `CROP_IDS` has 17 annual ids (no `apple`); `isCatalogCropId('apple')` is false; `plant_field` refuses a field with a block (`BLOCK_FIELD_OCCUPIED`) | `source-verified` |
| Dispatcher validation | `validateToolArgs` runs before handler; required alternatives exist for establish/prune/thin/harvest/remove/record | `source-verified` |
| Ledger single posting | Establish posts `equipment`/`cash` once; prune/thin post `labor`/`cash` once; sale posts `cash`/`crop_sales` once; removal posts `cash`/`equipment` once | `source-verified` |
| NAV inclusion | `computeNav` sums `structures` and `environmentalQuality` (`structureConditionCents`); see FY-APP-01 for the resulting effective basis | `source-verified` |
| Invariant containment | `assertCropAnimalCareState` bounds crop id, training system, establishment day, crop load, yield-history length and score range | `source-verified` |
| Runtime path | Not executed | `runtime-probed` none |

## Findings triggered by verification

- FY-APP-01: block structure NAV is condition-worn, not undepreciated.
- FY-APP-02: `establishBlock` / `plantIntercrop` co-occupancy gap.
- FY-APP-03: schema parity gaps for `sell_perennial_fruit` and `record_block_yield`.

