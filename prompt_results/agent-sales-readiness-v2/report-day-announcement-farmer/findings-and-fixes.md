# Report-day announcement farmer — findings and fixes

Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios. Status re-derived from current source.

### RPT-01 — Medium — Runner silently opts every dispatcher run into market rhythm (STILL OPEN)

`enableMarketRhythm` is the in-engine opt-in (`market-rhythm.ts:71-80`) and `lat.md/events-markets#Market report rhythm` documents an opt-in seam with unchanged default hash. But `runner/dispatcher.ts#createSession:378-385` seeds `marketRhythm:{appliedReports:[]}` whenever absent, so every tool-driven `--seed 1` run has report days ON. The suspected "off by default" seam is stale for dispatcher runs but true for raw `buildStartingState` state.

**Fix:** `src/farmbench/runner/dispatcher.ts#createSession:378-385` — remove the unconditional seed and require `manage_markets action=enable`, or document the runner opt-in in `lat.md/events-markets.md` and add a catalog/run-config flag so golden hashes stay intentional.

**Positive regression:** A default dispatcher run explicitly reports rhythm enabled with a config flag.

**Negative regression:** A default dispatcher run applies report steps with no opt-in and no documented flag; test must fail after the fix.

### RPT-02 — Low — Report step is written only to `pricesCents`, not `basePricesCents` (STILL OPEN)

`market-rhythm.ts#advanceMarketRhythmNight:103-121` mutates `state.market.pricesCents` and `appliedReports` but leaves `basePricesCents` unchanged, while `stepMarketPrices:496` uses `basePricesCents ?? pricesCents` as its prior. The step therefore decays on the next evening close — consistent with a one-day announcement effect but not stated in the docs.

**Fix:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight:103-121` — document the one-close decay in `lat.md/events-markets.md`, and expose an `appliedAt` field in the `MARKET_REPORT` notice so an agent can see which close carried the step.

**Positive regression:** A day-90 report notice names the close and the next evening reverts toward baseline.

**Negative regression:** A report step persists into later closes with no disclosure; test must fail after the doc fix.

### RPT-03 — Low — `get_market_prices` omits the report calendar (PARTIALLY RESOLVED)

`marketRhythmAlerts` warns up to seven days ahead (`market-rhythm.ts:169-192`) and `manage_markets action=calendar` lists `MARKET_REPORTS` (`tools/registry/market-rhythm.ts:46-54`). Since the stale audit, `buildObservation` also exposes a `marketReport` slice (`observe.ts:2647-2658`) and `observe-views.ts:2946` feeds `marketRhythmAlerts` into alerts. So the stale claim "no calendar appears in observation" is resolved. The narrow remaining gap is that `get_market_prices` (`observe.ts:832-841`) returns only market state, so an agent using only the primary price tool sees no calendar.

**Fix:** `src/farmbench/tools/registry/observe.ts#get_market_prices:837-841` — add a `reportCalendar` slice sourced from `MARKET_REPORTS` and `marketRhythmAlerts`.

**Positive regression:** Observation on day 83 warns that planting intentions is due on day 90 via `get_market_prices`.

**Negative regression:** No calendar in the primary price tool; test must fail after the fix.

## Resolved items (not open findings)

- **Report schedule and bounded steps live** — `MARKET_REPORTS` (4 reports) and `reportStepBps` (`market-rhythm.ts:17-32,60-68`). [source-verified]
- **Nightly advance has a live caller** — `advanceMarketRhythmNight` is invoked on the Night path; rhythm state present in dispatcher runs. [source-verified]
- **`manage_markets` tool exists** — `tools/registry/market-rhythm.ts#marketRhythmToolEntries` with `enable`/`calendar`/`bid`/`weight` actions. [source-verified]
- **Caller-price rejection** — sale outlets use engine quotes (`markets-tool-sell-spot.ts:365-368`). [source-verified]
