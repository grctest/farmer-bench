# Stage 2 — Establishment

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

`order_input` and `plant_field` for an eligible forage crop; verify catalog
access, seed units, field work activation, stand establishment, and the actual
`FORAGE_CROPS` set rather than assuming every forage id is supported.

## Trace

| Gate | Finding | Evidence class |
|---|---|---|
| Exposed | `plant_field` (`field_work`, phase `*`) → `fieldWorkToolEntries` → `createPlantingWorkOrder`; `order_input` (`inputs` domain) → `inputsToolEntries`. `get_crop_guide` publishes the catalog planting window. | source-verified |
| Reachable | `order_input` prices from the catalog (no caller price); `plant_field` requires seed in inventory (`NEEDS_INPUT_DELIVERY` before the next-morning delivery is posted). `manage_forage` mow only accepts `FORAGE_CROPS` ids. | source-verified |
| Executed | `createPlantingWorkOrder` validates the variety before dispatching to the zoned or legacy planting path; `maybeActivateCropWorkOrder` binds a free capable pair immediately when `requireRunnable` is set, otherwise the order is a proposal activatable with `activate_work_order`. Farm work activation uses the same scheduler/capacity path as other crop ops. | source-verified |
| Effective | On planting completion `applyCropWorkOrderCompletion` opens `CropStand` via `createCropStand` (gddAccrued 0, gddTarget from the catalog, plantingFitness derived from seed quality/population, cumulativeQuality 1) and writes the field history. `forageCutBlockReason` refuses a cut until `forageStandYieldFraction > 0` (`gddAccrued > 0` and `plantingFitness > 0`) and the stand is not `failed`. | source-verified |
| Observable | `get_field_status` reports alfalfa `standAgeYears`, `standAgeFactor`, `forageStage` (from `alfalfaForageStageForGdd`) and `cutIndex`; cover-mix biomass/`forageKgHa`; `get_profit_levers` includes the `forage` lever. | source-verified |
| Settled/durable | Seed expense posts on `order_input` (inventory/cash); the stand is persisted on the field, survives ticks and is bounded by state invariants (`assertStateInvariants`). NAV counts the stand as a crop asset via the normal field/crop valuation. | source-verified |

### Actual `FORAGE_CROPS` set

`src/farmbench/engine/forage.ts#FORAGE_CROPS` contains exactly **two** ids:
`alfalfa` and `cover_mix`. `isForageCropId` is an `Object.hasOwn` guard, so any
other id passed to `manage_forage` (e.g. `corn_silage`, `clover`) is refused
with `UNKNOWN_PRODUCT`. A `cover_mix` cut is allowed for stands whose crop id is
one of `cover_mix`, `clover`, `vetch`, `cereal_rye` (`COVER_FORAGE_STANDS`),
or for a pasture-only field (no stand) with measured `forageKgHa`; an `alfalfa`
cut requires an `alfalfa` stand. `cover_mix` bands are provisional
(`baseQuality 70`, `yieldKgHa 4000`) because the catalog handling row is a
zero-day `cover_crop` (`FORAGE_CROPS` comment).

### Catalog access and window (source-derived arithmetic)

- `src/farmbench/catalog/data/products/seed.json` carries `seed-alfalfa` at
  520 cents/lb and 17.5 lb/ac reference rate; `crops/alfalfa.json` carries a
  planting window of Aug 10 – Sep 10 (run days 222–253) and a harvest calendar
  of months 5, 6, 8, 9, with `to_maturity_c_days = 1000`.
- `plant_field` attaches `outsideCatalogWindowWarning` (non-blocking) and
  `plantingWindow` from `plantingWindowsForCrop`; the window is advisory, not
  a hard phase lock. Planting outside the window prices late-planting risk
  through `lateInsuranceFactor` on `plantingFitness`.
- **Source-derived horizon arithmetic (not runtime-probed):** on the standard
  opening (day 1 = Jan 1) the alfalfa window opens on day 222. The August
  monthly normal is tMin 17 / tMax 29, base 5 °C ⇒ ≈18 GDD/day; an Aug 10
  planting accrues ≈550 GDD by Sep 10 and ≈800 GDD by Oct 1 of the 1000 GDD
  target. A same-year autumn cut therefore realizes only a partial
  `forageStandYieldFraction` (`maturityFraction × plantingFitness`); the
  full-maturity cuts fall in year 1. This is a structural property of the
  catalog calendar + horizon, not a runtime result.

### Work-order activation path

`manage_forage` (stage 3) creates a `proposed` work order via
`createOperationWorkOrder` and returns it; the agent must call
`activate_work_order` (`scheduler` domain, M/A/E) to bind a capable machine and
operator. The standard opening fleet has neither a `forage_cutter` nor a
`baler_hay_equipment`; the 75 hp `utility_tractor_75` satisfies both implements'
`required_power_hp: 75`. Catalog prices: `forage_cutter` purchase 1,200,000
cents / lease 27,000/month, `baler_hay_equipment` purchase 3,500,000 cents /
lease 78,750/month, both 7-day lead time; opening cash is 10,000,000 cents.

## Defects found in this stage

None specific to establishment (the `FORAGE_CROPS` restriction is by design and
properly guarded). See stage 3 for the mow-default defect.

## Stage verdict

**Functional in source; runtime not re-probed.** Catalog access, seed units,
planting progress, stand establishment and the two-crop `FORAGE_CROPS` surface
are present and gated; the 365-day horizon only admits a partial-GDD autumn cut
in year 0.
