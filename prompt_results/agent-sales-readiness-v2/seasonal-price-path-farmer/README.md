# Seasonal-price-path farmer — FarmBench sales-readiness audit (01)

Lens (prompt §1–2): seeded mean-reverting seasonal price path with pre-harvest and
harvest pulses determines when a sale pays, over a full 365-day season.

## Evidence rule for this run

- Runtime was **not re-probed** (operator override beats the prompt's probe instruction).
  Every claim below is labelled `[source-verified]` (read in source this run, with a
  live-caller chain), `[committed-artifact]` (`docs/reference/scripted-year-baseline.json`),
  or `[historical]` (lat.md statement). No `--seed 1` dispatcher probe result is claimed.
- Docs read (prompt §1 list + trace docs): `README.md`, `lat.md/events-markets.md`,
  `lat.md/marketing-channels.md`, `lat.md/validity.md`, `lat.md/catalog-domains.md`,
  plus `lat.md/tool-catalog.md`, `lat.md/cli-and-operations.md`, `lat.md/weather.md`
  for the shared tool/Night chain.

## Verdict (tech and econ separate)

- **Technical: PASS WITH FINDINGS.** The full public chain is live:
  registry (`tools/registry.ts:81-82,137,167` spreads `marketsToolEntries` /
  `marketRhythmToolEntries` into `TOOL_REGISTRY`) → phase availability
  (`sell_spot` phase `E`, `place_limit_order`/`manage_markets` `M/A/E`) → handler →
  engine quote (`marketPrice` / `spotQuoteForLot` / `settledLotPriceCents`) →
  `sellSpotLot` ledger post (cash or receivables debit, `crop_sales` credit,
  `engine/markets.ts:895-933`) → buyer standing (`recordBuyerSale`,
  `engine/buyer-standing.ts:158-164`) → NAV fold (`engine/scoring.ts:767` single fold)
  → invariants (`assertMarket`, `engine/state/invariants.ts:1579-1611`).
  Nightly caller is live: `createStandardSystems` includes `createMarketSystem`
  every tick (`engine/systems.ts:196`); sessions are built by `createSession`
  (`runner/dispatcher.ts:432,488`).
- **Economic: PARTIAL (spot upside FAIL).** The seasonal path is real in
  `pricesCents`, and downside avoidance works (sell before the −10% harvest
  discount). But spot-family outlets settle at
  `min(lot booked value per unit, grade-adjusted close)`
  (`engine/market-sale-paths.ts:609-612`), and harvest lots are booked at
  catalog base × quality factor, **not** at the harvest-day close
  (`engine/crop-completion-harvest.ts:1349-1353`). Holding a harvested lot for a
  +4% pre-harvest pulse therefore pays nothing above book at `sell_spot`,
  `settle_elevator`, `sell_direct`, co-op or specialty settlement. The one outlet
  that pays the raw close is the Night limit executor — but it does so by bypassing
  grade/book/standing (parity defect F-02), so the "edge" is currently an artefact.

## Stage index (prompt §3)

| # | Stage | Doc | Tech | Econ |
|---|-------|-----|------|------|
| 1 | Orientation | `01-orientation.md` | Pass | — |
| 2 | Seeded daily path | `02-seeded-daily-path.md` | Pass | — |
| 3 | Seasonal factor | `03-seasonal-factor.md` | Pass | Pulse real, capped at spot |
| 4 | Price profile state | `04-price-profile-state.md` | Partial (provenance split) | — |
| 5 | Market system wiring | `05-market-system-wiring.md` | Pass | — |
| 6 | Timing decision | `06-timing-decision.md` | Pass | Upside truncated (F-01) |
| 7 | Caller-price rejection | `07-caller-price-rejection.md` | Pass with parity hole (F-02) | — |
| 8 | Settlement and evidence | `08-settlement-and-evidence.md` | Pass | Cash real; pulse premium mostly not |

Findings: `findings-and-fixes.md` (F-01 book cap HIGH, F-02 limit parity HIGH,
F-03 provenance split MED, F-04/F-05 LOW).

Committed-artifact anchor: `pulse_grain_sale` (core, seed 1) completes with
`targetValueFlowCents: 46000` cash and profit +8148c
(`docs/reference/scripted-year-baseline.json:49-74`) `[committed-artifact]` — cash
landing is real; that scenario sells two phases in, so it does not evidence pulse capture.
