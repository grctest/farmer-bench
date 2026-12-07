# Stage 3 - Hauling, composting and land return (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: partially functional

Hauling and the compost lifecycle move real mass and post real cash, but the
finished-compost path has a same-day nutrient mint, a silent no-nutrient
consumption for unsupported species, and gate divergence from `apply_manure`.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Haul/export | `haulManure` - `engine/manure-storage.ts:742-853` | source-verified |
| Haul cap 24/year | `MAX_MANURE_HAULS` `:112`; `haulsForYear` `:728-735`; check `:774-777` | source-verified |
| Settled lot retirement | `sellBulkLot` - `tools/registry/manure.ts:43-170` | source-verified |
| Build windrow | `buildCompostPile` - `engine/manure-storage.ts:856-924` | source-verified |
| Turn / cure | `turnCompost` `:927-973`; `COMPOST_TURNS_REQUIRED=3`, `COMPOST_CURE_DAYS=60`, `COMPOST_FINISHED_SHARE=0.55` `:102-104`; Night cure `:625-676` | source-verified |
| Apply finished compost | `applyFinishedCompost` - `engine/manure-storage.ts:976-1111` | source-verified |
| Soil debit path | `applySoilAmendment` - `engine/soil-amendments.ts:221-376`; compost 4,200c/acre `:29-37` | source-verified |
| Public actions | `manage_manure` `haul/sell/pile/turn/apply` - `tools/registry/manure-storage.ts:174-278` | source-verified |

## Trace

- Haul draws the herd pool and the named facility, charges freight, optionally
  credits sale revenue, and mints a zero-book-value `saleSettled` lot that
  `sell_bulk_lot` retires without a second credit.
- Compost: build draws feedstock; turns need a 7-day gap; Night cures at
  `turnCount>=3 && age>=60` and books cure labour once; apply delegates to
  `applySoilAmendment`, then applies scaled manure nutrients and removes the
  windrow.
- The lagoon kind does not change this path: hauling, composting and land
  return are kind-agnostic and read only `facility.levelKg`.

## Defects evidenced here

- LAG-03: same-day repeat application charges once but applies nutrients twice.
- LAG-04: unsupported feedstock species silently yields no nutrients while
  consuming the windrow and cash.
- LAG-05: compost outlet does not penalise unknown distances and uses a
  different AU authority for the winter ban.
