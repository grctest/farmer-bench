# Findings and fixes — Strawberry planting block (`strawberry`)

All findings **source-verified**; no runtime success claimed. No source was modified by this audit.

## Critical

### P-01 — Fruit sale cannot settle: strawberry is routed through an unpriced spot path
`src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot:544` calls `sellSpotLot`; `src/farmbench/engine/markets.ts#sellSpotLot:696–701` requires `spotQuoteForLot().priceCentsPerUnit > 0`, but `#spotQuoteForLot:599–613` returns 0 when `marketPrice()` is 0, and `strawberry` is absent from `#marketPrice:445`, `#DEFAULT_PRICE_PROFILES:184` and `catalog/data/markets/markets.json`. The thrown `ToolInputError UNPRICED_CROP` becomes `VALIDATION_ERROR` (`tool-codes.ts#classifyToolError:784`); no cash posts, contradicting `registry/perennial-blocks.ts:189`. Because strawberry is the only perennial that can bear in 365 days, this blocks its entire monetization loop.
**Fix:** post directly in `#sellPerennialFruitLot` from `lot.valueCents` via `postLedgerEntry` + `consumeInventoryQuantity`, keeping `lienSaleGuard`; or add an `isPerennialCropId` `lot-value` branch to `#spotQuoteForLot`.
**Positive:** establish, prune, thin, harvest in-year, sell → cash once, lot removed, ledger balanced. **Negative:** caller price or annual-crop lot rejected with no cash; lien-blocked lot → `SALE_REQUIRES_LIEN_RELEASE`; second sale → `NO_SUCH_LOT`.

## High

### P-02 — Advisory yield record blocks the same year's only harvest
`perennial-blocks.ts#recordBlockYield:414` ignores `advisory`; `#harvestBlock:451` reads `yieldHistory.at(-1)?.year`; the advisory tool (`registry/perennial-blocks.ts:218`) therefore causes `ALREADY_HARVESTED` for the rest of the year, which for a one-year block is the whole monetization window.
**Fix:** check `yieldHistory.some(e => e.year === clock.yearIndex && e.advisory !== true)` in `#harvestBlock`.
**Positive:** advisory day 100, harvest day 200 → lot. **Negative:** duplicate advisory rejected; real harvest blocks a second.

### P-03 — Remove → re-establish → harvest duplicates lot id
`perennial-blocks.ts#removeBlock:593–598`, `#establishBlock:236`, `#harvestBlock:480`; `state/invariants.ts:1014–1017`. Especially reachable with a one-year block that can be harvested twice in the same year across a removal.
**Fix:** reject in `#harvestBlock` when `state.inventory.some(l => l.id === lotId)` or add a generation to the id.
**Positive:** later-year re-establishment → unique lot. **Negative:** same-year path → rejection, no mutation.

### P-04 — False age-based salvage and NAV mismatch
`registry/perennial-blocks.ts:236` says "age-based salvage"; `perennial-blocks.ts#removeBlock:588–592` has no age term. `finance/household-night.ts#structuresWearNight:14–31` + `machinery.ts#applyStructureConditionWrite:433–445` decay structure resale carried by `scoring.ts#structureWriteDownCents:282`.
**Fix:** correct the description; credit current structure `resaleValueCents` or exempt `PERENNIAL-*` from wear.
**Positive:** removal at condition 100 credits structure resale. **Negative:** after wear, salvage is decayed value, not full cost.

### P-13 — Provisional yield/price is disclosed but used as authoritative at settlement
`perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL:119–126` says first-year bearing and yield/price are plan estimates pending a sourced variety trial; `registry/perennial-blocks.ts:285–287` exposes it, but `harvestBlock:475–477` uses `priceCentsPerLb: 110` and `yieldLbPerAcreAtBearing: 14,000` directly, and no catalogue provisional/source register entry or calibration band exists.
**Fix:** add the constant to `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts`, and include a `provisional: true` marker on the FRUIT lot that observation and any sale path can echo, so the unverified basis is not mistaken for calibrated economics.
**Positive:** `get_perennial_profiles` and lot data both carry a sourced provisional band. **Negative:** no settlement path promotes the estimate to a calibrated price.

## Medium

### P-05 — Establishment accepts an occupied field
`perennial-blocks.ts#establishBlock:220` only checks `perennialBlock`; `cropStand`, `enterpriseUse`, `energyUse` ignored; `#perennialBlockFactor` double-applies via `agronomy.ts:1165`.
**Fix:** reject those seams with `FIELD_OCCUPIED`. **Positive:** bare field establishes. **Negative:** cropped/easement/energy field rejected without ledger/structure.

### P-06 — `perennialBlockFactor` unreachable for a pure block field in agronomy
`agronomy.ts:1165` calls it but `field-work.ts:116` prevents co-planting; only `#harvestBlock:454` is live.
**Fix:** document harvest as sole consumer or wire a perennial yield path. **Positive:** care/load move grade. **Negative:** no block → factor 1.

### P-07 — Paid perennial actions bypass scheduler capacity
No work order/operator in `perennial-blocks.ts`; `labor-system.ts#runNightDomainPasses:627` has no perennial pass.
**Fix:** charge `planOperation` hours or route through work orders. **Positive:** qualified operator consumes hours. **Negative:** no crew → queued with `activate_work_order`.

### P-08 — Compact observation omits age/load
`observe.ts#FieldObservation:674–740`; age/load only at `registry/perennial-blocks.ts:349–363`.
**Fix:** add optional `perennialBlock` view in `observe-views.ts:2794`. **Positive:** observation shows `yearsToBearing: 0`, load 75. **Negative:** no block → no key.

## Low

### P-09 — Advisory-only `record_block_yield` undisclosed
`registry/perennial-blocks.ts:218` always `advisory=true`; `perennial-blocks.ts:653` filters it.
**Fix:** return `data.advisory` and state the limitation. **Positive:** caller score does not move factor. **Negative:** harvest score does.

### P-10 — Schema alias/default drift
`training_system` absent from fallback/alias tables; `cropLoadPct` defaults 0 (`registry/perennial-blocks.ts:140`).
**Fix:** add alias and required-args entry. **Positive:** provider sends alias. **Negative:** omitted load → `VALIDATION_ERROR`.

### P-11 — Docs omit strawberry profile and field invariant
`lat.md/crops.md:61` names only four profiles; `lat.md/invariants.md:17` omits `invariants-extra.ts:382–399`. **Fix:** doc update. **Positive:** docs match source. **Negative:** no code change.

### P-12 — Provisional constant unregistered in catalog provenance
`perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL:119` absent from `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts` (the provenance half of P-13). **Fix:** register it. **Positive:** coverage includes it. **Negative:** no settlement treats it as calibrated.
