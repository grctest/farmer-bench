# Findings and fixes — broiler (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## B-F1 — MEDIUM — `live_sale_only` is asserted by design, not by a fixed-seed probe

**Finding.** Catalog `broiler.daily_product_units_per_head = 0` and `enterpriseDailyOutput` returns zero; sale cash is gated by `livestockSaleGate` and `processorDeliveryAcceptance`. The mechanism is source-live but no seeded assertion proves no daily revenue accrues during a 63-day grow-out.

**Fix.** Add a `--seed 1` regression asserting cash/NAV unchanged across grow-out and a `liveSaleOnly: true` field in the herd observation.

**Positive regression.** Cash changes only at sale. **Negative regression.** Any growth tick posting revenue fails the invariant.

## B-F3 — MEDIUM — Phase-boundary drift between planning prose and engine

**Finding.** `livestock-ration.ts#BROILER_PHASES:112-127` consumes starter ≤21 d, grower ≤42 d, finisher thereafter; the 0–14/14–28/28–63 planning prose is stale. `evaluateRation` and `rationSwitchPenalty` use the engine boundaries via `livestock-husbandry.ts`.

**Fix.** Correct the planning prose to 21/42 and add `currentPhase`/`daysToNextPhase` to `get_herd_status`; do not change the engine boundary.

**Positive regression.** Day 22 requires broiler-grower. **Negative regression.** Starter on day 22 scores incomplete ration plus a switch penalty.

## B-F6 — LOW — Water restriction is an intake factor, not a hard rejection

**Finding.** `heatIntakeFactor({waterAvailable:false})` subtracts 0.1 and care status penalises missed water, but no `WATER_EMPTY` rejection code or enabling water-tool gate exists in the feed/water handlers.

**Fix.** Add a specific water-outage code and enabling `manage_water_ops` gate while keeping the intake factor.

**Positive regression.** Restoring water clears the penalty. **Negative regression.** An outage lowers intake with a specific, non-destructive code.

## Resolved since the prior audit

- **B-F2 (HPAI operator-ordered) — RESOLVED:** `livestock-disease.ts:226-255` adds the natural poultry HPAI draw behind `poultryHpaiDrawEnabled`, enabled for `realism_v1` at `livestock-tick.ts:927`.
- **B-F4 (no broiler mortality-pickup care id) — RESOLVED:** `tools/registry/species-husbandry.ts:44` advertises `mortality_pickup` and `species-husbandry.ts#SPECIES_CHORES.mortality_pickup` implements it once per day for any registered species.
- **B-F5 (cull class reuses layer spent-hen rule) — RESOLVED:** `livestock-cohorts.ts:1390-1402` now derives a dedicated `market_ready` class from weight/`marketWeightKg` and health.
- **Stale "second batch reuse not probed" — RESOLVED:** `setIncubatorEggs`/`placeChicks` are reusable through `manage_poultry` and Night drivers.
- **Stale "no broiler routine" — RESOLVED:** `check_brooder`/`manage_litter` are live species chores and `normalizeCalibratedSpeciesId` normalises aliases on the tick path.

## Verified as current (not findings)

21-day hatchery seam, 3.5 kg/63-day curve, 7-day switch penalty, 300–2,500 batch caps, withdrawal gate and `tag_id` admitting broilers are all live at source.
