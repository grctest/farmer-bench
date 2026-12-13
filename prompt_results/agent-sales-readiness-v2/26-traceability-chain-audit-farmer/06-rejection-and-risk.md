# Stage 6 - Rejection and risk

Question: under `--seed 1`, compare a fully traced lot and an untraced lot; rejection and cash must differ.

## Constraint

No dispatcher probe was run (source-only batch). The comparison below is derived from the code; fixed-seed numbers are **not re-probed**.

## Evidence chain

- For a residue-tested product, `residueTestOutcome` sets foreign-matter risk to 0.2 for an untraceable lot and 0 for a traceable one (`food-safety.ts:221-227`), then draws `foreignDraw` on a stable coordinate keyed by `productId:lotId` (`:237-243`). With a fixed seed the draw is deterministic per lot: if `foreignDraw < 0.2`, the untraced lot fails with `FOREIGN_MATTER` and a 30,000-cent fine (`:253-261`, `RESIDUE_TEST_FINE_CENTS` at `:180`), while the traced lot can only fail on the residue branch.
- Animal-product sale additionally refuses an untraceable lot before any draw (`registry-livestock-sales.ts:767-782`).
- Traceable lots still face the withdrawal residue draw (0.65), so tracing removes one failure source, not all.
- Grain spot sales do not run the test at all (`requireTraceability: residueTestRequired(...)`, `markets-tool-sell-spot.ts:417-426`), so traced and untraced grain settle identically.

## What works

For residue-tested products the two lots can differ in both rejection and cash: untraced has an extra 20% failure band plus a fine, traced does not. This is a real, seeded, lot-stable mechanism.

## What is broken or missing

- The effect is product-scoped (animal/finished goods), not general.
- The fine is posted once per product/lot/year via `residueFinePosted` (`food-safety-residue-lab.ts:165-175`), so repeated failures cannot double-fine - good - but the failed result stays on the lot forever (stage 7).

## Agent impact

The agent should secure lineage before the first residue test on animal products; after that the dice are fixed.

## Fix

Expose the pre-test risk preview (both branches) on the lot read so the agent can see the 20% band before paying the 1,500-cent lab fee.
