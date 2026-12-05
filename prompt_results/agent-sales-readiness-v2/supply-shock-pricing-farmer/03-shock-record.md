# 03 — Shock record (prompt §3.3)

Question: does `createSupplyShockRecord` produce a real commodity-specific
record with magnitude and duration? **Evidence: source-verified.**

- Symbol: `engine/supply-shocks.ts:21#createSupplyShockRecord` — validates
  clock, draws duration uniformly inside `[min_duration_days,
  max_duration_days]` on the `supply.shocks` stream (`:33-47`), sets
  `expires*`, clamps `severity` to 0..1 (`:58-61`), copies
  `priceMultiplier`/`rationingPct`/`substitutes` from the definition, and
  stamps `affectedProductIds` when supplied.
- Live caller: `advanceSupplyShocks:289-302` (only non-test caller found by
  grep) — builds `affectedProductIds` via
  `productIdsForCategories(products, definition.affected_product_categories)`
  (`supply-shocks.ts:633`), dedupes against still-active records
  (`SS-<year>-<definitionId>` unique ids, `:644`), then
  `revalidateSupplyShockExposure` + notices.
- Persistence/invariants: records live on `state.supplyShocks.records`
  (`engine/state/types.ts:505`); `engine/state/invariants-advanced-systems.ts:951#assertSupplyShocks`
  validates records in the invariant hub; `expireSupplyShocks:96` flips
  status to `expired` and `advanceSupplyShocks` stamps them, so a past
  shortage cannot keep taxing quotes (date-filtered consumers also re-check
  via `activeSupplyShocks:85`).

**Works.** Real, persisted, bounded records with magnitude
(`priceMultiplier`, `severity`) and duration (band-drawn expiry), not a
notice-only stub. Expiry is enforced by both status sweep and date filter in
the main consumers (`placeInputOrder`, diesel quote, input quote).

**Gaps.** (a) "Commodity-specific" is input-specific only: every definition's
`category` is fuel/fertilizer/parts/grid/bridge/broadband
(`shocks.json`) — no output commodity can appear (see 04). (b) The record
stores `affectedProductIds` but most consumers gate on
`record.category === product.category`, which silently drops the
`soil_amendment` and `utility` entries the catalog claims to affect
(F-05-2). (c) `severity` is recorded/clamped but no consumer reads it for
pricing (multiplier comes straight from `price_multiplier`) — severity is
display-only magnitude.
