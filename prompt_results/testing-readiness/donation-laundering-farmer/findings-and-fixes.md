# Findings and fixes - donation-laundering farmer

Ranked by severity. One High, one Low.

## F-26-01 - High - Donation boundary omits the herd treatment-withdrawal probe used by sale outlets

- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/community.ts` lines 1467-1470 (`lotConsumptionBlock(lot, state.clock, {seed})` with no `withdrawalActive`) and `src/farmbench/engine/community.ts#donationOutletDecision` lines 290-292 (`sharedOutletLotBlock(lot, clock, 'donation', {seed})` with no `withdrawalActive`). Sale paths resolve the probe: `src/farmbench/tools/registry/markets.ts` line 1063 and `src/farmbench/engine/livestock-sale-gate.ts` line 203 (`lotWithdrawalProbe(...)`).
- **Why:** `lotConsumptionBlock` deliberately takes per-lot withdrawal truth from the caller (`food-safety.ts` lines 898-905) because a lot cannot see herd treatments. With no probe, `residueTestOutcome` prices withdrawal at 0 instead of 0.65 (`food-safety.ts` 241-243, 273-275). A milk/egg/meat lot from a herd under active antibiotic treatment therefore passes the donation gate (no lot hold stamp exists for these products; only honey stamps `lotHoldUntilTick`), exits through a human-consumption channel and earns standing. `lat.md/compliance-trade.md` states the shared `lotConsumptionBlock` gate is reused by the food-bank outlet "so a held or unsound lot cannot be laundered through a gift" - a withdrawal-active lot is unsound.
- **Exact fix:** in both call sites compute `const probe = lotWithdrawalProbe(state.livestock, lot, state.clock.ticks, state.inventory);` and pass `...(probe.lineageComplete ? {withdrawalActive: probe.withdrawalActive} : {})` into `lotConsumptionBlock`/`sharedOutletLotBlock`. When `probe.withdrawalActive` is true, return `{ code: 'WITHDRAWAL_ACTIVE', enablingTool: 'wait for source herd withdrawal to end' }` before any cap consumption or standing write. Optionally thread the probe into `neighbourSaleBlock`'s lot branch too so both gates agree.
- **Positive regression:** dairy herd with an active treatment withdrawal and a fresh milk lot: `donate` refuses with `WITHDRAWAL_ACTIVE`, inventory unchanged, no receipt, no standing.
- **Negative regression:** same lot after the withdrawal lapses, or from an untreated herd: donation settles `OK` within the cap, and the NAV standing bucket stays neutral.

## F-26-02 - Low - Explicit `lotId` is not checked against the named product

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/community.ts#resolveDonationLot` lines 303-318 (explicit id returns the lot verbatim) and `src/farmbench/tools/registry/community.ts` lines 1418-1423 (only quantity is checked). `neighbourSaleBlock` then reads the caller's `productId` for its honey branch (`community.ts` 383-396).
- **Why:** `donate {product: 'corn', lotId: <honey lot>}` donates the honey lot while the response and receipt say `corn`. The lot-level safety gate still reads the real lot, but the product-labelled honey withdrawal gate is skipped and the receipt is misleading for audit and for the NAV neutralizer record.
- **Exact fix:** after resolving the lot, `if (lot.productId !== productId) return { state, code: 'VALIDATION_ERROR', data: { productId, lotId: lot.id, reason: 'lot does not match the named product' } }` (or a dedicated `PRODUCT_MISMATCH` code registered in `tools/tool-codes.ts`). Pass `lot.productId` to `neighbourSaleBlock` instead of the caller label.
- **Positive regression:** mismatched product/lot call is refused with no state change.
- **Negative regression:** matching product/lot donates normally and records the correct `productId`.
