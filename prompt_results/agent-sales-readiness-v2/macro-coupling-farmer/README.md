# Macro coupling - agent-sales readiness audit (v2 re-run)

**Lens:** beta pass-through from commodity prices into input quotes, with a
hard-coded zero energy leg.
**Persona:** an AI agent playing one 365-day season through the public tool
surface, tracking commodity moves, reading beta-adjusted input quotes and
selling only when the coupled input cost still leaves a margin. No live model
provider was invoked.
**Scope:** agentic farming operations and system function only. Crop yields,
livestock and machinery are audited only where the macro-coupled path touches
them.

## Verdict

**READY-WITH-GAPS.** The commodity leg of macro coupling is live end to end:
the seeded evening corn close moves `commodityMovePct`, `inputMarketQuote` and
`placeInputOrder` apply the published betas to the supplier quote, caller
prices are ignored and echoed, and the adjusted cost settles into cash, prepaid
inventory, NAV and supplier standing.

The named suspect is confirmed: **the energy leg is structurally dead**. Every
caller passes `energyMovePct = 0` (the parameter default), and
`macroCouplingReadout` hard-codes `energyMovePct: 0`, so the energy betas -
including diesel's 0.6 - multiply zero. There is no energy price series in
`MarketState` or anywhere else in the engine. The coupling is commodity-only in
practice. Two further gaps weaken the signal: the "commodity move" folds the
seasonal price path into the beta input (probe: -12.39% total at day 225 vs
-3.72% market deviation), and the coupling anchor (corn market profile base
460c) is a different, lower-confidence number than the calibrated FSA reference
(442c) with no joined check.

## Stage documents

| # | Stage (prompt section 3) | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Two read tools expose both sides; the per-round observation exposes neither. |
| 2 | Beta table | [02-beta-table.md](02-beta-table.md) | Four real beta rows; every energy beta is unreachable. |
| 3 | Reference move | [03-reference-move.md](03-reference-move.md) | Reads the real evening close, but against a non-seasonal base. |
| 4 | Adjusted quote | [04-adjusted-quote.md](04-adjusted-quote.md) | Beta applied to the shock-adjusted supplier quote on read and order. |
| 5 | Calibration | [05-calibration.md](05-calibration.md) | FSA calibrated reference serves programs only; coupling uses the catalog base. |
| 6 | Live wiring | [06-live-wiring.md](06-live-wiring.md) | Three live callers, including both the read and the mutation path. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Caller price echoed as `ignoredArgs`; engine quote settles. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Adjusted cost hits cash/NAV/standing; no artifact isolates the input leg. |

Findings are ranked in [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- **source-verified** - file/symbol pair read in this checkout, with its
  live-caller chain where one exists.
- **probe (pure)** - `bun -e` over engine pure functions at seed `1`
  (markets/input-market only; no catalog load, no test files).
- **probe (dispatch)** - one `createRun({seed:'1'})` + `createSession` +
  `invokeTool` call. No test suite, provider or model was run.
- **committed-artifact** - a checked-in JSON/doc under `docs/reference/`.

## Method

All non-test `lat.md` docs plus `README.md` were read first. Then the named
symbols were traced to live callers in `src/farmbench`, and the seeded pricing
math was exercised with two lightweight probes (no tests, per operator
constraint). A full 365-day provider-driven season was not run: it needs a live
model and a season's worth of compute, and every finding here is provable from
a live-caller chain or a fixed-seed probe.
