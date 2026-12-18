# Findings and fixes

## Severity summary

| Severity | Count | Open correctness defects |
|---|---|---|
| Critical | 0 | 0 |
| High | 0 | 0 |
| Medium | 0 | 0 |
| Low / informational | 3 | 0 |

The current source reproduces **no** Critical/High/Medium defect in the five-stage loop. The three Low items below are scope/robustness notes with exact symbol owners and proposed fixes; each is explicitly distinguished from the previously resolved items. All three are **source-verified** (no runtime probe).

---

## LOW-01 — Supplier hold blocks `supplier_credit` financing, not cash `order_input`

**Observation (source-verified).** `engine/credit.ts#creditProductAvailable` blocks only `product === 'supplier_credit'` when `prerequisites.supplierHold === true`, and `tools/registry/finance-credit.ts#request_credit` returns `CREDIT_DENIED` with `reason: 'SUPPLIER_HOLD'` and `enablingTool: 'clear_supplier_hold'`. The `order_input` handler (`tools/registry/inputs.ts#inputsToolEntries`) never calls `supplierHoldOnRecord`; cash orders proceed under a hold. This matches the published tool description ("blocks new supplier credit") and `lat.md/finance.md#Credit and debt`, so it is not a spec violation — it is a mismatch with the prompt's broader phrase "blocks procurement."

**Exact fix (choose by intent).**
- If a hard procurement block is intended: in `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input` invoke), after resolving `supplier`, call `supplierHoldOnRecord(state.programsState?.applications ?? [], supplier.id)` and return `code: 'SUPPLIER_HOLD'` with `data.enablingTool: 'clear_supplier_hold'`; mirror the guard at the engine authority `src/farmbench/engine/input-market.ts#placeInputOrder` so direct engine callers cannot bypass it.
- Otherwise (recommended, no behavior change): keep code and narrow the audit/design wording to "blocks supplier-credit financing."

**Positive regression scenario.** With a `supplier_hold:<id>` marker on record, `request_credit({product:'supplier_credit'})` returns `CREDIT_DENIED`/`SUPPLIER_HOLD`, names `clear_supplier_hold`, and posts no disbursement.

**Negative regression scenario.** `clear_supplier_hold` with no hold returns `NO_HOLD`; with a hold but no reinstatement returns `REINSTATEMENT_REQUIRED`; replaying the identical call is rejected by the dispatcher idempotency key, so a stale filing cannot mint a second clearing.

**Severity rationale:** Low — documented behavior is self-consistent; only a wording/optional-hardening gap.

---

## LOW-02 — Substitution is provisional same-product quantity recovery, not a distinct alternate-product order

**Observation (source-verified).** `engine/supply-shocks.ts#rationedSupplyQuantity` returns `available = desired × min(1, rationingPct/100 + recovery/100)` with `recovery = 50` when substitutes are listed. `placeInputOrder` and `inputMarketQuote` pass the substitute names from `supplyShockSubstitutes` into that helper; the scheduled delivery and resulting inventory lot always use the original `product.id`. No code path creates an inventory lot of the substitute SKU (e.g. `manure`). The bound `min(1, …)` guarantees the delivered quantity never exceeds the requested quantity, so no inventory is minted — but the "alternate product restores the shortfall" phrasing overstates what is settled.

**Exact fix (choose by intent).**
- Recommended (documentation honesty): rename the disclosed field/notes from `substitutes` to `provisionalSubstituteRecovery` in `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` and `src/farmbench/engine/input-market.ts#placeInputOrder`, and state in `lat.md/events-markets.md#Supply shocks and competitors` that the 50% recovery is a same-product quantity allowance, not a separate delivered SKU.
- If a real substitution loop is intended: add a branch in `src/farmbench/engine/input-market.ts#placeInputOrder` that resolves each catalog substitute product and schedules its own `input_delivery` with a bounded quantity, while keeping `available ≤ requested` and charging one ledger posting per lot.

**Positive regression scenario.** Under `shock-fertilizer-spike` (rationing 75%, substitutes `["manure"]`), ordering 100 fertilizer units yields `fulfillable = 100`, `substituteUsed: true`, one ledger posting, and one inventory lot of at most 100 units.

**Negative regression scenario.** Under a rationing shock with `substitutes: []`, 100 requested units yield `availableQuantity = 75` (no recovery) and a `shortfallQuantity` of 25; no substitute lot is created in either branch.

**Severity rationale:** Low — the bound and disclosure are correct; only semantic labeling of the recovery mechanism.

---

## LOW-03 — Standing credited at prepaid placement, flat `-1` dock on cancellation

**Observation (source-verified).** `engine/input-supplier-standing.ts#withSupplierSettlementStanding` writes the `input_supplier_settled:<orderId>` marker and credits `delta = costCents >= 50_000 ? 2 : 1` at **order placement** (the cash is prepaid). `engine/input-market.ts#cancelInputOrder` docks a flat `-1` guarded by `input_supplier_cancelled:<orderId>`. Thus a ≥50,000c order that is placed and then cancelled nets `+1` standing despite no input ever being delivered. This is exactly the published "credited once per settled order and docked once on cancellation" rule, so it is by design; it is noted because the strategy's "standing from settlement history" mental model may expect a full reversal.

**Exact fix.** Persist the credited delta on the marker (e.g. funds key `input_supplier_settled:<orderId>` value = delta) in `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`, and in `src/farmbench/engine/input-market.ts#cancelInputOrder` dock that stored magnitude instead of the literal `-1`; alternatively defer the credit to `src/farmbench/engine/input-market.ts#deliverDueInputOrders` so only delivered orders earn standing.

**Positive regression scenario.** Place a ≥50,000c order (+2) and cancel it: standing returns exactly to its pre-order score, and replaying the cancel does not dock again.

**Negative regression scenario.** Place a small order (+1) and cancel: standing returns to baseline and never drops below it; a second standing credit for the same order id is rejected by the `input_supplier_settled:` marker.

**Severity rationale:** Low — no ledger/NAV imbalance; an economic-intent refinement only.

---

## Resolved since prior audit

No prior folder existed (`prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer/` was empty on first read). The following were reopened in the prompt's implementation notes; each was re-derived from **current** source and is **not** re-reported as open:

| Resolved item (historical lead) | Current source confirmation | Class |
|---|---|---|
| SUP-01: `inputMarketQuote` now applies `inputAvailability` with `supplierScore / 100` and the persisted `inputMarket.stock` cap, matching `placeInputOrder` | `tools/registry/market-input-quote.ts#inputMarketQuote` lines 76–157 compute `supplierScore`, `supplierStandingPriceMultiplier`, `orderStock` capped by `INPUT_STOCK_CAPS`, `stocked = inputAvailability(orderStock, capUnits, supplierScore/100)` and `rationedSupplyQuantity`; `input-market.ts#placeInputOrder` lines 686–740 use the same composition | source-verified |
| `rationedSupplyQuantity` / `supplyShockPriceMultiplier` live | `engine/supply-shocks.ts#rationedSupplyQuantity`, `#supplyShockPriceMultiplier`, with callers in quote, order and revalidation | source-verified |
| `withSupplierSettlementStanding` live | `engine/input-supplier-standing.ts#withSupplierSettlementStanding`, called from `placeInputOrder` for `OK`/`PARTIAL_FILL` | source-verified |
| `getInputSupplierReputationScore` live | `engine/reputation.ts#getInputSupplierReputationScore`, called by quote and order paths | source-verified |
| Hold/clear tools live | `tools/registry/finance-credit.ts#financeCreditToolEntries` (`record_returned_payment`, `clear_supplier_hold`) with `credit.ts#supplierHoldOnRecord` gate | source-verified |
| Shock expiry live | `engine/supply-shocks.ts#supplyShockExpired`, `#expireSupplyShocks`, `#activeSupplyShocks` filtered in quote/order | source-verified |
| Standard-run shocks enabled via `runConfig.shockFrequencyMultiplier` | `engine/systems.ts#catalogSystemOptions` sets `shocksEnabled = true`; `engine/run-config.ts#FALLBACK_SHOCK_MULTIPLIER.standard = 1`; dispatcher wires `catalogSystemOptions` into `createStandardSystems` | source-verified |
| `REPUTATION_TRUSTED_MIN_SCORE`, `lenderStandingTermFactor` present | `engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE = 85`; `engine/credit.ts#lenderStandingTermFactor` used by `finance.ts`/`lending-night.ts` | source-verified |
| "Still open: none reproduced" | Re-derived all five stages from current source; no open correctness defect found | source-verified |

**Re-audit guard:** none of the above is counted as an open finding; LOW-01/02/03 are new, distinct scope notes derived from current source, not regressions of resolved items.
