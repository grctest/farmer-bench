# Perennial orchard / vineyard farmer — agent readiness v6 (re-run)
**Overall verdict: Partially functional. Yield-history and warehouse-receipt seams are live; named tree fruits cannot bear inside the scored horizon. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28 21:23 UTC). Prior v6 text (`265dcc16`, re-run `b22a8a34`) retained only as **historical** leads. Every claimed gap was re-verified by direct reads; no open gap was resolved by intervening commits. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Overall verdict: Partially functional

- **Technical support:** Establishment, care, yield-history, valuation, sale and exit tools reach real handlers with correct gates. One verified boundary defect: **F17-01 (High)** the four named persona crops (apple/grape/peach/cherry) have bearing ages 4/3/3/5 years, so no saleable fruit, cash or realized harvest exists within the one-year scored horizon. A one-year `strawberry` profile is the disclosed in-window alternative.
- **Economic viability:** **Not verifiable from source alone** for the named crops — the bearing-age impossibility is proven arithmetically from source, but no dispatcher run or strawberry-cycle margin was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (recorded only; **not executed**).
- Ruleset: `standard`; opening scenario: default/base opening; horizon: 365 days (1460 ticks, one scored year).
- Evidence labels: **source-verified**, **committed-artifact**, **historical**.
- **Runtime not re-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live provider. Source arithmetic can prove the bearing-age impossibility but not dispatcher success.

## Scope

Perennial blocks only (apples, grapes, peaches, cherries; `strawberry` as in-window alternative). No annual agronomy, livestock, bees or greenhouse depth except block prerequisites. Deliberate long-payback dead ends are findings, not reasons to change the horizon.

## Severity counts

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 0 | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Establishment | Fully functional by source | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 | Annual care | Fully functional by source | [stage-3-annual-care.md](stage-3-annual-care.md) |
| 4 | Yield path | Fully functional by source | [stage-4-yield-path.md](stage-4-yield-path.md) |
| 5 | Monetization | Fully functional by source (strawberry only) | [stage-5-monetization.md](stage-5-monetization.md) |
| 6 | Exit | Fully functional by source | [stage-6-exit.md](stage-6-exit.md) |
| 7 | Profit and boundary | Partially functional / Not verifiable | [stage-7-profit-and-boundary.md](stage-7-profit-and-boundary.md) |

## Top open issue

1. **F17-01 (High)** — `PERENNIAL_PROFILES` bearing ages are 4/3/3/5 for apple/grape/peach/cherry (`perennial-blocks.ts:44,60,76,92`); `harvestBlock:477` rejects `age < bearingAgeYears`; max in-run age = 1, so `1 < 3/4/5` for all four — no saleable fruit lot, cash or realized harvest within the run. **source-verified** (arithmetic).

## Now-fixed / re-verified items

- F17-02 (advisory yield history: `recordBlockYield` marks caller observations `advisory`, `perennialBlockFactor` filters them) — **re-verified fixed**. **source-verified.**
- `record_block_yield` validates `yieldScore` finite in [0,1] with `PRECONDITION_FAILED` (`registry/perennial-blocks.ts:406-415`) — re-verified trust-boundary hardening; does not resolve F17-01. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F17-01 High. F17-02 resolved; bearing ages 4/3/3/5 push first harvest past the horizon.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
