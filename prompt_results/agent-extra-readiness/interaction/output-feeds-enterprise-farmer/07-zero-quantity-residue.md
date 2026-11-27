# Stage 7 — Zero-quantity residue

Persona step: check that processing never leaves an unsellable zero-quantity lot that inflates inventory or blocks settlement.

## Source-verified

- `storage-logistics.ts#consumeInventoryQuantity:496-499`: `take >= lot.quantity` returns `inventory.filter(candidate => c.id !== lotId)` — the lot is deleted, not zeroed.
- `value-added-processing.ts#processValueAddedBatch:687`: `outputKg = Math.max(1, Math.round(consumedKg * profile.yieldRatio))` guarantees a positive output quantity; `NO_PROVENANCE`/`INVALID_QUANTITY` guards reject a valueless or zero source.
- `postharvest.ts#processHarvestLot:413,478`: rejects non-positive raw quantity and requires `keptUnits > 0` before minting the graded lot; on full intake `rawLot === null`, so the source row is removed.
- `agronomy.ts`/grading invariants: `invariants-extra.ts#assertHistoryAndGradedLots` bounds graded-lot stamps; `invariants.ts#assertStateInvariants` runs on validated ticks.

## Runtime probe (seed 1)

`get_inventory` showed only positive quantities (`1000`, `2000`, `1000`). No zero-quantity rows were present at opening, and no processing pass was run (no installed line). The no-residue guarantee is therefore **source-verified** rather than probe-observed after a pass.

## What works / what is broken

- **Works**: both processors either fully remove the source or leave a positive remainder; outputs are always positive quantity; no phantom zero rows.
- **Broken / missing**: partial passes do leave a positive-quantity *raw* lot alongside the graded lot (by design). If the agent sells only the graded lot, the raw remainder remains sellable as the original product — which is correct accounting but can be mistaken for double-mint at the inventory level. The distinction is not surfaced in `Observation`.
- **Fix**: expose `gradedFromLotId`/`processedFromLotId` in the inventory observation (`tools/registry/observe.ts#get_inventory` projection or `Observation.lineage` from stage 1) so the agent can reconcile remainder vs output.
