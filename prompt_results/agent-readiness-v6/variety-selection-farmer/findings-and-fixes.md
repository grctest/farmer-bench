# Findings and fixes - variety-selection farmer

Ranked, source-verified against current source. No runtime probe.

Counts: **Critical 0, High 0, Medium 2, Low 3**.

Prior ids (VS-*) were historical hints. VS-02 (plant requires machine_id and operator with no auto-bind) re-derives as **resolved**: the tool description and `bindRunnableCropWorkOrder` both implement explicit-or-auto binding with a queue fallback. VS-01 is partially addressed (field soil class now enters) and is re-filed below.

---

## F-VS-01 - Variety ranking is a partial advisor: only soil class enters, no destination price, no persisted decision (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/observe.ts#get_variety_ranking` (`:1579-1691`), `src/farmbench/engine/varieties.ts#rankVarieties` (`:238-289`), `#rankVarietiesCanonical` (`:330-375`).
- Why: the ranker takes only crop, remaining GDD and frost risk; the tool adds `soilClassYieldMultiplier(field.soilClass)` (`observe.ts:1640-1646`) and nothing else. Compaction, stone load, lime status, water and field history - all persisted and available through `get_field_status` - never reach the ranking, and there is no market/channel argument at all, so the persona's "match field stress and market destination" is done by the agent joining three separate reads. Nothing is persisted to tie a ranking to the variety actually ordered or planted.
- Exact fix: accept the same field-backed stress inputs (or compute `soilGradingQualityFactor` and a water/history factor) inside the ranking and an optional destination channel id that resolves through the existing market quote; stamp the chosen ranking id on the planting work order for audit.
- Positive regression: two fields differing only in compaction/stone rank the same variety differently, and a destination argument changes the order of at least one row.
- Negative regression: with no field and no destination the ranking is byte-identical to today's output and writes no state.

## F-VS-02 - Refuge compliance rests on the caller's own attestation persisted on the seed lot, not measured planted refuge (Medium)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts#refugeOrderGate` (`:1250-1335`), `#persistedRefugeAcres` (`:1206-1243`), attestation write (`:868-873`, `:933-939`); sale re-read `src/farmbench/tools/registry/markets-specialty.ts:307-360`; rule `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` (`:413-428`).
- Why: on the first trait-seed order no persisted refuge identity exists, so the gate accepts the caller's `refugeAcres`/`refugeTotalAcres`, stamps them on the seed lot, and every later check treats that stamp as persisted truth. No field refuge planting is ever measured, so an agent can satisfy the 20% refuge rule by typing two numbers while planting none. Cleanout evidence, by contrast, is derived from machine/bin records and the SKU gate from the product id.
- Exact fix: derive refuge acres from persisted refuge plantings (a refuge crop stand/field record) instead of the seed-lot attestation; keep the attestation only as an echo/ignored argument.
- Positive regression: an order with `refugeAcres=20, refugeTotalAcres=100` but no planted refuge is refused `REFUGE_SHORTFALL`; after planting 20 refuge acres it passes.
- Negative regression: planted refuge below 20% still refuses, and a caller attestation alone never changes the verdict.

## F-VS-03 - The variety stock-out path is unreachable through `order_input` (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/catalog/varieties.ts#varietyOrderAvailability` (`:193-228`), caller `src/farmbench/tools/registry/inputs.ts:232-242`.
- Why: the tool calls it with only `varietyId` and `orderDay`, so `demandIndex` defaults to 0.5 and `availableUnits` to infinity; `available` is then always true (`demand >= 0.95 && orderDay > 120` cannot hold). The `STOCK_OUT` branch (`inputs.ts:236-242`) is dead, and the published sold-out/late-cutoff behavior cannot occur.

- Exact fix: pass a persisted demand/stock signal (or remove the unreachable branch and the `availableUnits` argument until a stock authority exists).
- Positive regression: a hot SKU late in the season returns `STOCK_OUT` with the published note.
- Negative regression: a normal SKU still discounts in the early window and orders.

## F-VS-04 - The supplier-stock state field is read but never written (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts:671-687`; caller `supplierStockUnits` ignored and echoed (`:685-687`).
- Why: `state.extendedSystems?.inputMarket?.stock` is read as the order-level stock position, but no module in `src/` writes `extendedSystems.inputMarket`, so the read always falls back to the category cap. The caller's stock units are deliberately ignored, so order-level stock-outs cannot occur at all.
- Exact fix: either write the stock position from a supplier authority, or drop the dead read and document that only `INPUT_STOCK_CAPS` bounds orders.
- Positive regression: after a supplier stock write, an order above it partial-fills.
- Negative regression: caller `supplierStockUnits` still cannot raise availability and is echoed.

## F-VS-05 - `supplierOrderFill` is exported with no production caller (Low)

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts#supplierOrderFill` (`:145-173`).
- Why: nothing in `src/` calls it; the live order path computes its own cap/rationing. A helper without a live caller is not an implemented loop, and two fill formulas can drift.
- Exact fix: route `placeInputOrder`'s cap/rationing through `supplierOrderFill`, or remove it from the public surface and keep a test-only helper.
- Positive regression: the live fill equals `supplierOrderFill` for the same stock and availability.
- Negative regression: no caller-visible quantity changes when the helper's availability is 100%.

---

## Not filed (checked and cleared)

- VS-02: `plant_field` supports explicit binding, auto-bind and queue with `activate_work_order` (`src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `:269-470`; description `field-work.ts:296-298`).
- Caller `varietyYieldFactor`/`varietyGddTarget`: the yield factor is derived by the planting tool from variety truth, and the GDD target is clamped to ±10% of the catalog (`crop-completion.ts:734-758`).
- Seed lot variety mismatch: refused (`input-market.ts:1339-1388`).
- `savedSeed` trait licence: defaults unlicensed, blocked at planting, recoverable through `relicense_seed` with a posted fine.
