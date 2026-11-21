# Stage 5 — Harvest

**Question:** Is there a harvest action, what does it yield, is labor required, and can it be repeated safely?

**Answer (v2):** Harvest works and mints a real saleable lot, but it is still a pure single-call conversion: no work order, no labor, no equipment, no daily capacity, and a repeat-cycle ID collision. The Wave B capacity/work-order fixes apply to crop work, not pond harvest.

## Intended behavior (cite lat.md)

`lat.md/livestock-systems.md#Routine procedures` names `[[src/farmbench/engine/animal-enterprises.ts#harvestFishPond]]`. `lat.md/scheduler.md#Work orders` states that work orders are "the single mutation path for field and livestock operations," and `lat.md/machinery-labor.md#Labor` describes labor gating for chores. The prompt asks specifically whether harvest has a labor requirement.

## What works now (current source)

`[[src/farmbench/engine/animal-enterprises.ts#harvestFishPond]]` (`src/farmbench/engine/animal-enterprises.ts:259-315`) checks:

- pond exists (`UNKNOWN_ID`, `:265-268`);
- `fingerlings`, `stockedYearIndex`, `stockedDay` all present (`POND_NOT_STOCKED`, `:269-275`);
- `daysGrowing >= FISH_GROWTH_DAYS` (120), else `NOT_READY` (`:276-281`).

On success it creates an inventory lot with `productId: 'fish'`, `unit: 'lb'`, `quantity = Math.round(fingerlings × FISH_LB_PER_FINGERLING)` (1.5 lb/fingerling, `:282`), `valueCents = quantity × FISH_CENTS_PER_LB` (`:296`), and `grade: 'A'` (`:297`). The lot's `valueCents` flows into NAV via `[[src/farmbench/engine/scoring.ts#collectRawSums]]`.

It clears `fingerlings` from the pond (`:300-312`), so the pond can be re-stocked, and leaves the structure in place for future cycles. The tool wrapper `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` (order 151, `src/farmbench/tools/registry/crop-animal-expansion.ts:381-404`) exposes `harvest_fish_pond` with `pondId`.

Probe (`seed: '1'`, 100 fingerlings, day 125): returned `OK`; created `FISH-POND-0-1-0` with quantity 150 lb and value 27,000¢; day-1 harvest returned `NOT_READY`; unknown id returned `UNKNOWN_ID`. There is a happy-path regression test at `tests/unit/engine/crop-animal-expansion.test.ts:307-333` (spec in `lat.md/tests/unit-engine.md#crop and animal expansion`).

## What is broken or missing now (current source)

1. **No labor or work-order requirement.** Harvest is a single synchronous tool call. It never creates a work order (contrast the crop-harvest work-order tools in `lat.md/tool-catalog.md#Field and animals` and `lat.md/tool-domains.md#Work-order tools`), never checks crew availability, never posts wages, and never consumes an animal-care duty. For the pond-only persona this makes harvest free and instantaneous, which is inconsistent with the "paid, skill-gated" pattern of routine husbandry (`lat.md/livestock-systems.md#Routine procedures`) and with the labor costs every other enterprise pays. The agent never sees a `workOrderId`/`enablingTool` recovery path because there are no resources to be short.

2. **No daily capacity or handling constraint.** Unlike `[[src/farmbench/engine/postharvest.ts#processHarvestLot]]` (bounded capacity, labor, energy, trim loss) or elevator throughput in `lat.md/marketing-channels.md#Elevator and freight`, a pond harvest has no throughput or spoilage. The agent can harvest every pond in one round.

3. **Yield ignores everything but fingerling count.** `quantityLb = round(fingerlings × 1.5)` (`src/farmbench/engine/animal-enterprises.ts:282`) does not depend on pond acres, water, feed quality, disease, mortality, weather, or days beyond the 120-day threshold (a 121-day fish and a 360-day fish have identical yield). There is no `harvestGrade` computation analogous to `[[src/farmbench/engine/harvest.ts#harvestGrade]]`; grade is hard-coded `'A'` (`:297`).

4. **No readiness feedback.** The agent must remember to call harvest at the right time; observation has no "harvest ready" alert (Stage 4). Calling too early returns `NOT_READY` with no days-remaining data, so the agent cannot plan the next check-in.

5. **Duplicate lot id on repeat cycles.** A second same-year harvest reuses `FISH-${pondId}-${clock.yearIndex}` (`:292`). Probe: two unsold cycles produced two inventory lots both with id `FISH-POND-0-1-0`, with 0 harness faults. This violates `lat.md/invariants.md#Invariant hub` and can break any consumer that assumes unique lot ids (`[[src/farmbench/engine/effects.ts#applyEffects]]`, `[[src/farmbench/tools/dry-run.ts#withDryRun]]` clone/compare, bin-entry lot lookups).

6. **Harvest produces inventory but no accounting of standing biomass beforehand.** Unlike crops, which have `growingCropValueCents` (`lat.md/crop-operations.md`), a stocked pond has no asset line. Stocking *lowers* NAV by the cash cost and only harvest restores value, creating a 120-day artificial NAV trough with no offsetting biological asset.

## Exact fixes

- Route harvest through a work order (or at minimum charge a published labor cost and check crew capacity) so it obeys `lat.md/scheduler.md#Work orders`; add `workOrderId` and `enablingTool` to its result like `[[src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder]]`.
- Compute yield from a seeded, state-dependent growth model (acres, density, water/power, feed, weather, mortality) and grade the lot via a fish-grade helper instead of constant 1.5 lb / `'A'`.
- Add `daysRemaining`/`harvestReady` to pond status and a harvest-ready alert in `buildObservation`.
- Make lot ids unique per cycle (`FISH-${pondId}-${yearIndex}-${stockedDay}` or `createId('lot')`) and add an inventory-id uniqueness invariant.
- Add a `growingFishValueCents` NAV line for stocked ponds so the investment is not a pure trough.

**Severity:** Medium (labor/work-order and yield depth); Medium (duplicate-id data-integrity bug); Low (missing readiness alert). See [findings-and-fixes.md](findings-and-fixes.md) F4, F6.
