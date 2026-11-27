# Seasonal price path farmer — agent sales readiness index

Overall verdict: **Partially functional**. Technical support: core price path, wiring and settlement source-verified; calibration constants unregistered. Economics: not verifiable — no `--seed 1` dispatcher probe.

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run.

## Stage documents

- [Stage 1: Orientation](stage-1-orientation.md)
- [Stage 2: Seeded daily path](stage-2-seeded-daily-path.md)
- [Stage 3: Seasonal factor](stage-3-seasonal-factor.md)
- [Stage 4: Price profile state](stage-4-price-profile-state.md)
- [Stage 5: Market system wiring](stage-5-market-system-wiring.md)
- [Stage 6: Timing decision](stage-6-timing-decision.md)
- [Stage 7: Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8: Settlement and evidence](stage-8-settlement-and-evidence.md)

## Ranked findings

- **Medium S1-01** — Volatility, mean reversion and pulse constants are unregistered code literals
- **Low S1-02** — Stale suspicion: base prices are hard-coded in the default run
- **Low S1-03** — Price observation exposes only the current close, not the deterministic forward path

See [findings-and-fixes.md](findings-and-fixes.md).
