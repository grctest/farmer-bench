# Aquaculture / fish-pond farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Pond build, work orders, valuation and Night preview are live; lot-bound sale and maturity gating remain open. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) is retained only as **historical** leads. Every claimed gap was re-verified by direct reads against current `src/`; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Build, stock, care, growth and harvest work-order paths reach real handlers; fish sale posts cash once. Two verified defects remain: **F14-04 (Medium)** `sell_fish` ignores the requested `lotId` for lot selection; **F14-07 (Low)** harvest maturity gate is `growthDays > 0`, not the published 120-day window.
- **Economic viability:** **Not verifiable from source alone.** The fish price is catalog-backed/provisional; no fixed-seed 365-day pond margin was measured.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider.

## Scope

Bounded pond cycle only — build, stock, care, grow, harvest, sell fish at the published provisional price. No livestock herds, crops, bees or processing lines except pond prerequisites.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Build | Fully functional by source | [stage-2-build.md](stage-2-build.md) |
| 3 | Stocking and care | Fully functional by source | [stage-3-stocking-and-care.md](stage-3-stocking-and-care.md) |
| 4 | Growth window | Fully functional by source | [stage-4-growth-window.md](stage-4-growth-window.md) |
| 5 | Harvest | Partially functional | [stage-5-harvest.md](stage-5-harvest.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. **F14-04 (Medium)** — `sell_fish` uses `lotId` only for the lien guard, then calls `sellFish(state, quantityLb, clock)`, which consumes fish lots in inventory order; a named lot can be filled from a different lot. **source-verified.**
2. **F14-07 (Low)** — `harvestFishPond:815` gates on `growthDays <= 0`; after one growth day a saleable (grade-discounted) lot is produced instead of `NOT_READY`. **source-verified.**

## Now-fixed / re-verified items

- F14-01 (owned-field gate), F14-02 (work-order codes), F14-03 (auto-booked queued order + activation), F14-05 (catalog-backed provisional fish price), F14-06 (`advance_aquaculture_night` read-only preview) — all **re-verified fixed** in current source. **source-verified.**
- Pond water is drought-bounded via `pondWaterDeliveredL`; a live-input strengthening, not a finding closure. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — F14-04 Medium; F14-07 Low. F14-01/02/03/05/06 resolved; `sellFish` still has no `lotId` argument.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
