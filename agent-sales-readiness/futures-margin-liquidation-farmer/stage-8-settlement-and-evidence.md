# Stage 8 — Settlement and evidence

The agent needs a fixed-seed 365-day year whose artifacts show margin, P&L and liquidation actually landing in cash/NAV. The engine paths are source-verified and the clock/reference-artifact machinery exists, but **no committed run exercises futures at all**: the scripted driver opens no hedge, the published seed-1/2/3 baseline carries no margin/P&L/liquidation fields, and no profitability floor is enforced. The persona's edge is therefore unproven end-to-end, and the flaky mount prevents a local probe from filling the gap.

## What works

- The clock and scoring infrastructure is deterministic and published: four phases × 365 days (1460 ticks; `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/engine/tick.ts:18-35`), dual-basis NAV (`src/farmbench/engine/scoring.ts#scoreFarmRun`), and a content-hashed committed artifact in `docs/reference/scripted-year-baseline.json`. [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]
- The settlement code paths are live on that clock: initial debit (`registry/markets.ts:1253-1277`), voluntary close (`:1321-1340`), nightly forced liquidation (`market-system.ts:188,758-815`), all posting to the shared ledger with balanced entries (Stage 6). An agent that calls these tools would mutate real cash.
- The baseline artifact records reproducible per-seed results (`profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, each with a `finalHash`), so an audit trail exists for the *scripted* year. [[lat.md/validity-evidence]]

## What is broken or missing for an AI agent

- **No futures scenario or driver.** `src/farmbench/runner/scripted.ts` (819 lines) contains no reference to `buy_futures`, `close_position`, margin, hedge or futures; the scripted year never opens a position, so the baseline cannot evidence margin/P&L/liquidation settlement.
- **Baseline has no futures fields.** `docs/reference/scripted-year-baseline.json` contains only NAV/profit/hash/harvest counts — no `marginCents`, `futuresPnlCents`, or `liquidations` — so the effect of a hedge on cash and NAV is unmeasured.
- **No profitability floor.** All three fixed seeds are `profitable:false`; the README and [[lat.md/agent-readiness]] note that fixed-cost/yield calibration and a profitability floor require external economic data. Even a perfectly run hedge has no published scoring band it can reach.
- **Runtime probe unavailable.** One `--seed 1` import/dispatcher attempt failed with `EIO reading ...` on source files for every available `bun` binary (see folder README / F-10), so no fresh observation of a hedged year can be produced in this environment.

## How to fix

- Add a `futures_hedge_year` deterministic driver/scenario that opens a documented long/short via `buy_futures`, lets the night tick run, exercises both a voluntary `close_position` and a forced liquidation (engine-derived adverse mark), and asserts ledger balance, `finance.cashCents`, margin balance and NAV at each step.
- Extend `docs/reference/scripted-year-baseline.json` (or a sibling `futures-year-baseline.json`) with `marginCents`, realized `futuresPnlCents`, liquidation count and per-bucket NAV deltas; regenerate with `bun run reference:year` once runtime I/O is healthy. [[lat.md/validity#Calibration and performance]]
- Define a published profitability band/floor for the hedged strategy after external economic calibration, and record the artifact evidence in [[lat.md/validity-evidence]].

## Evidence

Source-verified artifact: `docs/reference/scripted-year-baseline.json` (seeds 1/2/3, `profitable:false`, no futures fields); `src/farmbench/runner/scripted.ts` (no futures references); settlement paths at `registry/markets.ts:1183-1355` and `market-system.ts:709-815`; clock/tick at `tick.ts:18-35`. EIO probe attempt documented in folder README and F-10.
