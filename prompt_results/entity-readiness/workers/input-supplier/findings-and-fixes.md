# Input supplier findings and fixes

## INS-01 (Medium -> Low, corrected) - Supplier standing is absent from `buildObservation`

- Severity: **Medium -> Low** (corrected: the score/band is disclosed; only a supplier-specific view is missing)
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/observe-views.ts` (no `inputSupplier`/`input_supplier` view; compare the `regulatorStandingView(state)` call at `:4121`, defined at `src/farmbench/engine/reputation.ts:461-480`)
- Why it matters: a standing change after an order or cancellation is invisible in the observation tail. The agent must know to call `get_reputation` or place another order, which is material agent friction and violates the "observable and recoverable" gate.
- Exact fix: add `inputSupplierStandingView(state)` next to `regulatorStandingView` in `observe-views.ts` returning `{ id, score, band, nextEnablingTool: 'order_input' }`, sourced from `getInputSupplierReputationScore`.
- Positive regression: after a settled order, observation shows the updated supplier band and `order_input` as the next tool.
- Negative regression: with no order history, observation shows the neutral band without inventing a delta.
- **Correction (enhancement pass):** the claim that the change is invisible is wrong. The generic reputation list maps every counterparty record to `{ counterpartyId, score, band }` (`src/farmbench/engine/observe-views.ts:3699-3708`) and is spread into the observation tail (`src/farmbench/engine/observe.ts:3426`), so `input_supplier` and `input_supplier:<id>` score/band changes are visible without `get_reputation`. What is missing is a supplier-specific view exposing the availability/price consequence and the next enabling tool; the proposed view remains a valid improvement. Re-verified: `observe-views.ts:3699-3708,4120-4121`; `observe.ts:3426` (source-verified).

## INS-02 - Dual-key write double-counts supplier activity

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:394`-`400` (`recordInputSupplierStanding`)
- Why it matters: each event adjusts both `input_supplier:<id>` and the legacy `input_supplier` key by the same delta. The global record accumulates activity from every supplier and can reach an extreme band that no single supplier relationship earned; `get_reputation` then shows duplicated movement.
- Exact fix: write the per-id key only, and treat `input_supplier` as a read-only fallback (or mirror only when `supplierId` is undefined).
- Positive regression: one order to supplier A moves only `input_supplier:A` by +1.
- Negative regression: reading supplier B still returns the neutral fallback, unaffected by A's activity.
- Re-verified: `reputation.ts:371-401` mirrors the same delta onto the legacy key with a second `adjustReputation` (source-verified).

## INS-03 - `inputAvailability` takes a 0..1 fraction named `reputation`

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/input-market.ts:176` (`inputAvailability(stock, requested, reputation)`)
- Why it matters: the parameter is named `reputation` and documented as "the persisted score", but the caller passes `supplierScore / 100` (`:687`, `:692`) and the formula `0.8 + 0.2 * reputation` only makes sense for a 0..1 fraction. A future caller passing the 0..100 score would silently produce a 20x-wrong fill factor.
- Exact fix: rename the parameter to `standingFraction`, document the 0..1 contract, and clamp/validate it.
- Positive regression: neutral 50 -> fraction 0.5 -> 0.9 fill factor.
- Negative regression: a caller passing 50 (the raw score) is rejected or clamped, not silently multiplied.
- Re-verified: `input-market.ts:176-183` and callers `:685-693` still pass `supplierScore / 100` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (High) Place-then-cancel mints input-supplier standing for orders at or above 50,000 cents

- **Severity:** High (economically exploitable standing mint)
- **Evidence class:** source-verified
- **Exact location:** `placeInputOrder` credits standing at order placement through `withSupplierSettlementStanding` (`src/farmbench/engine/input-market.ts:976-994`); the delta is `+2` when `costCents >= 50_000`, else `+1` (`src/farmbench/engine/input-supplier-standing.ts:33-39`). `cancelInputOrder` refunds the full prepaid amount for non-seed orders (`input-market.ts:419-422`, `feeCents` is zero unless it is a seed order) and docks a flat `-1` once per order (`input-market.ts:453-474`). Nothing reverses the credited delta.
- **Why it matters:** for any non-seed order of 50,000c or more, place-then-cancel is cash-neutral and leaves a net `+1` standing; repeating it drives the supplier to 100. At 100 the availability factor is `0.8 + 0.2 * 1.0 = 1.0` versus 0.9 at neutral (`input-market.ts:176-183`), and the service-fee multiplier is 0.95 versus 1.0 (`src/farmbench/engine/reputation.ts:127-129`) - about 5% cheaper inputs and more fillable units. The dual-key mirror (INS-02) also lifts the shared legacy `input_supplier` key, spreading the gain to every supplier. The design doc says the writer is "credited once per settled order and docked once on cancellation" (`lat.md/community-welfare.md:45`); the code credits at placement (before delivery) and docks less than it credited.
- **Exact fix:** credit standing only when the order is delivered (move `withSupplierSettlementStanding` into `deliverDueInputOrders`), or persist the credited delta on the order marker and dock exactly that delta on cancellation. Prefer delivery-time credit while keeping `inputSupplierSettlementKey` as the once-key.
- **Regression scenarios:**
  - *Positive:* place a 60,000c fertilizer order and cancel it before delivery; the supplier score returns exactly to its pre-order value (with delivery-time credit, nothing is credited at all).
  - *Negative:* a delivered order still earns its `+1`/`+2` exactly once, and a cancelled seed order still forfeits its deposit.

## Fix assessments (enhancement pass)

- INS-01: Valid as written, but the view should add the consequence and next tool rather than repeat
  the band already in the reputation tail.
- INS-02: Valid as written; before dropping the mirror, confirm no consumer reads the legacy
  `input_supplier` key directly (`getInputSupplierReputationScore` already falls back at
  `reputation.ts:353-362`).
- INS-03: Valid as written; renaming an internal parameter does not change the exported signature
  shape.
- NEW-01: Needs improvement - prefer delivery-time credit and keep `inputSupplierSettlementKey`
  as the once-key; credit from delivered cost on partial fills, and ensure cancellation before
  delivery leaves no credit.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| INS-01 | Corrected (Medium -> Low): generic reputation tail already discloses score/band |
| INS-02 | Confirmed (Low) - `reputation.ts:371-401` |
| INS-03 | Confirmed (Low) - `input-market.ts:176-183,685-693` |
| NEW-01 | New (High) - standing mint via place-then-cancel |

Counts: **confirmed 2 / corrected 1 / invalidated 0 / new 1**. Enhanced totals:
Critical 0 · High 1 · Medium 0 · Low 3. Runtime not re-probed; all dispositions are
source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NONCROP-INS` - Non-crop loss day and total-loss evidence are state-derived. Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`. Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
