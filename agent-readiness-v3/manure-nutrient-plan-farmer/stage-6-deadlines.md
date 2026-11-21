# Stage 6 - Deadlines

## Intended behavior

MMP annual-update deadlines are swept nightly; an unpaid update past the anniversary grace posts a late penalty (10% of the annual fee, capped at $450); large confinements (>=1,000 AU) need a construction review ([compliance-trade#Compliance filings](../../lat.md/compliance-trade.md)). Named symbols: `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `recordConstructionReview`, `CONSTRUCTION_REVIEW_AU_THRESHOLD`.

## What works now (as code)

- `sweepMmpDeadlines` is wired into the Night compliance pass: `src/farmbench/engine/finance/lending-night.ts:15,89`.
- The penalty math is implemented: `MMP_ANNUAL_UPDATE_GRACE_DAYS = 30` (`compliance.ts:464`), `MMP_LATE_PENALTY_PCT = 0.1` (`:467`), `MMP_LATE_PENALTY_CAP_CENTS = 45_000` (`:470`); the sweep loops due years from the filing, applies the grace, computes `min(cap, round(fee * pct))`, posts a balanced `fines`/`cash` debit, emits `NOTICE-MMP-LATE-<year>` / `MMP_ANNUAL_UPDATE_LATE`, and adjusts regulator reputation (`compliance.ts:527-617`).
- Construction review: `CONSTRUCTION_REVIEW_AU_THRESHOLD = 1_000` (`:473`), a one-time `CONSTRUCTION_REVIEW_PENALTY_CENTS = 25_000` (`:476`), the Night check at `:618-656`, and the `record_construction_review` agent tool at `src/farmbench/tools/registry/finance-filings.ts:30-70` that writes the passed marker via `recordConstructionReview` (`:509-519`).

## What is broken / missing now

**The entire deadline stage is dormant on the seed-1 opening (F1).** `sweepMmpDeadlines` returns immediately unless `plan.initialFiledAt` and `plan.anniversaryDayOfCropYear` exist (`compliance.ts:531-537`), and no plan can be filed because the opening is below 500 AU and `file_report mmp` is rejected. The construction-review branch additionally requires `latestCapacity >= 1,000` AU (`:620`), which the fixed 400 AU opening facility never reaches and the herd path cannot buy. No probe could produce an `MMP_ANNUAL_UPDATE_LATE` notice or a construction-review penalty through public tools. These are correct implementations with no reachable trigger.

**Cadence deadlines are absent (F6).** The 4-year P-Index/soil-test updates and anniversary-month timing have no Night sweep or tool enforcement (helpers are uncalled; see Stage 2), so there is no soil-test deadline to miss even if MMP were reachable.

## Exact fixes

1. F1: open the scenario above 500 AU (and optionally provide a >=1,000 AU variant) so both the late-penalty and construction-review branches have a live trigger.
2. Add a regression probe that files an MMP at seed 1, crosses the anniversary, and verifies `MMP_ANNUAL_UPDATE_LATE` plus construction-review penalty fire and are satisfied by `record_construction_review`.
3. F6: wire the P-Index/soil-test cadence helpers into `sweepMmpDeadlines` so overdue cadences also post fees/notices.
