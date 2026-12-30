# 06 365-day season profit

## Scope

Can an agent actually play a full 365-day season through the public tool surface on the
manure-storage lens, and does the loop settle real cash and NAV?

Docs: `lat.md/environmental-systems.md#Manure storage and valorization`,
`lat.md/scoring.md#NAV and outcomes`,
`lat.md/finance-night.md#Night finance internals`.

Source: `src/farmbench/engine/facade.ts#createRun`,
`src/farmbench/engine/finance-system.ts#createFinanceSystem`,
`src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`,
`src/farmbench/engine/scoring.ts#computeNav`,
`src/farmbench/engine/scoring-nav-helpers.ts#manureFacilityNavValueCents`.

## What the season probe does

`probes/probe-profit.seed1.ts` runs three 365-day arms on seed 1 after `createRun`:

1. `control` — no storage.
2. `storage-export` — register a 2,000 kg pit (2,400 c), sell 500 kg batches at 5 km.
3. `storage-compost` — register a 2,000 kg stockpile (800 c), pile 100 kg when the
   store exceeds 105 kg, turn at >= 7-day intervals, apply the cured windrow to F-001.

To keep a full year tractable the probe advances one finance Night system per day (the
Night composer that runs `advanceManureStorageNight`) and accrues the herd pool at the
catalog per-head rate; every action itself goes through the dispatcher
(`manage_manure`, `sell_bulk_lot`, etc.).

## Result (seed 1, 2026-12-29)

| Arm | Terminal cash (c) | Terminal NAV (c) | Δ cash vs control | Δ NAV vs control |
|---|---|---|---|---|
| control | 9,237,617 | 20,815,675 | — | — |
| storage-export | 9,235,292 | 20,815,606 | -2,325 | -69 |
| storage-compost | 9,035,633 | 20,594,546 | -201,984 | -221,129 |

- Export arm actions: `register` day 1 (-2,400 c), `sell` day 334 (+75 c after 925 c
  freight on a 500 kg catalog sale). It ends with 48 kg still in the pit.
- Compost arm actions: `register` day 1 (-800 c), `pile` day 71, `turn` days 78/85/92,
  `apply` day 132 (-168,000 c), second `pile` day 138, turns 145/152/159. The first
  windrow cured and applied; the second cured by day 198 but the probe's policy stops
  re-applying after the first application.
- The facility's registration is visible in NAV as `manureFacilityNavValueCents`
  (registration cost derated by condition). The export arm's -69 c NAV is the net of
  the 2,400 c facility mark, the +75 c sale, and condition wear.

## Findings

- **The loop is functional end-to-end** — every action settles cash and state, and
  anchors (`register` → fill → `pile`/`sell`/`turn`/`apply` → NAV) all work on the
  public surface.
- **The economics are not profitable at the opening scale** (F-11, F-08): the opening
  layer flock yields ~550 kg/year, one truck load is 22,680 kg, and a 5 km haul costs
  925 c. Compost application adds a flat 4,200 c/acre charge (168,000 c for 40 acres)
  against ~0.05 kg/ha N at efficacy 0.25. On a bare field, both policies lose money.
  This is a calibration outcome, reported not fixed; the mechanics themselves are sound.
- The `storage-compost` run also demonstrates F-05/F-01: the application was charged
  168,000 c and recorded the house-setback violation, and the warm-window winter
  branch that should have fired on snow-covered days never does.

## How to make the lens winnable without changing physics

- Give the status/quote route a `haulQuote` and a `compostValueQuote` so an agent can
  compare freight and amendment cost against nutrient credit before committing.
- Let `apply` return the `efficacyFactor`, `nutrients`, `costCents` and warnings so the
  agent can see the cost of an unsafe window (F-04).
- Fix the snow-cover proxy (F-01) and the house setback on the opening field (F-05) so
  the gates are reachable and lawfully clearable.

## Evidence

- `runtime-probed`: `probes/probe-profit.seed1.ts` →
  `probes/probe-profit.seed1.out` (seed 1; full 365-day window).
- `source-verified`: `advanceManureStorageNight`, `computeNav`,
  `manureFacilityNavValueCents`, `createFinanceSystem`.
