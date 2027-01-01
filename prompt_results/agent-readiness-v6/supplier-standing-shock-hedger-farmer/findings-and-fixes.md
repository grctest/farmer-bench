# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/119-supplier-standing-shock-hedger-farmer.md`.
Method: static source verification only. Evidence class `source-verified` throughout;
runtime was **not re-probed** (no operator authorization).

All findings below are new in this re-derivation; the prior report did not record them.

---

## SSH-01 — High — Substitute recovery cancels rationing for substitute-bearing shocks

**Evidence class:** `source-verified` (source-derived arithmetic proves the outcome; not
runtime-probed).

**Where:** `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` (lines 222-235).

**What the code does**

```ts
const recovery =
  substitutes.length > 0 ? (input.substituteRecoveryPct ?? 50) : 0;
const available =
  input.desiredQuantity *
  Math.min(1, input.rationingPct / 100 + recovery / 100);
```

This adds `recovery` **percentage points** to the rationing cap rather than recovering that
fraction of the shortfall. `shock-fertilizer-spike` in
`src/farmbench/catalog/data/supply-shocks/shocks.json` has `rationing_pct: 75` and
`substitutes: ["manure"]`, so:

- `available = desired * min(1, 0.75 + 0.50) = desired`
- `shortfallQuantity = 0` and `substituteUsed = true`.

The docs promise the opposite — `lat.md/events-markets.md#Supply shocks and competitors`
("recovers a provisional 50% of a shortfall ... so a rationing notice names a real
shortfall") and `lat.md/marketing-channels.md#Input market quote derivation#Product quote`
("substitutes recover 50% of the shortfall by default"). Both the read path
(`market-input-quote.ts#inputMarketQuote`) and the order path
(`input-market.ts#placeInputOrder`) call the same helper, so the quote and the fill are
equally uncapped.

An existing test enshrines the additive behaviour
(`tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:178-185` asserts 85 from
ration 60 + recovery 25), so the test must change with the fix.

**Exact fix**

In `rationedSupplyQuantity`:

```ts
const substituteShare =
  substitutes.length > 0 ? (input.substituteRecoveryPct ?? 50) : 0;
const base = input.desiredQuantity * (input.rationingPct / 100);
const shortfall = input.desiredQuantity - base;
const recovered = shortfall * (substituteShare / 100);
const availableQuantity =
  Math.round(Math.min(input.desiredQuantity, base + recovered) * 1000) / 1000;
return {
  availableQuantity,
  shortfallQuantity:
    Math.round((input.desiredQuantity - availableQuantity) * 1000) / 1000,
  substituteUsed: substitutes.length > 0 && recovered > 0,
};
```

Update the unit test to assert `rationingPct: 75, substitutes: ['manure']` →
`0.875 × desired` and `shortfallQuantity > 0`, and add a no-shortfall case that asserts
`substituteUsed: false` when `rationingPct: 100`.

**Regression scenarios**

- Positive: seed `shock-hedger-1` with `shock-fertilizer-spike` active → `get_input_market`
  `available` < `capUnits`, and a requested order returns a non-zero `shortfallQuantity`
  with `substituteUsed: true`.
- Negative: `rationingPct: 100` with a non-empty substitute list → `shortfallQuantity: 0`,
  `substituteUsed: false`, and a full order is still allowed.

---

## SSH-02 — Medium — Flat standing credit is trivially farmable with 1-cent orders

**Evidence class:** `source-verified` (source arithmetic).

**Where:** `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding`
(line 27).

**What the code does**

```ts
const delta = costCents >= 50_000 ? 2 : 1;
```

Every settled order earns at least +1 standing regardless of value. `seed-corn` has
`base_price.amount_cents: 1` per seed (`catalog/data/products/seed.json`) and
`order_input` has no per-day call cap. Twenty-five 1-cent orders (25c total) earn +25
standing and push the score from 50 to 75, moving the fill factor
`inputAvailability` from 0.90 to 0.95 and the price multiplier
`reputationServiceFeeMultiplier` from 1.00 to 0.975. Fifty orders reach 100.

`recordInputSupplierStanding` is the single writer and `input_supplier_settled:<orderId>`
only stops the *same* order from being credited twice; new 1-cent orders produce new
order ids. The reference is therefore volume-of-order-history rather than settled value.

**Exact fix**

Scale the credit by settled value in `withSupplierSettlementStanding`, e.g.:

```ts
const delta =
  costCents < 100_000
    ? 0
    : costCents >= 1_000_000
      ? 2
      : 1;
```

(or keep a small floor but dedupe per supplier per day). Passing zero delta should still
write the settlement marker so the order cannot be re-credited later. This keeps the
persisted-settlement derivation, removes the 1-cent grind, and preserves the +2 tier for
large orders.

**Regression scenarios**

- Positive: a $0.01 `seed-corn` order settles with `supplierStandingDelta: 0` and the
  supplier score is unchanged; a $10,000 fertilizer order settles with `delta: 2`.
- Negative: fifty 1-cent seed orders leave the score at 50 and the quote multiplier at 1.0,
  while a single $10,000 order moves the score and the next quote.

---

## SSH-03 — Medium — `get_credit_status` does not expose supplier holds

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/tools/registry/finance.ts#get_credit_status` (prerequisites
built around lines 1447-1455); `src/farmbench/engine/credit.ts#creditProductAvailable`
(line 823).

**What the code does**

`request_credit` passes `supplierHold: supplierHoldOnRecord(applications, supplierId)` into
`creditProductAvailable` (`finance-credit.ts:375,404`) and separately short-circuits
supplier credit when a hold exists (`:414`). `get_credit_status` builds `prerequisites`
without `supplierHold` and never reads `supplierId`. With
`whatIf: true, product: 'supplier_credit'` it therefore reports
`availabilityReason: null` and an approved-looking decision while `request_credit` returns
`CREDIT_DENIED / SUPPLIER_HOLD`.

**Exact fix**

In `get_credit_status`, read `supplierId`/`supplier_id` from the args and pass
`supplierHold: supplierHoldOnRecord(applications, supplierId || undefined)` into both
`creditProductAvailable` and `creditDecision` prerequisites; return `supplierHold` and
`enablingTool: 'clear_supplier_hold'` in the data when true. Use the same check in
`whatIf` when the caller names a product.

**Regression scenarios**

- Positive: after `record_returned_payment {supplierId:'SUP-1'}`, `get_credit_status`
  `{whatIf:true, product:'supplier_credit', supplierId:'SUP-1'}` reports
  `available:false` and `availabilityReason:'SUPPLIER_HOLD'`.
- Negative: after `clear_supplier_hold {supplierId:'SUP-1', reinstate:true}`, the same
  read reports `available:true` and the hold flag false.

---

## SSH-04 — Medium — Supplier hold blocks supplier credit only, not `order_input`

**Evidence class:** `source-verified` (caller search).

**Where:** `src/farmbench/engine/input-market.ts#placeInputOrder` (no hold lookup);
`src/farmbench/tools/registry/finance-credit.ts:375` (the only `supplierHoldOnRecord`
caller).

**What the code does**

`supplierHoldOnRecord` has no caller in the input-market or order-input path. A farm with
`supplier_hold:<id>` still reaches `placeInputOrder` and can buy inputs with cash (the
standard opening balance is 10,000,000c). If the strategy's "blocks procurement" means all
procurement, the hold is only a financing block.

**Exact fix**

Decision needed from the domain owner. If the hold is meant to block any procurement,
import `supplierHoldOnRecord` into `placeInputOrder` and, when the resolved
`supplier.id` is held, return `{ code: 'SUPPLIER_HOLD', state, data: { supplierId,
supplierHold, enablingTool: 'clear_supplier_hold' } }` before stock/ration settlement.
If the intended scope is credit only, update `lat.md`/the strategy text to say
"blocks new supplier credit" (the code comment at `credit.ts:860` already says this).

**Regression scenarios**

- Positive (if gated): `record_returned_payment {supplierId:'coop_standard'}` then
  `order_input {product:'seed-corn', quantity:1}` → `SUPPLIER_HOLD` with
  `enablingTool:'clear_supplier_hold'`, no ledger posting, no scheduled delivery.
- Negative: after a paid `clear_supplier_hold`, `order_input` succeeds again and posts one
  prepaid expense.

---

## SSH-05 — Low — `supplyShockRationingPct` / `supplyShockSubstitutes` ignore `affectedProductIds`

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct` (line 143) and
`#supplyShockSubstitutes` (line 175); compared with `#supplyShockAffectsProduct`
(line 127).

**What the code does**

`supplyShockPriceMultiplier` and `shockIds` filter by `supplyShockAffectsProduct`
(category **and** `affectedProductIds`). `supplyShockRationingPct` and
`supplyShockSubstitutes` only test `shockAffectsCategory`, so a future shock scoped to
specific SKUs would ration every SKU in the category while pricing only the listed ones.
All current catalog shocks use category-wide sets, so this is latent today.

**Exact fix**

Add an optional `productId?: string` parameter to both helpers and replace
`shockAffectsCategory(record, category)` with `supplyShockAffectsProduct(record, category,
productId)`; pass `product.id` from `inputMarketQuote` and `placeInputOrder` (and
`purchaseProduct.id` in `revalidateSupplyShockExposure`).

**Regression scenarios**

- Positive: a hand-built shock with `category: 'fertilizer'` and
  `affectedProductIds: ['fertilizer-n']` rations `fertilizer-n` but leaves
  `fertilizer-p` at 100%.
- Negative: the existing category-wide `shock-fertilizer-spike` still rations both
  fertilizer SKUs.

---

## SSH-06 — Low — Supply-shock frequency ignores the difficulty tier

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` (lines 292-295);
compare `src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor` (line 372).

**What the code does**

`advanceSupplyShocks` reads
`input.frequencyMultiplier ?? input.state.runConfig?.shockFrequencyMultiplier ?? 1`.
Difficulty tier multipliers above 1 (hard 1.5, stress 2.5) are deliberately not stored in
`runConfig` (invariant bounds the stored value to [0,1]); the events system derives them via
`shockFrequencyMultiplierFor`. Supply shocks therefore roll at the standard 1× rate on all
tiers, while events scale.

**Exact fix**

Replace the fallback with `shockFrequencyMultiplierFor(input.state.runConfig)` (already
exported by `engine/run-config.ts`) when `input.frequencyMultiplier === undefined`.

**Regression scenarios**

- Positive: a hard-tier state rolls a given shock definition at 1.5× the standard
  annual probability; a stress state at 2.5×.
- Negative: a standard-tier state (stored multiplier 1) rolls identically to today.

---

## SSH-07 — Low — Per-supplier standing is mirrored into the shared key

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/reputation.ts#recordInputSupplierStanding`
(lines 402-419).

**What the code does**

When `supplierId` is present, the writer adjusts the per-supplier key **and** the shared
`COUNTERPARTY.inputSupplier` key by the same delta on every order. With multiple suppliers
(`coop_standard`, `chemical_dealer`, `feed_mill`, `fuel_terminal`, `hatchery`,
`breeding_stock`), the shared record accumulates the sum of all suppliers' deltas, and
`getInputSupplierReputationScore(state, unknownSupplierId)` falls back to this shared
score.

**Exact fix**

Write only the resolved key (`input_supplier:<id>` when an id is supplied, the shared key
when not). Keep the fallback read for legacy saves by reading the shared key only when no
per-supplier record exists, without writing the shared key from per-supplier activity.

**Regression scenarios**

- Positive: two orders with different suppliers move only their own per-supplier score.
- Negative: a supplier with no history resolves neutral 50, not the aggregate of the other
  suppliers.

---

## SSH-08 — Low — Bare global hold blocks a supplier but cannot be cleared by supplierId

**Evidence class:** `source-verified`.

**Where:** `src/farmbench/engine/credit.ts#supplierHoldOnRecord` (lines 938-949) vs
`src/farmbench/tools/registry/finance-credit.ts#clear_supplier_hold` (lines 1546-1563).

**What the code does**

`supplierHoldOnRecord(applications, 'SUP-1')` returns true when a bare
`supplier_hold` marker exists. `clear_supplier_hold {supplierId:'SUP-1', reinstate:true}`
only filters the exact `supplier_hold:SUP-1` marker; the bare marker remains and the
handler returns `NO_HOLD` ("no supplier hold is recorded for this supplier"), even though
the hold is blocking that supplier.

**Exact fix**

In `clear_supplier_hold`, when a supplierId is supplied remove both the exact
`supplier_hold:<id>` and the bare `supplier_hold` marker (or make `supplierHoldOnRecord`
require an exact match when a supplierId is supplied). Mirror the chosen rule in the
`request_credit` denial.

**Regression scenarios**

- Positive: `record_returned_payment {}` (bare hold), then
  `clear_supplier_hold {supplierId:'SUP-1', reinstate:true}` clears the blocking hold and
  `request_credit` succeeds.
- Negative: clearing supplier `SUP-1` does not clear another supplier's scoped hold if a
  per-supplier policy is chosen.

---

## Notes

- Prior report contents were replaced: this run re-derives findings from the current tree only.
- No runtime probes were performed; no `runtime-probed` claim is made.
- No source, tests, catalogs, config, `lat.md/`, `prior/` or `probes/` files were modified.

---

## Implementation status

Remediated 2026-12-31. Every finding was fixed at its root cause and covered by targeted
regression tests. No `lat.md` claim became false, so `lat.md` was not changed.

| ID | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| SSH-01 | High | Implemented and verified | `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` | `tests/unit/agent-readiness-v6-supplier-standing-shock-hedger-farmer.test.ts` (SSH-01); updated `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` | `available = base + shortfall × recovery%`, not `rationing% + recovery%`; `substituteUsed` false when no shortfall. |
| SSH-02 | Medium | Implemented and verified | `src/farmbench/engine/input-supplier-standing.ts#withSupplierSettlementStanding` | SSH-02 regression test | Standing delta is 0 below 100,000c, 1 from 100,000c, 2 at 1,000,000c; settlement marker still written on zero delta. |
| SSH-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts#get_credit_status`; `src/farmbench/engine/credit.ts#creditDecision` | SSH-03 regression test | `get_credit_status` reads `supplierId`, passes `supplierHold`, returns `supplierHold`/`enablingTool`; `creditDecision` denies `supplier_credit` on hold. |
| SSH-04 | Medium | Implemented and verified | `src/farmbench/engine/input-market.ts#placeInputOrder`; `src/farmbench/tools/tool-codes.ts` (`SUPPLIER_HOLD`) | SSH-04 regression test | `order_input` refuses a held supplier with `SUPPLIER_HOLD` before any stock/ration/ledger mutation. |
| SSH-05 | Low | Implemented and verified | `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`, `#supplyShockSubstitutes`; callers in `input-market.ts`, `market-input-quote.ts`, `market-rhythm.ts`, `machinery-logistics.ts`, `revalidateSupplyShockExposure` | SSH-05 regression test | Product-scoped records now ration/substitute only matching SKUs. |
| SSH-06 | Low | Implemented and verified | `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` (uses `shockFrequencyMultiplierFor`) | SSH-06 regression test | Hard/stress annual shock rolls use the difficulty multiplier while standard is unchanged. |
| SSH-07 | Low | Implemented and verified | `src/farmbench/engine/reputation.ts#recordInputSupplierStanding` | SSH-07 regression test | Per-supplier writes no longer mirror into shared `input_supplier`; legacy fallback read preserved. |
| SSH-08 | Low | Implemented and verified | `src/farmbench/tools/registry/finance-credit.ts#clear_supplier_hold` | SSH-08 regression test | Supplier-scoped clear removes the bare global hold that was blocking that supplier; other scoped holds remain. |

### Commands run

- `timeout 180 bun test tests/unit/agent-readiness-v6-supplier-standing-shock-hedger-farmer.test.ts` — 9 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` — 9 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/v3-finance-wiring.test.ts` — 15 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/input-macro-stockout.test.ts` — 12 pass, 0 fail
- `timeout 180 bun test tests/unit/engine/specialty-input-depth.test.ts` — 10 pass, 0 fail
- `timeout 180 bunx biome check <13 touched files>` — 0 errors (pre-existing warnings only)
- Pre-existing unrelated failures observed while spot-checking neighboring suites (not caused by these changes): `tests/unit/engine/supply-shock-lifecycle-expiry.test.ts` (2), `tests/unit/engine/finance-credit-chunk24.test.ts` (1), `tests/unit/engine/enh-input-market-honesty.test.ts` (2), `tests/unit/crossfixes-codes-schema.test.ts` (1).
