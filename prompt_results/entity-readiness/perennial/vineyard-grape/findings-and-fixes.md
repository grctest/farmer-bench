# Findings and fixes — Grape vineyard block (`grape`)

All findings **source-verified**; no runtime success claimed. Fixes are exact file/symbol changes; no source was modified by this audit.

## Critical

### P-01 — Fruit sale cannot settle: orchard ids routed through an unpriced spot path
`src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:544` calls `sellSpotLot`; `src/farmbench/engine/markets.ts#sellSpotLot:696–701` requires `spotQuoteForLot().priceCentsPerUnit > 0`, but `#spotQuoteForLot:599–613` returns 0 when `marketPrice()` is 0, and `grape` is absent from `#marketPrice:445`, `#DEFAULT_PRICE_PROFILES:184` and `catalog/data/markets/markets.json`. The thrown `ToolInputError UNPRICED_CROP` becomes `VALIDATION_ERROR` (`tool-codes.ts#classifyToolError:784`); no cash posts, contradicting the tool description at `registry/perennial-blocks.ts:189`.
**Fix:** post directly in `#sellPerennialFruitLot` from `lot.valueCents` via `postLedgerEntry` + `consumeInventoryQuantity`, keeping `lienSaleGuard`; or add an `isPerennialCropId` `lot-value` branch to `#spotQuoteForLot`.
**Positive:** harvest a bearing block → sell → cash once, lot removed, ledger balanced. **Negative:** caller price or annual-crop lot id rejected with no cash; lien-blocked lot → `SALE_REQUIRES_LIEN_RELEASE`; second sale → `NO_SUCH_LOT`.

## High

### P-02 — Advisory yield record blocks the same year's harvest
`src/farmbench/engine/perennial-blocks.ts#recordBlockYield:414` ignores `advisory`, and `#harvestBlock:451` reads `yieldHistory.at(-1)?.year`; the advisory tool at `registry/perennial-blocks.ts:218` therefore causes `ALREADY_HARVESTED` for the rest of the year.
**Fix:** in `#harvestBlock`, check `yieldHistory.some(e => e.year === clock.yearIndex && e.advisory !== true)`.
**Positive:** advisory record day 100, harvest day 200 → lot minted. **Negative:** two advisory records → second rejected, history unchanged; real harvest then blocks a second.

### P-03 — Remove → re-establish → harvest duplicates the lot id
`perennial-blocks.ts#removeBlock:593–598`, `#establishBlock:236`, `#harvestBlock:480`; `state/invariants.ts:1014–1017` enforces unique lot ids.
**Fix:** reject in `#harvestBlock` when `state.inventory.some(l => l.id === lotId)` (`DUPLICATE_LOT`) or add a generation to the id.
**Positive:** re-establish in a later year → unique lot. **Negative:** same-year path → explicit rejection, no inventory mutation.

### P-04 — False age-based salvage claim and NAV/salvage mismatch
`registry/perennial-blocks.ts:236` says "age-based salvage"; `perennial-blocks.ts#removeBlock:588–592` uses `#perennialBlockValueCents:174–187` with no age term. `finance/household-night.ts#structuresWearNight:14–31` + `machinery.ts#applyStructureConditionWrite:433–445` decay structure resale while `scoring.ts#structureWriteDownCents:282` carries it in NAV.
**Fix:** correct the description; credit the structure's current `resaleValueCents` in `#removeBlock` or exempt `PERENNIAL-*` from wear.
**Positive:** removal at condition 100 credits exactly the structure resale. **Negative:** after wear, salvage equals decayed resale, not full cost; no NAV-above-value cash surplus.

## Medium

### P-05 — Establishment accepts an occupied field
`perennial-blocks.ts#establishBlock:220` only checks `field.perennialBlock`; `cropStand`, `enterpriseUse` or `energyUse` (`field-state.ts:218`) are ignored and `#perennialBlockFactor` double-applies via `agronomy.ts:1165`.
**Fix:** reject those seams in `#establishBlock` with `FIELD_OCCUPIED`. **Positive:** bare field establishes; `plant_field` on block returns `BLOCK_FIELD_OCCUPIED`. **Negative:** cropped/easement/energy field returns rejection with no ledger/structure.

### P-06 — `perennialBlockFactor` unreachable for a pure block field in agronomy
`agronomy.ts:1165` calls it, but `registry/field-work.ts:116` prevents a stand on a block field; only `#harvestBlock:454` is live.
**Fix:** document harvest as sole consumer or wire a dedicated perennial path. **Positive:** care/load change fruit grade. **Negative:** no block → factor 1.

### P-07 — Paid perennial actions bypass scheduler capacity
No work order or operator for establish/prune/thin/harvest/remove; `labor-system.ts#runNightDomainPasses:627` has no perennial pass.
**Fix:** charge `planOperation` hours or route through work-order completion. **Positive:** qualified operator consumes hours. **Negative:** no crew → queued with `activate_work_order`, no debit.

### P-08 — Compact observation omits block age/load
`observe.ts#FieldObservation:674–740` has no perennial field; age/load only in `registry/perennial-blocks.ts:349–363`.
**Fix:** add optional `perennialBlock` view populated in `observe-views.ts:2794`. **Positive:** observation shows `yearsToBearing: 2`, load 70. **Negative:** no block → no key.

## Low

### P-09 — `record_block_yield` advisory-only nature undisclosed
`registry/perennial-blocks.ts:218` always passes `advisory=true`; `perennial-blocks.ts:653` filters it from biennial mean.
**Fix:** set `data.advisory: true` and say so in the description. **Positive:** caller score does not move factor. **Negative:** harvest score does.

### P-10 — Schema alias/default drift
`training_system` absent from `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` and `registry-types.ts#TOOL_ARG_ALIASES`; `cropLoadPct` defaults to 0 (`registry/perennial-blocks.ts:140`).
**Fix:** add the alias and a required-args entry in `registry.ts#REQUIRED_TOOL_ARGS`. **Positive:** provider sends the alias. **Negative:** omitted load → `VALIDATION_ERROR` before debit.

### P-11 — Docs omit strawberry and the field invariant
`lat.md/crops.md:61` lists four profiles; `lat.md/invariants.md:17` omits `invariants-extra.ts:382–399`. **Fix:** update docs. **Positive:** docs match source. **Negative:** no code change.

### P-12 — Provisional constant not catalog-registered
`perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL:119` has no entry in `catalog/provisional.ts#PROVISIONAL_REGISTER` or `catalog/source-register.ts`. **Fix:** register it with a plan-estimate source. **Positive:** coverage check includes it. **Negative:** no settlement treats it as calibrated.
