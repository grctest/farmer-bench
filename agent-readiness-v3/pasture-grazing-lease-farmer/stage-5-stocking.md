# Stage 5 — Stocking: AU/ha density, overstocking condition and mortality

## Intended behavior

The agent should see stocking density in animal units per hectare, know the sustainable threshold, and suffer condition loss and mortality uplift when it overstocks — so the grass budget disciplines herd size. `lat.md/livestock-systems.md#Housing and grazing` names `stockingDensityAuHa`, `overstockingConditionPenalty` and `overstockingMortalityUplift`; `lat.md/community-welfare.md#Housing and pasture` says they "price stocking pressure".

## What works now (verified, seed 1)

- AU conversion is live: `AU_PER_HEAD_BY_SPECIES` / `auPerHeadForSpecies` (`src/farmbench/engine/housing-grazing.ts:39-52`) supply the per-head animal units used by both the paddock tools (`src/farmbench/tools/registry/housing.ts:396`) and the tick (`src/farmbench/engine/livestock-tick.ts:579`).
- Density and penalties are genuinely wired (the `housing-grazing.ts:2-7` "believed-unused dead code" note is **stale**): the tick computes `grazingDensity = stockingDensityAuHa(...)` over all fields' `pastureAcres`, compares to `SUSTAINABLE_AU_PER_HA` (`beef 2`, `sheep 3`, `swine 3`, `layer 4` — `src/farmbench/engine/livestock-tick.ts:95-102`), and derives `grazingPenalty` / `grazingMortality` from `overstockingConditionPenalty` and `overstockingMortalityUplift` (`:575-594`).
- The penalties settle: `grazingMortality/4` is added to the nightly mortality rate (`src/farmbench/engine/livestock-tick.ts:775`) and `grazingPenalty` is passed into `adjustedHealthPct` as a health deduction (`:869-876`, `:238-256`). `overstockingMortalityUplift` is capped at 0.05/day and the condition penalty at 2 points (capped at two times sustainable density; `src/farmbench/engine/housing-grazing.ts:112-135`).
- The paddock `grazePaddock` path also enforces a real demand ceiling: `demandKg = head × auPerHead × dailyForageKgPerAu × days` is capped by standing forage and drives overgrazing (`src/farmbench/engine/grazing.ts:226-243`).

## What is broken or missing now

1. **Stocking is unobservable (PG-8, Medium).** `SUSTAINABLE_AU_PER_HA` is a private constant in `livestock-tick.ts:95`; neither `get_herd_guide` (the housing matrix) nor `buildObservation` nor `manage_pasture status` reports density or the threshold. An agent cannot tell it is overstocked until health/mortality move, and the docs' threshold is not on the public tool surface.
2. **No link from a grazing lease to stocking.** Density is computed from field `pastureAcres`; a `lease_pasture` AUM contract (PG-P2) creates no `pastureAcres`, so the herd's stocking pressure is zero regardless of what was rented. The persona's core "AUM math" never reaches the density calculation.
3. **Paddock density is not computed at all.** `grazePaddock` uses `auPerHead × dailyForageKgPerAu` for demand but never calls `stockingDensityAuHa` or applies an overstocking penalty on the paddock; the two stocking models (field tick vs paddock tool) diverge.
4. **Practical thresholds require very large herds.** With 40 acres (16.19 ha) and sheep at 3 AU/ha, overstocking needs > ~242 sheep; seed-1 opening has one 60-head layer herd (AU 0.005/head). `buy_livestock` can reach it, but nothing tells the agent the number.
5. **Understocking/starvation is the more immediate failure.** PG-P4: 40 sheep on 40 acres at 1,500 kg/ha (density 0.49 AU/ha, far *under* the sustainable 3) still collapsed to 4 head. Overstock penalties are real but not the binding constraint; the binding constraint is reserve/intake (PG-7).

## Exact fixes

- Publish `SUSTAINABLE_AU_PER_HA` as an exported constant and add stocking fields to `get_herd_guide` and `buildObservation` (current density, sustainable AU/ha, overstock flag, penalty points, mortality uplift) with `src` citations in the result data.
- Bind `lease_pasture` AUM/acres to a field's `pastureAcres` (stage 2 fix) so stocking density reflects rented grazing capacity; add a `PASTURE_OVERSTOCKED` warning in `manage_pasture status` and `Observation.alerts` naming `buy_livestock`/`manage_pasture` as the levers.
- Call `stockingDensityAuHa` and `overstockingConditionPenalty` inside `invokeGrazePaddock`/`invokeRotatePasture` so paddock and field grazing share one stocking model.
- Remove the stale "believed-unused dead code" header in `src/farmbench/engine/housing-grazing.ts:2-7` (or update it to describe the live tick wiring) so future agents do not re-classify these functions as dead.
