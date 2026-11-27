# Report-day announcement farmer — agent sales readiness index

Overall verdict: **Partially functional**. Technical support: rhythm, nightly caller and settlement source-verified; opt-in contract drift. Economics: not verifiable — no `--seed 1` dispatcher probe.

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run.

## Stage documents

- [Stage 1: Orientation](stage-1-orientation.md)
- [Stage 2: Rhythm enabling](stage-2-rhythm-enabling.md)
- [Stage 3: Report schedule](stage-3-report-schedule.md)
- [Stage 4: Bounded step](stage-4-bounded-step.md)
- [Stage 5: Nightly advance](stage-5-nightly-advance.md)
- [Stage 6: Finance path](stage-6-finance-path.md)
- [Stage 7: Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8: Settlement and evidence](stage-8-settlement-and-evidence.md)

## Ranked findings

- **Medium RPT-01** — Runner silently opts every dispatcher run into market rhythm
- **Low RPT-02** — Report step is written only to `pricesCents`, not to `basePricesCents`
- **Low RPT-03** — `get_market_prices` does not surface upcoming report days

See [findings-and-fixes.md](findings-and-fixes.md).
