# 02 — Canonical order

**Stage:** trace `CANONICAL_SYSTEM_ORDER`; does it place producer systems
(`agronomy`) before consumer systems (`scheduler`)?

**Status:** Fail — the list puts `scheduler` (index 3) before `agronomy`
(index 4). The documented guarantee ("producer runs before consumer") is not
what the code does, and is not even stated in the docs.

## Source trace

- `src/farmbench/engine/tick.ts:26-43` — `CANONICAL_SYSTEM_ORDER`:

  ```
  clock, climate, events, scheduler, agronomy, livestock, apiary,
  aquaculture, machinery, labor, markets, supplyShocks, competitors,
  finance, scoring, observation
  ```

  `CANONICAL_SYSTEM_ORDER.indexOf('scheduler') === 3`,
  `indexOf('agronomy') === 4` (`probe-01`).
- `src/farmbench/engine/systems.ts:210-232` (`standardSystemNames`) and
  `:232-320` (`createStandardSystems`) build the same order: the scheduler
  system is pushed at `:240`, the agronomy system at `:255`.
- `lat.md/simulation.md#Tick ordering` (line 17) lists the same order
  ("clock through climate, scheduler, agronomy, livestock, markets, finance")
  and states only that a single choke point rejects divergent system sets. It
  does **not** publish a producer-before-consumer contract.
- `lat.md/architecture.md#Rulesets and comparability` (line 43) says the fixed
  set is for comparability; `assertSameSystemSet` enforces the names only.

## What the probe showed

`probes/probe-01-orientation-canonical-order.seed1.out`:

- `canonicalOrder.schedulerIndex = 3`, `agronomyIndex = 4`,
  `producerBeforeConsumer = false`.
- `assembledOrder` from `createStandardSystems` matches the canonical
  subsequence, with `scheduler` before `agronomy`.
- A re-order attempt that swaps the two systems throws
  `"tick systems must follow canonical order; scheduler is out of order"` from
  `validateSystemOrder` (`tick.ts:148`), so the driver actively enforces the
  inverted order.

## What works

- The order is single-sourced and enforced, so the invariant "one order for
  every caller" holds.
- `assertSameSystemSet` would catch a silent drop/add.

## What is broken for an AI agent

The trafficability producer (`agronomy`) and its consumer (`scheduler`) sit in
the wrong relative order. `lat.md/spatial-internals.md` even notes the grid tick
runs "at the tail of the agronomy system after the scheduler" — the inversion is
baked into the design rather than called out as a known trade-off.

## Related ordering tension (do not fix blindly)

`agronomy` also reads `state.workOrders` (weed control at `agronomy.ts:1506`,
`:1725`; spray history at `:809`, `:1651`) which the scheduler advances in the
same tick. So the current order is a deliberate compromise: `scheduler →
agronomy` for work-order completion, and `agronomy → scheduler` would be needed
for trafficability. A single linear order cannot satisfy both without splitting
the producer.

## Fix

Split the producer rather than swapping blindly:

- Move the soil/weather + trafficability settle into a dedicated pre-scheduler
  slot (for example a `fieldConditions` system placed between `events` and
  `scheduler`, or fold it into `climate`), and have `agronomy` keep the crop
  evolution and work-order-dependent steps after `scheduler`.
- If the canonical list changes, update `CANONICAL_SYSTEM_ORDER`,
  `standardSystemNames`, `createStandardSystems`, the pinned list in
  `tests/unit/engine/tick.test.ts:74`, and `lat.md/simulation.md#Tick ordering`
  together, and add a test that asserts
  `indexOf('agronomy')` (or the new producer slot) < `indexOf('scheduler')`.

