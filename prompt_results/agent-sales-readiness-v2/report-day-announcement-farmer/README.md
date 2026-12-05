# Report-day-announcement farmer — FarmBench sales-readiness audit (02)

Lens (prompt §1–2): four fixed report days with bounded price steps should give
the agent a tradable announcement effect over a 365-day season.

## Evidence rule

Runtime **not re-probed** (operator override). Labels: `[source-verified]`
(file/symbol + live-caller chain read this run), `[committed-artifact]`,
`[historical]` (lat.md). Docs read: `README.md`, `lat.md/events-markets.md`
(market report rhythm :49-55), `lat.md/information-programs.md`,
`lat.md/marketing-channels.md`, plus shared chain docs as in audit 01 README.

## Verdict (tech and econ separate)

- **Technical: PASS in session runs, FAIL in raw runs.** `createSession` stamps
  market rhythm into every session (`runner/dispatcher.ts:440-448`, recorded as
  `marketRhythmEnabledBy: 'createSession' | 'preexisting'`), and the Night caller
  is live in `createFinanceSystem` (`engine/finance-system.ts:201`). But the seam
  is optional in state (`engine/market-rhythm.ts:52-57`): `enableMarketRhythm`
  has exactly two callers — the dispatcher stamp and `manage_markets action=enable`
  (`tools/registry/market-rhythm.ts:40-45`). A raw facade/`runTick` run that never
  enters a session silently has no report effect. The prompt's suspect seam is
  therefore **half-refuted**: default *agent* runs are on; default *engine* runs
  are off.
- **Economic: PARTIAL.** Steps are real, bounded (±90/120/180/140 bps), applied
  once per report per year to `pricesCents`, and tradable the following evening.
  But (a) the same book-value cap as audit 01 F-01 truncates report upside above
  lot book at spot outlets; (b) steps are symmetric random draws — expected gain
  is zero, the edge is only "sell after a favourable draw, wait after an adverse
  one", and waiting costs storage shrink; (c) `reportStepBps` ignores the year,
  so the identical bps recur every year (memorisable, F-03); (d) the
  livestock-on-feed report moves `cattle`/`hog` quote keys that no livestock
  sale outlet settles against (F-04).

## Stage index (prompt §3)

| # | Stage | Doc | Tech | Econ |
|---|-------|-----|------|------|
| 1 | Orientation | `01-orientation.md` | Pass | — |
| 2 | Rhythm enabling | `02-rhythm-enabling.md` | Partial (session/raw split) | — |
| 3 | Report schedule | `03-report-schedule.md` | Pass | — |
| 4 | Bounded step | `04-bounded-step.md` | Pass (year-invariant, F-03) | Symmetric |
| 5 | Nightly advance | `05-nightly-advance.md` | Pass (finance Night) | One-evening window |
| 6 | Finance path | `06-finance-path.md` | Pass (price moves; settlement via outlets) | Book cap (F-01) |
| 7 | Caller-price rejection | `07-caller-price-rejection.md` | Pass (limit parity F-05 shared) | — |
| 8 | Settlement and evidence | `08-settlement-and-evidence.md` | Pass | Partial |

Findings: `findings-and-fixes.md` (F-01 book cap HIGH, F-02 raw-run default MED,
F-03 year-invariant step MED, F-04 livestock report has no settling outlet MED,
F-05 limit parity HIGH (shared with 01/F-02 — listed there as primary), F-06 LOW).

Shared chain (identical stack to audit 01 README): registry → phase availability →
handler → `counterpartySalePriceCents`/`settledLotPriceCents` → `sellSpotLot`
ledger → `recordBuyerSale` → NAV fold → `assertMarket`/`assertMarketRhythmState`
invariants (`engine/state/invariants-extra.ts:1112-1121`).
