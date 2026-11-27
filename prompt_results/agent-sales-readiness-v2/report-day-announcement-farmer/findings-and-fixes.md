# Report-day announcement farmer — findings and fixes



Ranked by severity; every finding cites a file/symbol with its live-caller chain and positive/negative regression scenarios.



### RPT-01 — Medium — Runner silently opts every dispatcher run into market rhythm

`enableMarketRhythm` is the only in-engine opt-in (`market-rhythm.ts:71-80`) and `lat.md/events-markets.md#Market report rhythm` documents an opt-in seam with unchanged default hash. However `createSession` unconditionally seeds `marketRhythm:{appliedReports:[]}` into state when absent (`runner/dispatcher.ts:374-385`), so every tool-driven `--seed 1` run has report days ON. The suspected 'off by default' seam is stale for dispatcher runs but true for raw `buildStartingState` state.

**Fix:** Either remove the dispatcher auto-enable and require `manage_markets action=enable`, or document the runner opt-in in `events-markets.md` and add a catalog/run-config flag so golden hashes stay intentional.

**Positive regression:** A default dispatcher run explicitly reports rhythm enabled with a config flag.

**Negative regression:** A default dispatcher run applies report steps with no opt-in and no documented flag; test must fail after fix.

### RPT-02 — Low — Report step is written only to `pricesCents`, not to `basePricesCents`

`advanceMarketRhythmNight` mutates `state.market.pricesCents` and `appliedReports` (`market-rhythm.ts:103-133`) but leaves `basePricesCents` unchanged, while `stepMarketPrices` uses `basePricesCents ?? pricesCents` as its prior (`:496`). The step therefore decays on the next evening close. This is consistent with a one-day announcement effect but is not stated in the docs.

**Fix:** Document the one-close decay in `events-markets.md`, and expose an `appliedAt` field in the notice so an agent can see which close carried the step.

**Positive regression:** A day-90 report notice names the close and the next evening reverts toward baseline.

**Negative regression:** A report step persists into later closes; test must fail after documentation fix.

### RPT-03 — Low — `get_market_prices` does not surface upcoming report days

`marketRhythmAlerts` warns up to seven days ahead (`market-rhythm.ts:169-192`) and `manage_markets action=calendar` lists `MARKET_REPORTS` (`tools/registry/market-rhythm.ts:46-54`), but `get_market_prices` returns only market state. An agent that does not call the rhythm tool sees no announcement calendar in its primary price orientation.

**Fix:** Add a `reportCalendar` slice to `buildObservation` sourced from `MARKET_REPORTS` and `marketRhythmAlerts`.

**Positive regression:** Observation on day 83 warns that planting intentions is due on day 90.

**Negative regression:** No calendar appears in observation; test must fail after fix.