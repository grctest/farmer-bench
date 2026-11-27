# Stage 7 — Zero-quantity residue

## Question

Does processing leave an unsellable zero-quantity lot that inflates inventory or blocks settlement?

## Intended contract (docs)

`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` explicitly records the remaining gap: "`processHarvestLot` still leaves a zero-quantity graded lot that no sale tool accepts", tracked in `agent-readiness/greenhouse-specialty-crop-farmer/findings-and-fixes.md`. `lat.md/agent-readiness.md#Post-v2 remediation pass (current implemented state)` claims the opposite ("`processHarvestLot` minting a graded saleable lot" closed). `lat.md/invariants.md#Invariant hub` only sweeps lot quantities for non-negativity.

## What works

- Zero-quantity lots do not themselves block sales: `sell_direct` selects `candidate.quantity > 0` (`src/farmbench/tools/registry/market-channels.ts:307-312`), and `sellSpotLot` rejects `lot.quantity <= 0` (`src/farmbench/engine/markets.ts:414`). The graded/output lot sells correctly (Stage 6), and `get_inventory` still returns the full lot list so the residue is observable.
- The residue carries `valueCents 0` after a full consume, so it does not inflate NAV value directly (`src/farmbench/engine/zone-observability.ts#lotNavLines:261-289`).

## What is broken or missing for an AI agent

- `--seed 1` probes found phantom rows on every full-consumption path:
  - value-added: `zeroQuantityLotsAfterProcess ['LOT-MILK-1']`, after sale `['LOT-MILK-1','VAL-LOT-…']`;
  - specialty: `zeroQuantityLots ['LOT-CROP-1']` alongside the 485 kg graded lot;
  - full-year probe: `zeroQtyLots ['LOT-MILK-Y','VAL-LOT-…']` still present at tick 1460;
  - primitive: `consumeInventoryQuantity` full consume → `[{quantity:0,valueCents:0}]`.
- The residue comes from three separate sites: `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:304-335`, `src/farmbench/engine/markets.ts#sellSpotLot:436-444`, and `src/farmbench/engine/postharvest.ts#processHarvestLot:238-248`. None removes the lot; all map it to quantity 0. `src/farmbench/engine/state/invariants.ts:892-895` accepts it.
- The unit suite codifies the defect: `tests/unit/engine/value-added-processing.test.ts:76-78` asserts the source lot's quantity is `0` after processing, so a removal fix will initially break that test and must be updated deliberately.
- The doc contradiction means an agent cannot tell whether a zero-qty row is a known bug or intended state; neither doc names `consumeInventoryQuantity`/`sellSpotLot` as the shared origin, only `processHarvestLot`.

## Fix

1. Return `inventory.filter(lot => lot.id !== lotId)` from `consumeInventoryQuantity` and `sellSpotLot` on full draws, and splice out the raw lot in `processHarvestLot` when `consumedKg === lot.quantity`.
2. Update the test at `tests/unit/engine/value-added-processing.test.ts:76-78` to assert absence, and reconcile `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` with `lat.md/agent-readiness.md#Post-v2 remediation pass` so both describe the same implemented state.
3. Add an invariant or `get_inventory` filter that forbids/hides `quantity === 0 && valueCents === 0` legacy rows, preventing inventory-count inflation for the agent.

## Evidence citations

`src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:304-335`; `src/farmbench/engine/markets.ts#sellSpotLot:436-444`; `src/farmbench/engine/postharvest.ts#processHarvestLot:238-248`; `src/farmbench/engine/state/invariants.ts:892-895`; `tests/unit/engine/value-added-processing.test.ts:76-78`; `--seed 1` probe fields `valueAdded.zeroQuantityLotsAfterProcess/Sale`, `specialty.zeroQuantityLots`, `yearEvidence.end.zeroQtyLots`, `inventoryConsumption.fullConsume`.
