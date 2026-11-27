# Aquaculture/fish-pond farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support: All seven pond tools are registered once; build now enforces owned-field eligibility, harvest books an active work order with an `activate_work_order` recovery, the fish price is catalog-backed, and `advance_aquaculture_night` is a read-only preview while the canonical aquaculture tick owns growth. One defect remains: `sell_fish` accepts a `lotId` only for the lien check and consumes fish lots FIFO, so the requested lot may not be the lot sold.

Economic viability: Not verifiable from source alone. The catalog provisional price and mortality math are source-derived; no fixed-seed pond-cycle margin was measured and no runtime probe was run.

## Persona parameters and evidence policy

- Seed: --seed 1 (persona parameter recorded; dispatcher run NOT executed)
- Ruleset: standard; livestock detail: herd; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. Nothing is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

A bounded pond enterprise only: build, stock, care, night growth, work-ordered harvest and fish sale. No other livestock, crop or processing enterprise.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Build | Fully functional by source | [stage-2-build.md](stage-2-build.md) |
| 3 | Stocking and care | Fully functional by source | [stage-3-stocking-and-care.md](stage-3-stocking-and-care.md) |
| 4 | Growth window | Fully functional by source | [stage-4-growth-window.md](stage-4-growth-window.md) |
| 5 | Harvest | Partially functional | [stage-5-harvest.md](stage-5-harvest.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. F14-04 (**Medium**) — `sell_fish` accepts `lotId` but uses it only for `lienSaleGuard`; it calls `sellFish(state, quantityLb, clock)`, which filters fish lots and consumes them in inventory or
2. F14-07 (**Low**) — The harvest maturity gate is `status.growthDays > 0`, not the published 120-day `FISH_GROWTH_DAYS` requirement; a pond harvested after one growth day yields a saleable lo

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
