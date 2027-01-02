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


## Post-implementation verification (2026-12-29 working tree)

All three findings (`FY-APP-01..03`) were implemented and checked with
targeted commands only.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/perennial-apple-orchard.test.ts` | **9 pass, 0 fail** (40 expect calls) — new regression file |
| `bun test tests/unit/engine/perennial-blocks.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/engine/intercropping.test.ts` | **17 pass, 0 fail** |
| `bun test tests/unit/final-assets-perennial.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts` | **12 pass, 0 fail** |
| `bun test tests/unit/tools/registry-inventory.test.ts` | **9 pass, 0 fail** |
| `bunx biome check src/farmbench/engine/finance/structure-wear-night.ts src/farmbench/engine/intercropping.ts src/farmbench/engine/perennial-blocks.ts src/farmbench/tools/registry.ts` | **0 errors** (one pre-existing lint warning at `intercropping.ts:470` for an unrelated unused `profile`; one pre-existing info in `registry.ts`) |
| `bunx biome check --write tests/unit/entity-readiness/perennial-apple-orchard.test.ts` | formatted, 0 errors |
| `lat check` | exit 1 with **330 pre-existing errors** in the shared working tree; the `lat.md/finance-night.md` and `lat.md/crops.md` edits add no errors. The temporary new test-spec section was removed, so no error was added. |

### Notes / shared-tree context

- `tests/unit/final-cross-codes-schema.test.ts` and
  `tests/unit/tools/reference-drift.test.ts` currently fail on unrelated tools
  (`refinance_loan`, `enroll_insurance`, `order_imagery`) because other
  workers’ uncommitted edits are present in the shared tree. Apple-block
  schemas pass in both files.
- `lat check` reports pre-existing `requires a code mention` errors for five
  other untracked test files (`ditch-entity-readiness`,
  `field-entrance-entity-readiness`, `fence-entity-readiness`,
  `gate-entity-readiness`, `logistics feed mill receiver`).
- No golden/reference artifact references `PERENNIAL-` or a perennial block, so
  no golden hash requires regeneration for these fixes.

### Behavior now verified

- FY-APP-01: twelve monthly `structuresWearNight` ticks leave the
  `PERENNIAL-<fieldId>` structure at condition 100 / resale 1,800,000¢, the
  `computeNav().structures` bucket unchanged, and `removeBlock` credits exactly
  1,800,000¢ once (a second call returns `NO_PERENNIAL_BLOCK`).
- FY-APP-02: establishing on an active intercrop returns `FIELD_OCCUPIED`;
  `plant_intercrop` on a block field returns `FIELD_OCCUPIED` with
  `enablingTool: 'remove_perennial_block'`.
- FY-APP-03: `sell_perennial_fruit` without `lotId` and `record_block_yield`
  without `yieldScore` return `VALIDATION_ERROR` at the dispatcher boundary;
  valid calls settle/record, and the provider schemas carry the `allOf`
  required-alternative clauses.
