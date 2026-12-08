# Findings and fixes -- variety-selection farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts: 0 Critical, 0 High, 2 Medium, 3 Low.

---

## VS-01 (Medium) -- No persisted ranking decision

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/varieties.ts#rankVarieties`,
  `src/farmbench/engine/varieties.ts#rankVarietiesCanonical`,
  `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_variety_ranking`).
- Why: the ranker returns an ordered list but writes nothing durable, and `rankVarieties`
  accepts no field or market-destination parameter. `get_variety_ranking` only post-scales
  the factor by soil class (`observe.ts:1645`). An agent cannot later reconstruct which
  variety was chosen for a field or why, which weakens observability and repeatability of the
  variety strategy.
- Exact fix: add a persisted per-field/variety decision record (e.g. `field.varietyPlan` with
  `varietyId`, `rankedAtDay`, `expectedYieldFactor`, `marketDestination`) written by a new
  `record_variety_choice` action or as part of `plant_field`, and surface it in
  `get_field_status`.
- Regression scenario (positive): rank a crop with a field, plant the top variety, then read
  `get_field_status` and confirm the plan record names that variety and day.
- Regression scenario (negative): with no plan recorded, `get_field_status` must not
  fabricate a variety choice; an unknown field id must return `UNKNOWN_ID`.
- Re-verified: `varieties.ts:198-238` (`rankVarieties` takes only crop, GDD and frost risk), `observe.ts:1600` (fieldId parsed), `:1645-1651` (soil multiplier post-scales the ranked factor), and no persisted ranking/plan writer exists (`grep varietyPlan|record_variety_choice` over `src/farmbench` -> no matches). Note: the planted variety itself is persisted on the stand (`crop-completion.ts:1102-1106`), so the gap is the ranking rationale and alternatives, not the final planted identity. Source-verified.
- Fix assessment: Valid as written.

---

## VS-02 (Medium) -- Order-side refuge check is caller-attested and non-blocking

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/input-market.ts#placeInputOrder` (call at `:933`),
  `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` (`:328`).
- Why: `placeInputOrder` calls `seedOrderRefugeCheck` with only `refugeAcres`/`refugeTotalAcres`.
  Without `policy`, `state` and `productId`, the strict state-derived branch
  (`input-market.ts:343`) is unreachable, so the check trusts caller numbers. A shortfall
  only appends `NOTICE-REFUGE-*` (`:958`) while the order still schedules and debits cash
  (`:944`-`:975`). Only `plant_field` enforces the strict gate
  (`registry-work-order-planting.ts:1519`).
- Exact fix: in `placeInputOrder`, pass `policy: 'strict'`, `state`, and the seed
  `productId` when the product is trait seed, and refuse the order (no schedule, no debit)
  when the gate returns `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`, mirroring the planting path.
- Regression scenario (positive): order trait seed with sufficient refuge -> order books and
  `refugeCompliant: true`.
- Regression scenario (negative): order trait seed with insufficient refuge -> order is
  refused, no cash debit, no scheduled delivery, and the rejection names `enablingTool`.
- Correction (enhancement pass, scope): the order path is **not** unguarded. `refugeOrderGate(state, orderedProduct.id, ...)` already runs at `inputs.ts:327-344` and again at `input-market.ts:634-652`, and both refuse on `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`; the claim that only `plant_field` enforces the strict gate is wrong. The surviving hole is narrower: a variety order encodes the product id as `<base>::<variety>` (`inputs.ts:248-250`, `catalog/varieties.ts:73-81`), and `isApprovedSeedSku` normalizes only the `corn_early` alias (`specialty-contracts.ts:597-612`), so `refugeRequirementForSeedProduct` (`input-market.ts:1164-1203`) returns undefined and the refuge requirement is skipped for variety-encoded SKUs. Planting still checks the base id `seed-<cropId>` (`registry-work-order-planting.ts:418`), so non-compliant seed is caught at planting, not at order time. Source-verified.
- Improved fix: normalize the variety suffix before approved-SKU matching in `isApprovedSeedSku` (strip `::<variety>`, as already done for `corn_early`) or pass the base `seed-<cropId>` id to both order gates; separately, pass `policy: 'strict'`, `state` and `productId` at `input-market.ts:933` so the redundant advisory branch can never diverge. Regression: variety-encoded trait-seed order with insufficient refuge is refused at order time with no cash debit; a base-SKU order keeps its current blocking behaviour; sufficient refuge still books.

---

## VS-03 (Low) -- Duplicate registry order key

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observe.ts` -- `get_owner_status` (`order: 71`,
  `:1700`) and `get_market_offers` (`order: 71`, `:1715`).
- Why: two entries share `order: 71`. Ordering is used for stable presentation; a duplicate
  is localized schema/presentation drift and can make tool ordering non-deterministic if the
  sort is not stable.
- Exact fix: assign a unique order (e.g. move `get_market_offers` to 72 and shift following
  entries) or document that order ties are broken by name.
- Regression scenario (positive): registry export sorted by order then name is stable.
- Regression scenario (negative): a duplicate order key is rejected by a registry lint.
- Re-verified: `observe.ts:1698` (`get_owner_status`, order 71) and `:1715` (`get_market_offers`, order 71). Source-verified.
- Fix assessment: Valid as written.

---

## VS-04 (Low) -- Stale implementation note: VS-02 auto-bind

- Evidence class: source-verified (current code), historical (prior note).
- File/symbol: `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`
  (`:2505`-`:2515`), `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`.
- Why: the prior note said `plant_field` requires `machine_id` and `operator` with no
  auto-bind fallback. Current source calls `bindRunnableCropWorkOrder` when both are omitted,
  binding a free capable pair or queueing. The note is stale.
- Exact fix: update the audit note / doc to record that auto-bind exists and that supplying
  only one of machine/operator is refused.
- Regression scenario (positive): `plant_field` with neither machine nor operator binds or
  queues, never leaves a charged `proposed` order.
- Regression scenario (negative): `plant_field` with only `machine_id` returns
  `VALIDATION_ERROR` naming `operator`.
- Re-verified: `registry-work-orders.ts:2505-2515` (both omitted -> `bindRunnableCropWorkOrder`), `:2516-2539` (one supplied -> `VALIDATION_ERROR`). Source-verified.
- Fix assessment: Valid as written (documentation-only).

---

## VS-05 (Low) -- Catalog SKU lead time is advisory only

- Evidence class: source-verified.
- File/symbol: `src/farmbench/catalog/varieties.ts#varietyOrderAvailability` (`leadDays`,
  `:210`), `src/farmbench/tools/registry/inputs.ts`.
- Why: `varietyOrderAvailability` computes an early-order `leadDays` and `discountPct`, but
  only `discountPct` is consumed (`inputs.ts:258`); `leadDays` is never used to schedule the
  delivery, which is driven by `supplier.delivery` (`input-market.ts:654`). The published SKU
  lead time does not affect `pendingInputs`.
- Exact fix: either consume `leadDays` when computing the delivery ETA for seed SKUs, or
  remove it from the readout so the tool does not advertise a lead time it does not honor.
- Regression scenario (positive): ordering a seed SKU in the early window schedules delivery
  at the SKU lead time.
- Regression scenario (negative): a late-window SKU must not claim the early discount.
- Re-verified: `catalog/varieties.ts:210,217` (leadDays computed/returned), `inputs.ts:258` (only `discountPct` consumed), `input-market.ts:654-659` (delivery ETA from `supplier.delivery`); `leadDays` has no variety caller elsewhere. Source-verified.
- Fix assessment: Valid as written; the readout-removal option avoids changing delivery timing for existing runs.

---

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
| --- | --- | --- | --- |
| VS-01 | Medium | Confirmed (gap = ranking rationale; planted variety is persisted) | `varieties.ts:198-238`; `observe.ts:1600,1645-1651`; `crop-completion.ts:1102-1106` |
| VS-02 | Medium | Corrected (scope/mechanism, severity unchanged) | `inputs.ts:327-344`; `input-market.ts:634-652`, `:933`, `:1164-1203`; `specialty-contracts.ts:597-612`; `registry-work-order-planting.ts:418,1519-1561` |
| VS-03 | Low | Confirmed | `observe.ts:1698,1715` |
| VS-04 | Low | Confirmed | `registry-work-orders.ts:2505-2539` |
| VS-05 | Low | Confirmed | `catalog/varieties.ts:210`; `inputs.ts:258`; `input-market.ts:654-659` |

Counts: confirmed 4, corrected 1, invalidated 0, new 0. Runtime not re-probed; every disposition is source-verified.
