# Findings and fixes — fuel tank / water system

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## FTW-01 (Medium) Water-failure alert points at a tool that cannot run yet

- Evidence class: source-verified.
- Exact symbols: `livestock-tick.ts:438` (message "water_system failed; use
  repair_structure"), `water-operations.ts:275-284` (failure), and
  `machinery-repair.ts:430-469` (`repair_structure` requires a completed loader
  construct order bound to the structure).
- Why it matters: after a failed pump or a 0-condition water system, the
  advertised next tool is `repair_structure`, but that handler refuses with
  `PRECONDITION_FAILED` until the agent starts and activates a `construct`
  work order with a loader. The agent is told the wrong next step, which is
  material friction in a winter/flood recovery.
- Exact fix: in `livestock-tick.ts:438` emit the true chain
  (`start_work_order` construct → `activate_work_order` → `repair_structure`),
  or relax `repair_structure` for utility structures (`fuel_tank`,
  `water_system`) so a direct repair is allowed.
- Positive regression: a failed `water_system` with a completed construct
  order repairs to full condition and clears the failure.
- Negative regression: a failed `water_system` with no construct order is
  refused with `PRECONDITION_FAILED` and the message names the construct
  prerequisite, leaving cash/condition unchanged.

## FTW-02 (Low) Yard capacity gate reads a constant, not the structure

- Evidence class: source-verified.
- Exact symbols: `YARD_TANK_CAPACITY_L` (`machinery.ts:1292`) compared at
  `machinery-logistics.ts:1269`; the `fuel_tank` row capacity is only reported
  at `:1278-1285`.
- Why it matters: two authorities for one capacity. If the structure is
  upgraded, damaged or rebuilt with a different capacity, the gate ignores it.
- Exact fix: read capacity from
  `state.structures.find((s) => s.id === 'fuel_tank')?.capacity ??
  YARD_TANK_CAPACITY_L` in `orderYardFuel`.
- Positive regression: raising the `fuel_tank` capacity row admits a larger
  order.
- Negative regression: an order over the persisted capacity is refused with
  `TANK_CAPACITY`.

## FTW-03 (Low) `STRUCTURES` is not exported

- Evidence class: source-verified.
- Exact symbol: `scenario.ts:119` (`const STRUCTURES`, module-private).
- Why it matters: the cited `scenario.ts#STRUCTURES` source link cannot
  resolve; only `state.structures` is public.
- Exact fix: `export const STRUCTURES` or update the reference to
  `state.structures` / `scenario.ts:780`.
- Positive regression: `lat check` resolves the symbol.
- Negative regression: a stale reference fails the link check.

## FTW-04 (Low) `scheduleFuelDelivery` is module-private

- Evidence class: source-verified.
- Exact symbol: `machinery-logistics.ts:1165`.
- Why it matters: the cited `#scheduleFuelDelivery` is not an exported symbol
  even though it has live callers (`:1039`, `:1296`).
- Exact fix: export it, or cite the handler/`orderYardFuel` instead.
- Positive regression: doc link resolves; negative: link check fails.

## FTW-05 (Low) Delivered-diesel price floor and fee discount

- Evidence class: source-verified.
- Exact symbols: `fuel-pricing.ts:52` (`Math.max(DIESEL_PRICE_CENTS_PER_L,
  dieselCentsPerL)`) and `:53-54` (discount applied to gross including the
  15¢/L fee).
- Why it matters: `dieselQuoteCentsPerL` can return below 120¢/L under a
  market/shock move, but a delivered order is silently priced at ≥120¢/L; the
  bulk tier also discounts the delivery fee, not just the diesel.
- Exact fix: use `dieselCentsPerL` directly (no floor) and apply the tier to
  `litres × dieselCentsPerL` before adding the fee.
- Positive regression: a 110¢/L quote produces a 110+15 delivered base.
- Negative regression: a 1000 L order still receives exactly the 5% tier on
  diesel, not on the fee.

## No High or Critical finding

The two utilities are distinct persisted assets with live pricing, reserve,
freeze, damage, repair, resale and NAV paths. No money mint, state corruption
or core-loop blocker was found in source.
