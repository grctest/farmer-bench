# Input supplier findings and fixes

## INS-01 - Supplier standing is absent from `buildObservation`

- Severity: **Medium**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/observe-views.ts` (no `inputSupplier`/`input_supplier` view; compare `regulatorStandingView` at `:4121`)
- Why it matters: a standing change after an order or cancellation is invisible in the observation tail. The agent must know to call `get_reputation` or place another order, which is material agent friction and violates the "observable and recoverable" gate.
- Exact fix: add `inputSupplierStandingView(state)` next to `regulatorStandingView` in `observe-views.ts` returning `{ id, score, band, nextEnablingTool: 'order_input' }`, sourced from `getInputSupplierReputationScore`.
- Positive regression: after a settled order, observation shows the updated supplier band and `order_input` as the next tool.
- Negative regression: with no order history, observation shows the neutral band without inventing a delta.

## INS-02 - Dual-key write double-counts supplier activity

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:394`-`400` (`recordInputSupplierStanding`)
- Why it matters: each event adjusts both `input_supplier:<id>` and the legacy `input_supplier` key by the same delta. The global record accumulates activity from every supplier and can reach an extreme band that no single supplier relationship earned; `get_reputation` then shows duplicated movement.
- Exact fix: write the per-id key only, and treat `input_supplier` as a read-only fallback (or mirror only when `supplierId` is undefined).
- Positive regression: one order to supplier A moves only `input_supplier:A` by +1.
- Negative regression: reading supplier B still returns the neutral fallback, unaffected by A's activity.

## INS-03 - `inputAvailability` takes a 0..1 fraction named `reputation`

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/input-market.ts:176` (`inputAvailability(stock, requested, reputation)`)
- Why it matters: the parameter is named `reputation` and documented as "the persisted score", but the caller passes `supplierScore / 100` (`:687`, `:692`) and the formula `0.8 + 0.2 * reputation` only makes sense for a 0..1 fraction. A future caller passing the 0..100 score would silently produce a 20x-wrong fill factor.
- Exact fix: rename the parameter to `standingFraction`, document the 0..1 contract, and clamp/validate it.
- Positive regression: neutral 50 -> fraction 0.5 -> 0.9 fill factor.
- Negative regression: a caller passing 50 (the raw score) is rejected or clamped, not silently multiplied.
