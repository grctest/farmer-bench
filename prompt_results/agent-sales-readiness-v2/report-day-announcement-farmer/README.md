# Report-day announcement farmer — audit index

**Overall verdict: Partially functional (source-verified).** Four bounded report days, seeded steps and a live Nightly advance exist, and observation now surfaces rhythm/alerts — but the runner silently opts every dispatcher run into rhythm despite the documented opt-in, steps are written only to `pricesCents`, and the primary price tool still omits the report calendar. Economics: **not verifiable** — no runtime probe was authorized.

**Audit frame:** seed `1` (`--seed 1`) recorded, ruleset `standard`, opening `buildStartingState(catalog)` default opening, day 1 morning, horizon 365 days / 1460 phase ticks. No dispatcher probe, no `bun test`, no live provider. Runtime behavior is **not re-probed**.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Rhythm enabling](stage-2-rhythm-enabling.md)
- [Stage 3 — Report schedule](stage-3-report-schedule.md)
- [Stage 4 — Bounded step](stage-4-bounded-step.md)
- [Stage 5 — Nightly advance](stage-5-nightly-advance.md)
- [Stage 6 — Finance path](stage-6-finance-path.md)
- [Stage 7 — Caller-price rejection](stage-7-caller-price-rejection.md)
- [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top current findings

| ID | Severity | Finding |
|---|---|---|
| RPT-01 | Medium | `createSession` seeds `marketRhythm:{appliedReports:[]}` unconditionally, so every tool-driven `--seed 1` run has report days ON despite the documented opt-in |
| RPT-02 | Low | `advanceMarketRhythmNight` writes the step to `pricesCents` only, leaving `basePricesCents` unchanged |
| RPT-03 | Low | `get_market_prices` still omits the report calendar (partially resolved: `buildObservation` now surfaces `marketReport` and `marketRhythmAlerts`) |

## Now-fixed / resolved

- **Rhythm is wired end-to-end** — `enableMarketRhythm`, `MARKET_REPORTS`, `reportStepBps`, `advanceMarketRhythmNight`, `manage_markets` tool and the Night caller are all live. [source-verified]
- **Observation now surfaces rhythm** — `observe.ts:2647-2658` `marketReport` slice and `observe-views.ts:173,2946` `marketRhythmAlerts`; the stale "no calendar anywhere in observation" claim is **partially resolved** (RPT-03 narrowed to the `get_market_prices` tool). [source-verified]
- **Four fixed report days with bounded bands** — confirmed at `market-rhythm.ts:17-32`. [source-verified]

## Evidence labels

`source-verified` = current `src/`; `committed-artifact` = dated doc evidence; `runtime-probed` = none here; `historical` = stale report lead. No runtime-success claim is made.
