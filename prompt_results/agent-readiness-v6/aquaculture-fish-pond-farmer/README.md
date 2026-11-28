# Aquaculture/fish-pond farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: All seven pond tools are registered once; build enforces owned-field eligibility, harvest books an active work order with an `activate_work_order` recovery, the fish price resolves from the catalog provisional register, and `advance_aquaculture_night` is a read-only preview while the canonical `aquaculture` tick owns growth. Two defects remain **source-verified**: `sell_fish` accepts `lotId` only for the lien check and consumes lots FIFO (F14-04), and the harvest maturity gate is `growthDays > 0` rather than the published 120-day requirement (F14-07).

Economic viability: **Not verifiable from source alone.** The catalog provisional price and mortality math are source-derived; no fixed-seed pond-cycle margin was measured and no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

A bounded pond enterprise only: build, stock, care, Night growth, work-ordered harvest and fish sale. No other livestock, crop or processing enterprise.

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

1. F14-04 (**Medium**) — `sell_fish` passes `lotId` only to `lienSaleGuard`; `sellFish(state, quantityLb, clock)` filters fish lots and consumes them FIFO, so the requested lot may not be the lot sold.
2. F14-07 (**Low**) — Harvest maturity gate is `status.growthDays > 0`, not the published 120-day `FISH_GROWTH_DAYS`; a one-day-grown pond yields a saleable grade-downgraded lot instead of `NOT_READY`.

## Now-fixed / re-verified fixed items

- **F14-01 — FIXED (re-verified).** `buildFishPond` checks `parcel.tenure !== 'owned'` and returns `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (animal-enterprises.ts:627-630).
- **F14-02 — FIXED (re-verified).** `harvestFishPond` returns `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools; the stale `start_fish_harvest_work_order` string has no current occurrence.
- **F14-03 — FIXED (re-verified).** `harvest_fish_pond` auto-books a `proposed` order and returns `QUEUED` with `activate_work_order`; `harvestFishPond` requires `status === 'active'` and a field match, with a hired-crew check in the handler.
- **F14-05 — FIXED (re-verified).** `fishProvisionalPrice` resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER` (animal-enterprises.ts:79-87) and tags the result `source: 'catalog'`; both harvest valuation and `get_fish_pond_status` call it.
- **F14-06 — FIXED (re-verified).** `advance_aquaculture_night` is phase `'*'`, `readOnly: true`, returns `previewOnly: true` (crop-animal-expansion.ts:701-712); growth is advanced by the canonical `aquaculture` tick system.
- **New live-consumer improvement (commit `d65e9624`, source-verified):** `pondWaterDeliveredL` now bounds an unmetered catchment by drought (`demandL * (1 - droughtSeverity * 0.75)`) instead of returning full demand; this strengthens the growth/health input but does not resolve F14-04 or F14-07.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
