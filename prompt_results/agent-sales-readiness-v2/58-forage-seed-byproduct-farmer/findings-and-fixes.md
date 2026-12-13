# Findings and fixes - forage-seed-byproduct farmer (prompt 58)

Severity: high = value flow unreachable/wrong; medium = reachable but misleading; low = polish/consistency. Source-only run; runtime not re-probed.

Counts: **0 high, 1 medium, 3 low, 1 informational.**

## Medium

### F1 - `sell_forage_byproduct` opportunity advertises sales the tool cannot settle

- Evidence: `src/farmbench/engine/profit-opportunities.ts:363-366` maps the hint to `tool: 'sell_forage'` and `:647-660` shows it when inventory has a `SEED-`/`BYPRODUCT-` lot or a seed lot; `sell_forage` (`tools/registry/markets.ts:688-710`) accepts only `hay`/`silage`, and `byproductSaleGate` (`engine/diversified-enterprises.ts:304-320`) refuses seed lots with `enablingTool: order_input`.
- Impact: an agent holding seed or a byproduct is told to call a tool that returns `VALIDATION_ERROR` (wrong product) or `NOT_SELLABLE`; no outlet is named.
- Fix: split the hint - keep `sell_forage` for hay/silage, and point seed lots at `order_input` recovery plus the real byproduct outlet (`sell_product`, `settle_specialty_contract`, `sell_bulk_lot`) in the opportunity payload.

## Low

### F2 - `sell_forage` does not reconcile the forage lot synchronously

- Evidence: `sell_forage` consumes `state.inventory` via `sellSpotLot` (`markets.ts:846-860`) without a `withForage` update; `advanceForageNight` reconciles `trackedKg = min(lot.quantityKg, held.quantity)` later (`forage.ts:704-740`).
- Impact: stored-kg, combustion risk and the forage status stay stale until the next Night after a sale.
- Fix: decrement the linked `ForageLotRecord.quantityKg`/`depleted` in the sale handler (or make the read derive from the held lot).

### F3 - RFV result is not surfaced in the observation

- Evidence: the `forage` block (`observe.ts:531-548`) has storage bands and cut window but no lot list; `testedRfv` is only returned by `manage_forage` status (`registry-work-order-forage.ts:310`).
- Impact: an agent cannot see which lots are tested or their RFV before choosing a sale.
- Fix: add bounded lot rows (`lotId`, `inventoryLotId`, `quantityKg`, `storageId`, `testedRfv`) to the forage block.

### F4 - `sell_forage` silently ignores caller price keys

- Evidence: `markets.ts:866-876` echoes `ignoredArgs` for `FINISHED_GOOD_PRICE_ARGS`, `IGNORED_SALE_PRICE_ARGS`, `grade`.
- Impact: no value leak, but a caller gets `OK` with an ignored price rather than a validation error.
- Fix: closed argument schema or `VALIDATION_ERROR` for price/grade keys.

## Informational

- **F5 - Seed has no revenue path by design.** `byproductSaleGate` refuses seed at every outlet with `enablingTool: order_input`, and `seedOrderDepositCents` (`input-market.ts:314`) is a readout of the forfeitable deposit, not an extra charge. This is correct behavior, recorded because the prompt's lens expects it.
