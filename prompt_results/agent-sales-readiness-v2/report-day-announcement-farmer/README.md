# Report-day announcement farmer - agent sales-readiness audit

**Lens:** four fixed report days with bounded price steps should give the agent a tradable announcement effect.
**Persona:** an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the public tool surface, watching the report calendar and selling just after a favorable announcement.
**Codebase:** `/workspace/farmer-bench`.

**Verdict: READY-WITH-GAPS.**

The report chain is real and wired end to end: four fixed report days (`MARKET_REPORTS`), a seeded bounded step (`reportStepBps`), a live Night caller (`advanceMarketRhythmNight` from `createFinanceSystem`), a persisted applied-report ledger, stable inbox notices, and post-report prices that the `sell_spot` engine quote actually reads. The gaps are that the announcement is thin as a *trading edge*:

1. Settlement pays `min(book value, market quote)` for ordinary lots, and harvest book value comes from the static catalog base - so a favorable report can raise proceeds at most to book, while a bearish one cuts below it (F1).
2. The day-210 livestock-on-feed report reprices `cattle`/`hog` keys no live outlet consumes (F2).
3. On the prompt's example seed, all four reports are bearish (-30/-34/-83/-91 bps), so the persona has no favorable announcement to trade and the rational play is to sell before report days (F12).
4. The `appliedReports` invariant caps at six years, so a supported multi-year CLI run crashes in year 7 (F3).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `manage_markets action=calendar` lists all four report days; `get_input_market` shows `nextReport`; 7-day alerts name no enabling tool. |
| 2 | Rhythm enabling | [02-rhythm-enabling.md](02-rhythm-enabling.md) | `enable` calls `enableMarketRhythm`, but `createSession` pre-stamps every session, so `enable` is a no-op for agents; raw `createRun` runs still lose the effect. |
| 3 | Report schedule | [03-report-schedule.md](03-report-schedule.md) | Exactly four fixed days (90/190/210/250) with bands 90/120/180/140 bps; the livestock report has no settlement consumer. |
| 4 | Bounded step | [04-bounded-step.md](04-bounded-step.md) | `reportStepBps` is a bounded `markets.report` draw; seed 1 gives -30/-34/-83/-91 bps; the draw repeats every year (no year index). |
| 5 | Nightly advance | [05-nightly-advance.md](05-nightly-advance.md) | `advanceMarketRhythmNight` runs every Night from `createFinanceSystem`; markers make replay a no-op; six-year cap bug; unread `appliedReportBps`. |
| 6 | Finance path | [06-finance-path.md](06-finance-path.md) | The finance pass reprices but posts no cash or receivable; cash arrives only at a later sale, capped by book value. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | `sell_spot` rejects caller price math (`CALLER_PRICING_IGNORED`); settlement uses the engine quote. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash is the only landing zone; NAV, receivables and buyer standing do not move with the report; the persona-named lens is a static price proxy. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list (F1-F17) and file/symbol-level fixes.

## Evidence labels

- **source-verified** - read in this checkout (`lat.md` docs and `src/`), with the live-caller chain named.
- **fixed-seed probe** - one pure-function `bun -e` call of `reportStepBps` with seed `'1'`; no simulation, no test suite.
- **not-run** - a full 365-day x 1,460-tick replay was deliberately not executed: the operator forbids the test suite for compute reasons. The long path is traced through its live-caller chain instead.

## Reading order

Start with [03-report-schedule.md](03-report-schedule.md) and [05-nightly-advance.md](05-nightly-advance.md) for the mechanic; read [06-finance-path.md](06-finance-path.md) and [08-settlement-and-evidence.md](08-settlement-and-evidence.md) for why the tradable edge is weaker than the docs imply; [02-rhythm-enabling.md](02-rhythm-enabling.md) explains why the "opt-in" seam is already on in every agent run.
