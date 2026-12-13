# Input supplier findings and fixes

Ranked Critical / High / Medium / Low. Every finding is source-verified against the current tree; no runtime was executed. Line numbers are from this checkout.

Summary: Critical 0 / High 1 / Medium 0 / Low 3.

## NEW-01

- **Severity: High**
- **Title: place-then-cancel mints input-supplier standing**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/input-market.ts#placeInputOrder` lines 976-994 (`withSupplierSettlementStanding` at placement); `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding` lines 24-53 (`delta = costCents >= 50_000 ? 2 : 1`); `src/farmbench/engine/input-market.ts#cancelInputOrder` lines 419-474 (non-seed refund is the full amount, dock is a flat `-1`, once per order).
- **Why it matters:** an order earns `+1`/`+2` standing immediately, but cancelling a non-seed order refunds all cash and docks only `-1`. For any non-seed order of 50,000 cents or more the cycle is cash-neutral and nets `+1`; repeating it drives the supplier to the 100 cap. At 100 the service-fee multiplier is 0.95 (versus 1.0 neutral) and the availability factor is 1.0 (versus 0.9), so inputs get cheaper and more fillable. INS-02 also spreads the gain to the legacy shared key. `lat.md/community-welfare.md` says the writer is credited once per *settled* order and docked once on cancellation, so the code contradicts the documented contract.
- **Exact fix:** move `withSupplierSettlementStanding` from `placeInputOrder` into `deliverDueInputOrders` (credit from delivered cost, keeping `inputSupplierSettlementKey` as the once-key), or persist the credited delta on the order and dock exactly that delta on cancellation. Prefer delivery-time credit.
- **Positive regression:** place a 60,000-cent fertilizer order and cancel it before delivery; the supplier score is exactly its pre-order value (with delivery-time credit, no credit is ever written).
- **Negative regression:** a delivered order still earns its `+1`/`+2` exactly once, and a cancelled seed order still forfeits its deposit.

## INS-01

- **Severity: Low**
- **Title: no supplier-specific standing view tying band to consequence and next tool**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/observe-views.ts` / `src/farmbench/engine/observe.ts` - no `inputSupplier` view (grep over both files and `tools/registry/*.ts` returns nothing); the generic counterparty list at `observe-views.ts:4736-4747` is spread at `observe.ts:3879`.
- **Why it matters:** the score and band are already disclosed generically (correcting the older claim that the change is invisible), but an agent must cross-reference the generic list with `get_input_market` quotes to learn the service-fee and availability consequence, and nothing names the next tool.
- **Exact fix:** add `inputSupplierStandingView(state)` beside `regulatorStandingView` in `observe-views.ts`, returning `{id, score, band, serviceFeeMultiplier, availabilityFactor, nextEnablingTool: 'order_input'}`, sourced from `getInputSupplierReputationScore`, `reputationServiceFeeMultiplier` and the `inputAvailability` factor.
- **Positive regression:** after a settled order the view shows the updated band, both factors and `order_input`.
- **Negative regression:** with no order history the view shows the neutral band and neutral factors without inventing a delta.

## INS-02

- **Severity: Low**
- **Title: dual-key write double-counts supplier activity**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` lines 405-435 (second `adjustReputation` on `COUNTERPARTY.inputSupplier` at 428-434).
- **Why it matters:** one event moves both `input_supplier:<id>` and the shared legacy `input_supplier` key. The legacy record accumulates every supplier's activity, can reach an extreme band no single relationship earned, and duplicates the movement in `get_reputation`.
- **Exact fix:** write the per-id key only and treat the legacy key as a read-only fallback (`getInputSupplierReputationScore` already falls back at 387-396); mirror only when `supplierId` is undefined.
- **Positive regression:** one order to supplier A moves only `input_supplier:A` by its delta.
- **Negative regression:** reading supplier B still returns the neutral fallback, unaffected by A's activity.

## INS-03

- **Severity: Low**
- **Title: `inputAvailability` takes a 0..1 fraction named `reputation`**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/input-market.ts#inputAvailability` lines 176-183; callers `input-market.ts:687,692` and `market-input-quote.ts:148` pass `supplierScore / 100`.
- **Why it matters:** the parameter is named and documented as the persisted score, but the formula `0.8 + 0.2 * reputation` is only meaningful for a fraction. A future caller passing the raw 50 would silently compute a 10.8x fill factor.
- **Exact fix:** rename the parameter to `standingFraction`, document and validate the 0..1 range (clamp or throw), and update the three call sites.
- **Positive regression:** neutral 50 -> fraction 0.5 -> 0.9 fill factor unchanged.
- **Negative regression:** passing 50 (raw score) is rejected or clamped, not silently multiplied.
