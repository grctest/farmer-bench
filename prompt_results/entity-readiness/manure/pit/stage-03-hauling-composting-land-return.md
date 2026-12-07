# Stage 3 - Hauling, composting and land return (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Hauling and the compost lifecycle move real mass and post real cash, but the
finished-compost application path has a same-day nutrient mint, a silent
no-nutrient consumption for unsupported species, and gate divergence from
`apply_manure`.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Haul/export | `haulManure` - `engine/manure-storage.ts:742-853`; freight `engine/elevator.ts:105-117` | source-verified |
| Haul cap 24/year | `MAX_MANURE_HAULS` `:112`; `haulsForYear` `:728-735`; checked `:774-777` | source-verified |
| Settled lot retirement | `sellBulkLot` - `tools/registry/manure.ts:43-170` (saleSettled branch `:65-85`) | source-verified |
| Build windrow | `buildCompostPile` - `engine/manure-storage.ts:856-924` | source-verified |
| Turn | `turnCompost` - `engine/manure-storage.ts:927-973`; 7-day interval `:941-945` | source-verified |
| Cure bands | `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60`, `COMPOST_FINISHED_SHARE=0.55` `:102-104`; Night cure `:625-676` | source-verified |
| Apply finished compost | `applyFinishedCompost` - `engine/manure-storage.ts:976-1111` | source-verified |
| Soil debit path | `applySoilAmendment` - `engine/soil-amendments.ts:221-376`; compost price 4,200c/acre `:29-37` | source-verified |
| Public actions | `manage_manure` `haul/sell/pile/turn/apply` - `tools/registry/manure-storage.ts:174-278` | source-verified |

## Trace

- Haul draws both the herd pool and the named facility, charges freight,
  optionally credits sale revenue, and mints a zero-book-value lot flagged
  `saleSettled` so `sell_bulk_lot` retires it without a second credit.
- Compost: build draws feedstock from the pool and facility; turns require a
  7-day gap; Night cures at `turnCount>=3 && age>=60` and books cure labour
  once; apply delegates to `applySoilAmendment`, then applies scaled manure
  nutrients to the field and removes the windrow.

## Defects evidenced here

- PIT-03: a second same-day application to the same field returns
  `costCents: 0` from the amendment idempotency guard
  (`soil-amendments.ts:253-261`) but `applyFinishedCompost` still applies the
  second windrow's nutrients (`manure-storage.ts:1056-1108`).
- PIT-04: when `manureProfileIdForSpecies` returns null (`manure-application.ts:449-453`),
  `calculateManureNutrients` returns null, no nutrients are applied, yet the
  windrow is consumed and the amendment cash is charged.
- PIT-05: the compost path does not penalise unknown setback distances and uses
  `manureStorageAnimalUnits` rather than the effective MMP capacity.
