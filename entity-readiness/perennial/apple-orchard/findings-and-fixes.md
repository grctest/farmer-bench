# Findings and fixes — Apple orchard block (`apple`)

Ranked by severity. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. All findings are **source-verified** unless labelled otherwise; no runtime success is claimed.

## Critical

### P-01 — Fruit sale cannot settle: orchard ids are routed through an unpriced spot path
`src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:544` calls `sellSpotLot`, which at `src/farmbench/engine/markets.ts#sellSpotLot:696–701` requires `spotQuoteForLot().priceCentsPerUnit > 0`. `#spotQuoteForLot:599–613` returns zero when `marketPrice()` is zero, and `#marketPrice:445` / `#DEFAULT_PRICE_PROFILES:184` / `src/farmbench/catalog/data/markets/markets.json` contain no `apple` (nor any orchard id). The handler throws `ToolInputError UNPRICED_CROP`, classified as `VALIDATION_ERROR` by `src/farmbench/tools/tool-codes.ts#classifyToolError:784`, so no cash or ledger entry posts. The tool description (`src/farmbench/tools/registry/perennial-blocks.ts:189`) asserts the opposite ("lot value is authoritative").
**Fix:** in `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, replace the `sellSpotLot` call with a direct single posting: `consumeInventoryQuantity` for the lot, `postLedgerEntry` debiting `cash` and crediting `crop_sales` for `lot.valueCents`, retaining `lienSaleGuard` and `isPerennialCropId`; alternatively add an `isPerennialCropId` branch to `src/farmbench/engine/markets.ts#spotQuoteForLot` returning `source: 'lot-value'` with `lot.valueCents / lot.quantity`.
**Positive regression:** establish → (strawberry only) harvest → sell → cash increases by the recorded lot value exactly once, inventory lot removed, ledger balanced, `crop_sales` credited.
**Negative regression:** caller supplies `priceCentsPerUnit` or an annual-crop lot id → rejection with no cash movement; lien-blocked fruit lot → `SALE_REQUIRES_LIEN_RELEASE`; a second sale of the same lot → `NO_SUCH_LOT`.

## High

### P-02 — Advisory yield record permanently blocks the same year's real harvest
`src/farmbench/engine/perennial-blocks.ts#recordBlockYield:414` treats any entry with the current year as a duplicate, including `advisory: true` records written by the `record_block_yield` tool (`src/farmbench/tools/registry/perennial-blocks.ts:218`). `#harvestBlock:451` then reads `yieldHistory.at(-1)?.year` and returns `ALREADY_HARVESTED`, so an advisory observation made before harvest disables bearing for the rest of the year.
**Fix:** change the `harvestBlock` guard to `yieldHistory.some(entry => entry.year === clock.yearIndex && entry.advisory !== true)` and add an explicit `duplicateAdvisory` code to `recordBlockYield` for non-advisory collisions.
**Positive regression:** record an advisory score on day 100, harvest a bearing block on day 200 → lot minted and one non-advisory history entry appended.
**Negative regression:** two advisory records in one year → second returns `PRECONDITION_FAILED`, history length unchanged; after a real harvest, a second harvest → `ALREADY_HARVESTED`.

### P-03 — Remove → re-establish → harvest in one year duplicates the lot id
`#removeBlock:593–598` clears the block, `#establishBlock:236` recreates it with empty `yieldHistory`, and `#harvestBlock:480` always builds `FRUIT-<fieldId>-<year>` without checking `state.inventory`. The next `assertStateInvariants` fails on duplicate inventory ids (`src/farmbench/engine/state/invariants.ts:1014–1017`).
**Fix:** in `src/farmbench/engine/perennial-blocks.ts#harvestBlock`, reject when `state.inventory.some(lot => lot.id === lotId)` with `DUPLICATE_LOT`, or include a persisted establishment generation in the lot id.
**Positive regression:** remove and re-establish in a later year → a new, unique `FRUIT-<field>-<year>` lot.
**Negative regression:** same-year re-establishment and harvest → explicit rejection, no inventory mutation, no invariant failure on the next tick.

### P-04 — "Age-based salvage" is false and salvage exceeds the carried NAV basis
The `remove_perennial_block` description (`src/farmbench/tools/registry/perennial-blocks.ts:236`) promises "age-based salvage"; `#removeBlock:588–592` calls `#perennialBlockValueCents:174–187`, which has no age or condition term. Meanwhile `src/farmbench/engine/finance/household-night.ts#structuresWearNight:14–31` decays every structure (including `PERENNIAL-*`) by 0.5 condition per 30 days and `src/farmbench/engine/machinery.ts#applyStructureConditionWrite:433–445` lowers `resaleValueCents`; `src/farmbench/engine/scoring.ts#structureWriteDownCents:282` carries that decayed value in NAV. Removal credits full profile cost, injecting cash above the NAV basis.
**Fix:** change the tool description to "undepreciated establishment basis (no age adjustment)"; make `#removeBlock` credit the current structure's `resaleValueCents` (or exempt `PERENNIAL-*` structures from `structuresWearNight`) and return `salvageBasis: 'structure-resale'`.
**Positive regression:** removal at condition 100 credits exactly the structure's resale and removes exactly its id.
**Negative regression:** after two years of wear, salvage equals the decayed resale value, not the original establishment cost; no cash surplus versus removed NAV.

## Medium

### P-05 — Establishment does not require an empty field
`#establishBlock:220` checks only `field.perennialBlock`; a standing `cropStand`, `enterpriseUse` or `energyUse` (`src/farmbench/engine/state/field-state.ts:218`) is accepted, after which `#perennialBlockFactor` also feeds that annual stand in `src/farmbench/engine/agronomy.ts:1165`.
**Fix:** reject in `#establishBlock` when `field.cropStand !== undefined || field.enterpriseUse !== undefined || field.energyUse !== undefined`, with a specific `FIELD_OCCUPIED` code.
**Positive regression:** bare field establishes; annual `plant_field` on the block is refused with `BLOCK_FIELD_OCCUPIED` (`src/farmbench/tools/registry/field-work.ts:116`).
**Negative regression:** cropped/easement/energy field returns `FIELD_OCCUPIED` with no ledger posting and no structure.

### P-06 — `perennialBlockFactor` has no live block-field consumer in agronomy
`src/farmbench/engine/agronomy.ts:1165` multiplies field quality by `#perennialBlockFactor`, but `src/farmbench/tools/registry/field-work.ts:116` prevents an annual stand on a block field, so the only live consumer is `#harvestBlock:454`.
**Fix:** document harvest as the single consumer or wire the factor into a dedicated perennial yield path in `createAgronomySystem`.
**Positive regression:** prune/load/biennial changes move harvested fruit quality and grade.
**Negative regression:** a field without a block returns factor 1 in both agronomy and harvest.

### P-07 — Perennial paid actions bypass scheduler capacity
`establishBlock`, `pruneBlock`, `thinFruit`, `harvestBlock` and `removeBlock` mutate state synchronously and charge cash, but no work order, machine or operator is required; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:627` has no perennial pass.
**Fix:** route care actions through work-order completion or charge `planOperation` hours in `#applyBlockWork` / `#harvestBlock`.
**Positive regression:** pruning with an available qualified operator consumes scheduled hours and posts the labour cost once.
**Negative regression:** with no crew, the action queues with `enablingTool: 'activate_work_order'` and no cash debit.

### P-08 — Compact observation omits block age and crop load
`src/farmbench/engine/observe.ts#FieldObservation:674–740` has no perennial field; age/load are only in `get_perennial_status` (`src/farmbench/tools/registry/perennial-blocks.ts:349–363`). Care alerts show windows and enabling tools but not age/load.
**Fix:** add an optional `perennialBlock: { cropId, ageYears, yearsToBearing, cropLoadPct, lastPruneYearIndex, lastThinYearIndex, nextTool }` to `FieldObservation`, populated in `src/farmbench/engine/observe-views.ts:2794`.
**Positive regression:** `buildObservation` shows a four-year apple block as `yearsToBearing: 3` with load 65.
**Negative regression:** a field without a block has no `perennialBlock` key.

## Low

### P-09 — Advisory-only nature of `record_block_yield` is undisclosed
The tool always passes `advisory = true` (`src/farmbench/tools/registry/perennial-blocks.ts:218`), so caller scores never affect the biennial mean (`#perennialBlockFactor:653`), but the description and result omit this.
**Fix:** set `data.advisory: true` and state "advisory only; does not change biennial bearing" in the description.
**Positive regression:** an advisory record leaves the factor unchanged; a harvest record changes history.
**Negative regression:** a caller attempt to force a biennial penalty by score alone has no effect.

### P-10 — Exported schema lacks the `training_system` alias and `cropLoadPct` is optional
`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:506–609` includes `trainingSystem` but not `training_system`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:231–304` has no such alias. The handler reads both (`registry/perennial-blocks.ts:70–74`). `cropLoadPct` defaults to 0 at `:140` and `REQUIRED_TOOL_ARGS` (`registry.ts:271–331`) has no entry for the tool.
**Fix:** add `training_system` to `COMMON_TOOL_ARG_KEYS` and `TOOL_ARG_ALIASES`; add `thin_perennial_fruit: [['cropLoadPct']]` to `REQUIRED_TOOL_ARGS`; type `yieldScore` in `TYPED_TOOL_ARGS`.
**Positive regression:** a provider sends `training_system: 'pergola'` and the schema admits it; a load is required for thinning.
**Negative regression:** omitted `cropLoadPct` returns `VALIDATION_ERROR` before any cash debit; unknown training systems return `UNKNOWN_PRODUCT`.

### P-11 — Design docs omit the provisional strawberry profile and the field invariant
`lat.md/crops.md:61` names only apple, grape, peach and cherry although `PERENNIAL_PROFILES` has five entries; `lat.md/invariants.md:17` omits the inline perennial field check at `src/farmbench/engine/state/invariants-extra.ts:382–399`.
**Fix:** update those two lat.md sections (documentation only; not changed by this read-only audit).
**Positive regression:** docs enumerate five profiles and the block invariant.
**Negative regression:** no code behaviour change; drift is removed.

### P-12 — `FAST_BEARING_PERENNIAL_PROVISIONAL` has no catalog registration
`#FAST_BEARING_PERENNIAL_PROVISIONAL:119` carries `constantId: 'perennial-fast-bearing-yield-price'` but `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` and `src/farmbench/catalog/source-register.ts` contain no matching entry; the tag is only projected by `get_perennial_profiles` (`registry/perennial-blocks.ts:285–287`).
**Fix:** register the constant with its plan estimate source and calibration band, or mark it `advisoryOnly` explicitly in the disclosure.
**Positive regression:** provisional coverage check includes the perennial yield/price claim.
**Negative regression:** no settlement path treats the provisional numbers as calibrated truth.
