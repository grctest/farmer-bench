# Stage 6 — Sale

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`sell_forage` for `hay` or `silage`: lot selection, quantity units, catalog price, tested RFV adjustment, caller-price rejection, lien gate, inventory consumption, and cash posting. `sell_spot` does not handle hay.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`sell_forage`) | one registration, `markets`, `M/A/E` |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `product`, `lotId/inventoryLotId`, `quantity/quantityKg` admitted; no price arg |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | product enum (`hay`/`silage`) checked |
| Handler | `sell_forage` invoke in `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | catalog price + RFV factor; caller price absent |
| Engine mutation | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | lot consumed, cash posted |
| Scheduler / Night caller | none (synchronous sale) | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | quantity safe integer |
| Observation | `manage_forage status` lots | lot/price visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | cash once |

## Positive path

`sell_forage` requires `product === 'hay' | 'silage'`, positive quantity, an existing lot with enough quantity, a released lien, and a catalog base price. Unit price is `catalogPrice × clamp(testedRfv/100, 0.6, 1.2)`; `sellSpotLot` consumes the lot and posts cash once.

## Negative / guard path

`VALIDATION_ERROR` for non-forage product or bad quantity, `INVENTORY_SHORT` for depleted lots, `SALE_REQUIRES_LIEN_RELEASE` with a covenant marker under lien, `NOT_FOUND` if no catalog price. Caller-supplied prices are not admitted by the handler.

## Findings

No stage-specific finding.
