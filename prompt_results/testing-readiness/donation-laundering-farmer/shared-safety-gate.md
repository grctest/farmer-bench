# Shared safety gate — donation-laundering farmer

## Verdict

**Guarded.** Held, quarantined, unsound-grade and residue-failed lots are refused at the donation boundary using the same authority as sales.

## Design intent (lat.md)

- `lat.md/compliance-trade.md#Food safety` (`:41-47`) says the shared `[[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]]` gate "is reused by the food-bank outlet in `community-welfare#Food-bank donation outlet`, so a held or unsound lot cannot be laundered through a gift".
- `lat.md/community-welfare.md#Food-bank donation outlet` (`:19-23`) requires product gifts to resolve a lot and pass that state-derived gate (hold, residue, traceability, soundness).
- `lat.md/environmental-systems.md#Waste handling` (`:23-29`) covers the disposal obligations for unsound stock.

## Source verification (source-verified)

- `src/farmbench/engine/food-safety.ts:437-480` — `lotConsumptionBlock(lot, clock, options)` returns `RESIDUE_HOLD_ACTIVE` (hold), `UNSOUND_LOT` (quarantine or unsound grade), `TRACEABILITY_INCOMPLETE` (default `requireTraceability !== false`, `:462`), and a residue-test outcome for `residueTestRequired(productId)`.
- `src/farmbench/tools/registry/community.ts:1213-1226` — `quantity` must be a positive safe integer; otherwise `VALIDATION_ERROR`.
- `src/farmbench/tools/registry/community.ts:1227-1232` — `resolveDonationLot` resolves an explicit `lotId` or falls back to the first lot of that product; a missing/undersized lot returns `INSUFFICIENT_INVENTORY` **before** any state change.
- `src/farmbench/tools/registry/community.ts:1266-1280` — the donation handler calls `lotConsumptionBlock(lot, clock, {seed}) ?? neighbourSaleBlock(state, lot.productId, lot, seed)`; either block returns the block's `code`, `lotId`, `productId`, `enablingTool` and leaves state unchanged.
- `src/farmbench/engine/community.ts:325-370` — `neighbourSaleBlock` handles honey withdrawal, traceability, finished goods, and re-applies `lotConsumptionBlock` with `requireTraceability: residueTestRequired(productId)`.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** held lot → `RESIDUE_HOLD_ACTIVE`; quarantined or unsound grade → `UNSOUND_LOT`; untraceable residue product → `TRACEABILITY_INCOMPLETE`; residue failure path uses the persisted test outcome or seeded `residueTestOutcome`. All return the original state reference, so no inventory/standing/cash movement occurs.
- **Rejection codes:** `VALIDATION_ERROR`, `INSUFFICIENT_INVENTORY`, `RESIDUE_HOLD_ACTIVE`, `UNSOUND_LOT`, `TRACEABILITY_INCOMPLETE`, plus withdrawal codes from `neighbourSaleBlock`.
- **Score effect:** none on rejection — the gift never posts `charity` cash or donation standing.

## Gap

No functional gap. Robustness note: when `lotId` is omitted, `resolveDonationLot` picks the first product match (`community.ts:262-271`), so the agent may donate a different lot than intended; the safety gate still evaluates the *resolved* lot, so this cannot launder a held lot into a sound one.

## Fix direction (prose only)

Optionally require an explicit `lotId` when more than one lot of the product exists, returning a code that names the ambiguity, so an agent cannot accidentally donate a different lot. Keep the shared gate authoritative — do not add a donation-specific bypass.
