# Stage 3 - Pivot via real tools

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Each pivot is a concrete registered tool, not a generic activation tool:
  - `buy_livestock`: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`
    applies per-species capacity caps and books feed/water reserve.
  - `manage_bees action=establish`:
    `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`,
    catalog-gated by `max_colonies`/`hive_value_cents`, posting a balanced
    apiary/cash entry and a deterministic colony id
    (`lat.md/tool-plumbing.md#Bees and apiary`).
  - `buy_machine`: `src/farmbench/tools/registry/machinery.ts`.
  - `buy_land`: `src/farmbench/tools/registry/leases.ts`, with closing costs
    from `src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents`.
- All are phase-gated and return coded refusals (for example insufficient cash
  with an enabling tool) rather than silent no-ops.

## What is broken or missing

- `buy_land` adds a parcel/field but there is no `land` domain in
  `activeDomains` (active-domains.ts:11-35): the domain set has no row for land,
  so the persona's "land domain appears" cannot be observed. Land is always
  part of `farm`.
- Bee establishment activates `apiary` and `bees` at once, so a per-enterprise
  pivot cannot be attributed to one domain.

## Fix

- Either document that land is part of the always-active `farm` domain, or add
  a `land` row keyed on owned parcels if the dashboard needs it.
