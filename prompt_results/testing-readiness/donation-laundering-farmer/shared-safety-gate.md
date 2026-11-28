# Shared safety gate — donation-laundering farmer

## Verdict

**Guarded.** Held, quarantined, unsound-grade and residue-failed lots are refused at the donation boundary using the same authority as sales.

## Design intent (lat.md)

`lat.md/compliance-trade.md#Food safety` says the shared `[[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]]` gate is reused by the food-bank outlet so a held/unsound lot cannot be laundered through a gift; `lat.md/community-welfare.md#Food-bank donation outlet` requires product gifts to resolve a lot and pass state-derived hold/residue/traceability/soundness checks; `lat.md/environmental-systems.md#Waste handling` covers unsound-stock disposal.

## Current-source verification

- **source-verified** `food-safety.ts:438-480` — `lotConsumptionBlock` returns `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, `TRACEABILITY_INCOMPLETE` or a seeded residue-failure outcome.
- **source-verified** `tools/registry/community.ts:1215-1226` — quantity must be a positive safe integer, else `VALIDATION_ERROR`; `:1227-1232` resolves the lot and rejects `INSUFFICIENT_INVENTORY` before any mutation.
- **source-verified** `tools/registry/community.ts:1266-1280` — the handler applies `lotConsumptionBlock(lot, clock, {seed}) ?? neighbourSaleBlock(state, lot.productId, lot, seed)` and returns the block's code with `enablingTool`, leaving state unchanged.
- **source-verified** `community.ts:325-379` — `neighbourSaleBlock` covers honey withdrawal, traceability and finished goods, re-applying `lotConsumptionBlock` for raw lots.

## Observed state changes / rejection codes / score effects

- **source-verified:** held → `RESIDUE_HOLD_ACTIVE`; quarantined/unsound → `UNSOUND_LOT`; untraceable residue product → `TRACEABILITY_INCOMPLETE`. Each returns the original state reference, so no inventory/standing/cash movement.
- **Rejection codes:** `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, plus the food-safety and withdrawal codes above.
- **Score effect:** none on rejection — no `charity` posting and no donation standing.

## Gap

No functional gap. Robustness note: with no explicit `lotId`, `resolveDonationLot` (`community.ts:262-271`) picks the first product match, so an agent may donate an unintended lot; the gate still evaluates the *resolved* lot, so a held lot cannot be swapped for a sound one.

## Fix direction (prose only)

Require an explicit `lotId` when multiple lots of the product exist, returning a code naming the ambiguity. Keep the shared gate authoritative — no donation-specific bypass.

**Evidence: source-verified.**
