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
