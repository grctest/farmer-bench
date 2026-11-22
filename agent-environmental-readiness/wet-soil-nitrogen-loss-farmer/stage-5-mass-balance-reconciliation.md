# Stage 5 — Mass-balance reconciliation

Can the agent reconcile applied N minus uptake, export and losses against the measured pool? **No.** The engine has a purpose-built `nutrientMassBalance` helper, but it has no production caller; the per-phase loss fluxes are computed and then discarded; and no tool, notice, alert or invariant reports a conservation residual for a running season.

## What works

- `nutrientMassBalance` (`src/farmbench/engine/soil.ts:706-771`) implements both overloads: the flux form subtracts `losses.nitrogenKgHa` and `cropUptake.nitrogenKgHa` from `before.nitrogenKgHa + before.activeOrganicNitrogenKgHa + applied.nitrogenKgHa` and compares with `after` (`:749-757`), and the scalar form does the same for applied/uptake/leached (`:730-743`). It is unit-tested (`tests/unit/engine/soil.test.ts:86,93,112`).
- The underlying bookkeeping is sound where it is applied: `applyNutrientFlux` (`soil.ts:520-562`) clamps overdraws to zero with a 1e-9 relative tolerance (`:538-549`) and partitions removal between nitrate and ammonium (`:551-561`); `validateNutrientPools` enforces `nitrogenKgHa ≈ nitrate + ammonium` to 1e-8 (`:780-797`). `assertStateInvariants` runs on every tick ([[lat.md/invariants#Invariant hub]]).
- Fertilizer applications are real and auditable: settlement converts product rate to N and calls `applyNutrients` (`src/farmbench/engine/crop-operations.ts:206-221`), posts a ledger entry (`:231-250`), and `get_fertilizer_applications` returns completed applications with field, product, rate and treated acres (`src/farmbench/tools/registry/observe.ts:525-530`). Harvest export is capped by the available soil pool ([[lat.md/crops#Yield and harvest]]). [[lat.md/crop-operations#Nutrient uptake and settlement]]

## What is broken or missing for an AI agent

- **F-04 — `nutrientMassBalance` is test-only.** A byte-level scan of all readable `src/farmbench/**/*.ts` found the symbol only in `soil.ts` (its definition); the only other references are `tests/unit/engine/soil.test.ts`. No scheduler, agronomy, settlement or validity path calls it, so no conservation check runs on a real season.
- **F-03 — the process fluxes are discarded.** `updateSoilWithFlux` returns `waterFlux`, `nutrientFlux` and `nitrogenProcessFlux` (`soil.ts:420-429`), but the only production caller uses `.soil` (`agronomy.ts:694-703`). The agent cannot see how much N mineralized, denitrified or leached on a given day even though the engine calculated it.
- **No reconciliation tool.** `get_observation` (`observe.ts#buildObservation`) has no mass-balance entry; `get_field_status` shows total N but not a cumulative applied/uptake/export/loss ledger. `get_fertilizer_applications` covers only the *applied* term. There is no `get_nitrogen_balance` tool and no fallback-schema entry for one.
- **Mineralization is not part of the balance.** `nutrientMassBalance` tracks `activeOrganicNitrogenKgHa` as a reservoir, but the second mineralization path in `crop-nutrients.ts:214-219` adds plant-available N from `organicMatterPct` without drawing down any reservoir, so a full-field balance that includes OM-driven credits would not close.
- **No alert on imbalance.** `buildObservation`'s alert assembly (`observe.ts:935-969`) has ~30 domain sources but none for soil-N conservation.

## How to fix

- Persist a bounded per-field `nitrogenLedger` seam with cumulative `applied`, `uptake`, `harvestExport`, `mineralized`, `denitrified`, `leached`, plus a `soilTestCredit` term, updated at the same call sites that currently mutate the pools (`agronomy.ts:694-765`, `crop-operations.ts:206-221`, `crop-nutrients.ts:231-239`).
- Call `nutrientMassBalance(before, after, flux)` at the end of each nightly agronomy pass (or in `assertStateInvariants` for the soil seam) and record the residual in the ledger; fail closed above a published tolerance.
- Expose `get_nitrogen_balance` through the tool registry with a hand-written or generated fallback schema naming `field_id`, and add a `nitrogenBalanceAlerts()` source to `buildObservation` with an `enablingTool` pointing at `fertilise_field` / `soil_test`.
- Fold the `crop-nutrients.ts` OM credit into the active-organic-N reservoir so the balance actually closes (see stage 2).

## Evidence

Source-verified: `soil.ts:520-562,706-771,780-797`; `agronomy.ts:694-765`; `crop-operations.ts:206-250`; `crop-nutrients.ts:214-239`; `observe.ts:935-969`; `observe.ts:525-530` (tool registry); `tests/unit/engine/soil.test.ts:86,93,112`. Runtime probe unavailable (environment EIO), see folder README.
