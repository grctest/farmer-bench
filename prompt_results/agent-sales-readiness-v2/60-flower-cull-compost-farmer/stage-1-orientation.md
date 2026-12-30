# Stage 1 — Orientation

## Scope

Do `buildObservation` and lot reads expose cut-flower lots, their grades, cull counts,
compost windrows, waste duties and the food-safety blocks before any routing decision?

## Status

**Advisory-only / partial visibility.** Lot reads and the enterprise summary expose
grades and cull counts; the observation's sale quote is misleading, and waste/food-safety
blocks are not in `buildObservation` at all.

## Probe

- Seed: `--seed 1` (`createRun({ seed: '1' })`, public dispatcher `invokeTool`).
- Commands:
  - `bun /tmp/obs_probe.ts`
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts`
- Observed (seed 1):
  - `get_inventory` returns the cull lot with `grade: "cull"` and the full
    `storageQuality.flowerQuality` snapshot (raw `items` pagination).
  - `buildObservation` exposes `flowerEnterprise.byCrop[0]` with `bunchesOnHand: 100`,
    `cullBunches: 100`, `cullSharePct: 100`, `gradeLadder` including `cull: 65%`, and
    `enablingTools: ["manage_storage action=hold_flowers","sell_direct"]`.
  - `buildObservation.manureReadiness.windrows` exists (empty in the probe).
  - **Missing:** no `waste` key and no food-safety block key in `buildObservation`
    (`hasWasteKey: false`, `hasFoodSafetyKey: false`). Waste is only reachable through
    `get_waste_status`; cull flower blocks through the sale failure.
  - **Misleading:** for the cull lot, `buildObservation.sales.saleableLots` reports
    `sellable: true`, `grade: "cull"`, `flowerGrade: "cull"`,
    `netQuoteCentsPerUnit: 227`, `spotQuoteCentsPerUnit: 650`, and
    `enablingTool: "sell_spot"` — while `sell_spot` rejects bunches with
    `NON_BUSHEL_LOT` and `sell_direct` → `flower_cull` rejects with `UNSOUND_LOT`.
  - The sales slice is char-budget trimmed (`boundSalesSlices`); with the 4 opening
    inventory lots plus a 5th flower lot, only 1 row was returned, and with a later-id
    lot the cull lot was omitted entirely.
- No ledger delta from read-only probes.

## Source symbols inspected

- `src/farmbench/engine/observe.ts#buildObservation` (line 5582)
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1578)
- `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices` (line 165)
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation` (line 944)
- `src/farmbench/engine/observe.ts#manureReadinessObservation` (line 5410)
- `src/farmbench/tools/registry/observe.ts#get_inventory` (line 478)
- `src/farmbench/engine/manure-storage.ts#COMPOST_TURNS_REQUIRED` / `COMPOST_CURE_DAYS`
- `lat.md/flowers.md#Ornamental flower enterprise#Quality, storage, and postharvest`

## What works

- Cut-flower lots, grades, cull counts and the florist grade ladder are visible before a
  routing decision.
- Compost windrows are surfaced through `manureReadiness` and `manage_manure action=status`.

## What is broken / missing

- `sales.saleableLots` advertises a cull lot as `sellable: true` with a 227 c quote and
  the wrong enabling tool (`sell_spot`); no field says the lot is condemned or how to
  dispose/compost it (F7).
- No waste-duty state and no food-safety lot block in `buildObservation`; an agent must
  fail a sale to discover the block (F3, F7).
- Char-budget trimming can omit the cull lot from `sales.saleableLots` entirely.

## Fix

Publish a flower-specific disposition readout (cull share, block reason, compost/waste
enabling tool), include waste duties and `lotGradeHoldQuarantineBlock` output in
`buildObservation`, and do not report `sellable: true` or `enablingTool: "sell_spot"` for
a lot the dispatcher refuses.
