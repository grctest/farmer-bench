# Phase clock and Night settlement

Combined summary of [01-phase-clock-and-tick-order.md](01-phase-clock-and-tick-order.md), [02-night-settlement.md](02-night-settlement.md) and [03-upkeep-debt.md](03-upkeep-debt.md).

## What was confirmed

- The no-op path advances the same 4-phase/365-day clock and canonical system set as active runs. The manual seed-1 probe committed 1,304 ticks over 326 full days with all four phases present; the full-year mechanics probe stopped early because the farm became bankrupt at day 327 (`persistent_negative_cash`).
- `end_phase` from evening advances two ticks (evening→night and night→morning) internally, but `advanceInteractivePhase` calls `advanceSessionPhase` twice, so the Night tick is committed individually. A wired session produced snapshots at ticks 0,1,2,3,4 with phases morning, afternoon, evening, night, morning.
- `runTick` enforces `CANONICAL_SYSTEM_ORDER` and the exact `standardSystemNames` set; no order or set divergence was observed.
- Night finance runs the documented fixed-order composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`) and posts once-keyed obligations. The 365-day probe had 1,065 postings and 0 duplicate once keys. The default no-op opening has no insurance, payroll or tax seam, so those passes are not exercised.
- Daily `Upkeep reserve` posts every Night; deferred upkeep only accrues after an explicit `defer_upkeep` (a pure no-op never creates a deferred item). The deferred-accrual math and annual cap work on a targeted probe, but the published `v6.upkeep` summary misclassifies deferred rows and the published `assetHaircutPct` is not applied to NAV.

## Verdict

Phase clock and tick order: **pass**. Night settlement wiring and once-only posting: **pass on the exercised obligations**. Upkeep debt: mechanics pass on a targeted probe, with two observation/valuation defects documented in [findings-and-fixes.md](findings-and-fixes.md).

