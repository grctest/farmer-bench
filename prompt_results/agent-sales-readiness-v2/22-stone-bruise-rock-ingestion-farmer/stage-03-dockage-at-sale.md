# Stage 3: Dockage at sale

**Auditor question.** Confirm the bruise dockage reduces the price actually paid for root crops.

## Design claim

A stony root-crop lot should realize less cash than a clean one.

## Source-verified evidence

The dockage is applied to **quantity**, not to the per-unit quote: `crop-completion.ts:2210-2215` multiplies `harvestedYieldPerAcre * acres * qualityFactor * (1 - stoneDockage) * combineQuantityFactor`. The resulting lot quantity feeds `tools/registry/market-channels.ts`/`markets.ts` sale handlers, so fewer sellable units means less cash. `dockageCentsPerUnit` at `crop-completion.ts:1891-1896` is the separate combine-loss dockage, not stone bruise. No lot field records the bruise dockage share for the sale receipt or observation.

## Runtime / artifact evidence

Source-verified chain; no root-crop sale occurred in the seed-1 crop-only year (`corn_early`).

## Verdict

**PARTIAL — real cash effect via reduced bushels/pounds, but not a published per-unit dockage that an agent can reconcile on a sale ticket.**

## Fix

Stamp `stoneBruiseDockagePct` on the lot and echo it in the sale response and `saleableLots` observation; assert cash delta for equal acres at different stone loads.

