# Findings and fixes - 29

Severity counts: **Critical 0, High 0, Medium 1, Low 1.**

Summary: the anti-mint loop is live. No mint path, no dead settlement seam. Two reporting/UX drifts remain.

## S29-2 - Reported spot price/friction can exceed what was actually paid (Medium)

- **Evidence class:** source-verified.
- **Where:** `sellSpotToolEntries` [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]], call at lines 734-744; reported at 873-877 and 906-908. Cap applied in [[src/farmbench/engine/markets.ts#sellSpotLot]] lines 942-949.
- **Why it matters:** `sell_spot` passes an engine-derived `effectivePrice` but leaves `priceIsStateDerived` at its `false` default, so `sellSpotLot` still applies the 2x-authoritative-quote cap. If the certification premium (9%) plus advice multiplier (<=1%) plus a high standing destination push `effectivePrice` above 2x the elevator quote, settlement silently uses the lower quote while the tool still reports `effectivePriceCentsPerUnit` and computes friction/spread from the higher one. The agent's reconciliation (`effectivePrice * paidQuantity` vs `cashDelta`) then fails, which looks like a mint/loss bug even though cash is correct.
- **Exact fix:** have `sellSpotLot` return the `settlementPriceCents` it actually used and report that as `effectivePriceCentsPerUnit`, and compute `spotSaleFrictionCents` from that returned price rather than `effectivePrice`; alternatively pass `priceIsStateDerived: true` at the `sell_spot` call site (markets-tool-sell-spot.ts:734) since `effectivePrice` is engine-derived, and document that the cap is intentionally lifted. Prefer the first (report truth).
- **Positive regression:** with a high-standing buyer and an active certification, sale reports `effectivePriceCentsPerUnit * paidQuantity - friction == cashDelta`.
- **Negative regression:** a caller-supplied `priceCents` is still rejected with `CALLER_PRICING_IGNORED`, and a sale priced above 2x the quote for a `sample`-grade lot still settles at the quote.

## S29-1 - Price-rejection errors do not name an enabling tool (Low)

- **Evidence class:** source-verified.
- **Where:** [[src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries]] lines 247-259 (`CALLER_PRICING_IGNORED`); [[src/farmbench/tools/livestock/registry-livestock-sales.ts#PRODUCT_PRICE_ARGS]] lines 438-447 (`product price is catalog-controlled`).
- **Why it matters:** an agent that tried a price is told it is ignored but not where the authoritative price comes from, so it must guess between `get_elevator_matrix`, `manage_markets` and observation.
- **Exact fix:** add `enablingTool: 'get_elevator_matrix'` (or `'manage_markets'` for the bid) to the spot rejection data, and `enablingTool: 'get_species_status'` or the livestock quote tool to the livestock rejection.
- **Positive regression:** the rejection payload contains `enablingTool` and that tool returns a positive quote for the lot.
- **Negative regression:** a rejected price still leaves state unchanged (no ledger, inventory or cash mutation).

## Non-finding: suspected dead seam

The prompt suggested `sellSpotLot` may be a pure quote helper bypassed by a caller price. It is not: [[src/farmbench/engine/markets.ts#sellSpotLot]] posts the ledger and consumes inventory, and is called by `sellSpot`, `sell_spot`, `settle_elevator` and finished-good sale. Recorded as a stale premise, not a defect.
