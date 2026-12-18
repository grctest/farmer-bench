# Findings and fixes — price-forecast marketer farmer

All findings are derived from current source. No tests were run, no dispatcher was executed, and no model provider was called. Evidence classes are per the [README](README.md).

## Severity ranking

| Severity | Definition applied | IDs |
|---|---|---|
| Critical | Core-loop blocker, state corruption, harness crash, money mint | none open |
| High | Advertised capability dead, materially misleading, economically exploitable, or major compliance gap | PFM-08, PFM-09, PFM-10, PFM-11, PFM-12 |
| Medium | Partial mechanic, hidden state, or material agent friction | PFM-13, PFM-14 |
| Low | Localized schema/document/helper drift | PFM-15, PFM-16, PFM-17 |

---

## PFM-08 — No accurate-vs-inaccurate report-day lane (High)

**Evidence class:** source-verified.

**Finding.** The only persona lane named for this strategy is `v6-price-forecast-timing-farmer` in `src/farmbench/validity/persona-lanes.ts#106–112`. It is produced by `personaLotLane` (lines 140–170), which is `proxy: true`, injects a synthetic inventory lot `CF-PERSONA-LOT` with **caller-chosen** `valueCents` (150,000c careful vs 20,000c control), and defines `steps: [{ tool: 'end_phase', args: () => ({}) }]`. It never calls `submit_forecast`, `get_forecast_calibration`, `manage_markets`, `get_advice`, or `sell_spot`, and never places a sale on a report day. `RUNTIME_REPROBE_SEAMS` (`validity/runtime-reprobe.ts#13–50`) contains only generic reads and `end_phase`; there is no forecast/rhythm/sale seam. `gateDirectValueLaneSeams` (`persona-lanes.ts#353–362`) validates only the **seam string** against `STATE_DERIVED_SEAM_ANCHORS` (which includes `'forecast.'`), so this lane passes the gate despite its transform injecting a caller-valued lot. `PERSONA_SWEEP_SEEDS` is `['1','2','3','4']` (line 226), not a single fixed seed.

**Impact.** The benchmark publishes a forecast-timing lens whose measured NAV delta comes from a fabricated lot value, not from forecast accuracy or report-day execution. Neither technical timing support nor persona profitability is evidenced.

**Exact fix.**
- `src/farmbench/validity/persona-lanes.ts#106–112,140–170`: replace this `personaLotLane` with a dedicated `RealToolLensSpec` whose `transform` seeds **only** state-derived inputs (e.g., a fixed planted field and opening cash) and whose `steps` are: `manage_markets action=enable`, `submit_forecast variable=price subjectId=corn targetDay=… value=<accurate|inaccurate>`, `get_advice topic=price source=market_analyst crop_id=corn` (then advance to delivery), `manage_markets action=calendar`, and `sell_spot lotId=… signalRef=…` on a report day.
- Set `arms` to accurate vs inaccurate forecasts derived from `realizedMarketPriceCents(..., allowReplayFallback=false)` on a recorded close, not from a `valueCents` literal.
- Set `horizonDays = 365` and pin one seed (`'1'`) for the persona comparison, with the 4-seed sweep kept only as a secondary robustness check.
- `src/farmbench/validity/persona-lanes.ts#198–224`: extend `directValueSeamProblems` to inspect the transform's written keys, rejecting any that set `valueCents`, `priceCents`, `amountCents`, or `quantity` directly.

**Positive regression.** With seed 1 and a 365-day lane, the accurate arm's recorded forecast MAE is lower than the inaccurate arm's and its report-day spot sale cash/NAV is higher by a bounded amount attributable to the advice multiplier and report step.

**Negative regression.** If the accurate arm's forecast value is replaced with the inaccurate arm's value, the NAV delta collapses to zero (or to the shared report-step component), and the lane is marked non-measured rather than holding a fabricated lot-value gain.

---

## PFM-09 — Forecast id derived from capped array length collides at retention limit (High)

**Evidence class:** source-verified.

**Finding.** `src/farmbench/tools/registry/info-economy.ts#1292` builds the id as `` `FC-${state.clock.yearIndex}-${state.clock.day}-${(info.forecastSubmissions?.length ?? 0) + 1}` ``. Both retained arrays are capped at `FORECAST_SUBMISSION_LIMIT = 400` (`engine/marketing-plan.ts#41`; `info-economy.ts#1312,1335`). Once the cap is reached, `length` stays 400 forever, so the suffix is permanently `401`. A second submission on the same day reuses the id of the first; `assertForecasts` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts#311–320`) rejects duplicate ids, and `invokeToolCore` converts that into a generic `VALIDATION_ERROR` reason `INVARIANT_VIOLATION` (`runner/dispatcher.ts#1618–1639`). The identical failing call then hits the three-strike lock (`LIMIT_REACHED`, `lockedUntilPhase: 'next phase'`). The tool is permanently unusable at the cap.

**Impact.** A forecast-heavy persona (≈2 submissions/day) reaches the cap around day 200 of a 365-day season and can never submit another forecast; the rejection code does not tell the agent why. This is not a state corruption or harness crash because the dispatcher catches it, but it is an advertised capability that dies.

**Exact fix.**
- `src/farmbench/tools/registry/info-economy.ts#1292`: derive the id from a persisted monotonic sequence or a unique invocation coordinate, e.g. add `nextForecastSequence(info)` in `src/farmbench/engine/info-state.ts` that returns `max(existing numeric suffix)+1` and stamp it into the extension, or use a deterministic `canonicalHash` of `{clock, variable, subjectId, value, p10, p90, priorCount}`; never rely on `length` of a capped array.
- Keep the unique id when slicing, so the 401st and later submissions remain distinct.
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#311–320`: return a specific rejection reason (e.g. `DUPLICATE_FORECAST_ID`) instead of the generic bounded-array message.

**Positive regression.** Submit 402 forecasts with at least two on the same day after the cap; every call returns `OK`, all retained ids are unique, and the next tick's invariant check passes.

**Negative regression.** Force two submissions to carry the same id; the second is rejected with `DUPLICATE_FORECAST_ID` before any state write and the call-id lock is not triggered for a subsequently distinct call.

---

## PFM-10 — Forecast calibration never feeds a decision or settlement seam (High)

**Evidence class:** source-verified.

**Finding.** `forecastCalibrationReport` (`src/farmbench/engine/marketing-plan.ts#466`) is called only from `submit_forecast` (`info-economy.ts#1315`), `get_forecast_calibration` (`#1376`), and `get_value_of_information` (`info-value.ts#152`). There is no consumer in the dispatcher, scheduler, sale tools, `sell_spot` pricing, `scoreFarmRun`, or NAV (`engine/scoring.ts` has no calibration reference). Forecasts are explicitly described as provisional and never change farm physics (`info-economy.ts#1196`). MAE/RMSE/bias/Brier/coverage are therefore descriptive only.

**Impact.** For a persona whose entire edge is forecast accuracy, being more accurate changes no economic variable. The advertised scoring is honest but cannot be used to steer the season or to demonstrate profitability.

**Exact fix.**
- Choose one live decision seam and wire the score into it. Minimal source-safe option: in `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`, scale the applied cap by a persisted accuracy signal derived from `forecastCalibrationReport` (e.g. `capBps × calibrationQuality(score)`), so a demonstrably accurate price forecast earns a larger (still bounded) sale-price drift and an inaccurate one earns less.
- Alternatively, publish an `edgeCents`/`accuracyAdjustedGainCents` in `get_value_of_information` and add it to an advisory-but-observable `ObservationBasis` slice, then add it to `scoreFarmRun` as a recorded, non-minting metric.
- Do **not** let a raw caller-supplied score enter settlement; the score must be recomputed from recorded closes.

**Positive regression.** Two runs identical except for forecast accuracy produce different (bounded) sale prices or different recorded accuracy-adjusted metrics, with higher accuracy yielding the better outcome.

**Negative regression.** With no recorded closes (all forecasts pending), the accuracy-adjusted term is neutral and sale prices are byte-identical to today's behavior.

---

## PFM-11 — Marketing-plan coherence grade ignores realized price and outcome variance (High)

**Evidence class:** source-verified.

**Finding.** `evaluateMarketingPlan` (`src/farmbench/engine/marketing-plan.ts#257–329`) scores acreage match (65%), sale-share sanity (20%) and strategy coherence (15%), with a 0.9 prior-year multiplier. It never reads a recorded sale price, the plan's `targetPriceCentsPerUnit`, or the variance between planned and realized price. `get_value_of_information` publishes a read-only `actual` price for the latest elapsed price forecast (`info-value.ts#118–133,171`) but no target-vs-actual comparison. `lat.md/marketing-channels#Marketing plans` states the scoring weights but does not claim realized-price measurement; the persona, however, depends on it.

**Impact.** An agent cannot tell from the advertised "coherence" grade whether its forecast-driven marketing plan sold into strength. Grade and economic outcome are decoupled.

**Exact fix.**
- `src/farmbench/engine/marketing-plan.ts#257–329`: add a separate `outcome` block to `MarketingPlanEvaluation` computed from `state.market.closeHistory` and persisted sale ledger postings: per crop, `targetPriceCentsPerUnit` vs weighted realized sale price and absolute/percentage variance; keep `coherenceScore` unchanged so the existing grade is not silently redefined.
- `src/farmbench/tools/registry/info-economy.ts#1172–1184`: return the new `outcome` block from `get_marketing_plan`.
- Document the separation in `lat.md/marketing-channels#Marketing plans` (documentation change outside this audit's write scope; record as a follow-up).

**Positive regression.** A plan whose target price is met by actual report-day sales shows a small positive price variance and a coherent grade; a plan whose target is missed shows a negative variance while keeping the same coherence grade.

**Negative regression.** With no recorded sales or no `targetPriceCentsPerUnit`, `outcome` is `null`/`insufficientData` and the coherence grade is unchanged from today's value.

---

## PFM-12 — Advice price signal saturates the +1% cap regardless of accuracy; economics at best break-even (High)

**Evidence class:** source-verified (arithmetic).

**Finding.** `market_analyst` has accuracy 0.6 and **bias +0.10** (`src/farmbench/engine/info-network.ts#113–121`). With `market_terminal` (0.7) and `market_news` (0.65), `adviceQualityMultiplier` = 0.5, so `fidelityMultiplier = 0.2275` and `stalenessMultiplier = 1` after the 1-day lag reduction (`info-advice.ts#539–569`). `adviceObservation` gives value ≈ truth×(1.10 ± 0.091), i.e. always above truth; `adviceBoundedMultiplier` clamps drift to the published 100 bps (`market-advice.ts#533–555`). Forecast accuracy therefore cannot differentiate the sale price: every delivered price signal yields +1%. On the 40-acre opening, the maximum advice gain (≈$360) equals the bundle cost (12,000c terminal + 24,000c subscription = $360), and a standalone $500 analyst visit is strictly negative. [source-verified (arithmetic)]

**Impact.** The "accurate forecast" persona's information spend has no accuracy-dependent payoff and is not profitable at the shipped opening scale. This is a viability finding, not a money-mint defect.

**Exact fix.**
- `src/farmbench/engine/info-network.ts#113–121`: either reduce/remove the market-analyst price bias for the price topic, or publish it explicitly as a bullish *(sell-side)* signal rather than an accuracy claim.
- `src/farmbench/engine/market-advice.ts#521–555`: make the applied cap depend on the accuracy of the consuming forecast/report seam (see PFM-10) so that an accurate forecast earns more than a biased but always-bullish signal.
- Re-derive the information pricing in `src/farmbench/engine/info-network.ts`/`info-subscriptions.ts` so that the fidelity benefit is monotone in accuracy; document the break-even threshold in `lat.md/information-programs` (follow-up, outside this audit's write scope).

**Positive regression.** An accurate price forecast with low error earns a larger bounded sale-price benefit than an inaccurate/bullish-only signal, and the benefit exceeds the published information cost at the shipped opening on at least one committed seed.

**Negative regression.** A bullish-but-wrong signal is capped at or below the break-even gain, and buying the bundle without a sale produces a negative NAV delta equal to the published cost.

---

## PFM-13 — Report-day price step decays instead of persisting (Medium)

**Evidence class:** source-verified (arithmetic).

**Finding.** `advanceMarketRhythmNight` multiplies `pricesCents` and `basePricesCents` by `(1 + bps/10000)` (`engine/market-rhythm.ts#224–233`) to make the step "persistent". But `stepMarketPrices` re-derives each close from `profile.basePriceCents × seasonal(...)` and computes `priorDeviation = log(price / priorTarget)` with `DAILY_MEAN_REVERSION = 0.12` (`engine/markets.ts#478,604–634`). The step is therefore stored in the mean-reverting deviation and decays ~12% per close (half-life ≈ 5.4 days). `lat.md/events-markets#Market report rhythm` calls it a persistent repricing.

**Impact.** The timing window is real but short; an agent planning to "sell into strength" days or weeks after a report will find most of the step gone. This is a material mismatch between intent and code, not a loop blocker.

**Exact fix.**
- `src/farmbench/engine/markets.ts#568–642`: add a persisted additive `reportOffsetBps` (or cents) per crop to `MarketState`, apply it to `target` inside `stepMarketPrices`, and have `advanceMarketRhythmNight` write that offset instead of (or in addition to) multiplying `basePricesCents`; keep `recordMarketClose` as the authority for realized closes.
- Or, if decay is intended, correct the code comment at `market-rhythm.ts#218–220` and the `lat.md/events-markets` claim to say "decaying step".

**Positive regression.** After a +180 bps report step, the next 10 evening closes stay within a small tolerance of the stepped price until explicitly reset.

**Negative regression.** Replaying the same Night twice still applies the step only once (`appliedReports` marker) and produces no duplicate notice.

---

## PFM-14 — Runtime probe seams never exercise the persona path (Medium)

**Evidence class:** source-verified.

**Finding.** `RUNTIME_REPROBE_SEAMS` (`src/farmbench/validity/runtime-reprobe.ts#13–50`) contains only `get_observation`, `get_fields`, `get_inventory`, `get_financial_report`, `get_machinery_status` and `end_phase`, all with seed `'3'` (line 66). No seam touches `submit_forecast`, `get_forecast_calibration`, `get_advice topic=price`, `manage_markets action=enable|calendar|bid`, `sell_spot`, or `get_value_of_information`. The persona-lens sweep therefore has no runtime evidence for the forecast/timing loop.

**Impact.** Even if the tools are source-wired, there is no committed runtime check that they work together; this audit also cannot re-probe them per operator instruction.

**Exact fix.**
- `src/farmbench/validity/runtime-reprobe.ts#13–50`: add seams with expected codes: `submit_forecast` (`OK`), `get_forecast_calibration` (`OK`), `manage_markets action=calendar` (`OK`), `manage_markets action=bid crop=corn` (`OK`), `get_advice topic=price source=market_analyst` (`OK`), `sell_spot crop=corn quantity=…` (`INVALID_SALE` when no lot, `OK` when a graded lot is seeded by a state-derived transform).
- Keep each seam's state-derived transform in `persona-lanes.ts` and avoid caller-supplied price/value arguments.

**Positive regression.** A fresh run with seed 1 reaches every new seam's `expectedCode` and the sweep reports measured (non-synthetic) cases for the forecast/timing seams.

**Negative regression.** Remove `submit_forecast` from the registry and the corresponding seam fails with `UNKNOWN_TOOL` rather than being silently skipped.

---

## PFM-15 — Retention constant documentation drift (Low)

**Evidence class:** source-verified.

**Finding.** `lat.md/marketing-channels#Marketing plans` line 59 says the read tool keeps the newest `FORECAST_SUBMISSION_LIMIT (500)` submissions. Current source is `FORECAST_SUBMISSION_LIMIT = 400` (`src/farmbench/engine/marketing-plan.ts#41`), and both handler slices and the invariant use that constant.

**Exact fix.** Update the design doc to 400 (documentation only; outside this audit's write scope). No source change required.

**Positive regression.** A doc/source parity check finds no 500 literal for this constant.

**Negative regression.** Reintroducing a 500 literal in a handler or invariant is caught by the same parity check.

---

## PFM-16 — Deterministic close replay helper is unwired and uses default market state (Low)

**Evidence class:** source-verified.

**Finding.** `marketClosesForDay` (`src/farmbench/engine/marketing-plan.ts#58–81`) replays closes from `createMarketState()` using only `stepMarketPrices`. It omits catalog-derived base prices/profiles, `advanceMarketRhythmNight` report steps and any run-specific market state. `allowReplayFallback` defaults `false`, and every public caller passes a `cachedPriceResolver(closeHistory)` with the default (`info-economy.ts#1319,1347,1380,1394`; `info-value.ts#156,162`). Thus no public tool exercises the replay, and enabling it would score against a different price path than the live market.

**Exact fix.**
- `src/farmbench/engine/marketing-plan.ts#58–81,126–152`: accept a `MarketState` (or its base price profiles and report-step history) as an input to `marketClosesForDay`, and apply the same report-offset seam used by PFM-13; or delete the fallback if recorded closes are the intended sole authority.
- Keep `cachedPriceResolver(..., false)` at all public call sites; do not turn the fallback on until parity is proven.

**Positive regression.** With a run whose catalog base price is edited, a forecast scored through the fallback matches the same forecast scored from recorded closes.

**Negative regression.** A forecast with no recorded close remains `pending` and is never guessed from default prices.

---

## PFM-17 — Persona lane horizon comment says 365 but constant is 90 (Low)

**Evidence class:** source-verified.

**Finding.** `src/farmbench/validity/persona-lanes.ts#41–42` comments "Default horizon of a persona lane: one full crop year" but sets `PERSONA_LANE_HORIZON_DAYS = 90`. Every `personaLotLane`, including the forecast-timing lane, uses 90 days (line 169). A 90-day lens cannot observe day-190/day-250 report days or a harvest sale.

**Exact fix.**
- `src/farmbench/validity/persona-lanes.ts#42`: set the constant to 365 (consistent with the comment and the benchmark horizon), or correct the comment and give the forecast-timing lane an explicit 365-day override.

**Positive regression.** The `v6-price-forecast-timing-farmer` lane's measured window includes a day ≥190 report and a post-harvest sale.

**Negative regression.** Lanes that intentionally use a 90-day probe keep that value via an explicit per-lane field rather than a misleading shared default.

---

## Resolved since prior audit

| ID | Prior status | Current source status | Evidence class |
|---|---|---|---|
| PFM-01 | Critical — 500-row retention vs 400-row invariant, 401st submission crashes next tick | **Fixed.** `FORECAST_SUBMISSION_LIMIT = 400` in `engine/marketing-plan.ts#41`; invariant imports the same constant (`invariants-sensing-marketing-water.ts#3,317`); handler slices both arrays to 400 (`info-economy.ts#1312,1335`). A residual id-collision at the cap is now PFM-09. | source-verified |
| PFM-07 | High/Open — missing observation projections, price-subject validation, alias parity, caller-price rejection | **Fixed.** `buildObservation` projects `forecastSubjects`/`forecastCount`/`forecastSpreadPct` (`engine/observe.ts#225,690,2986–2988,4264–4272`); `submit_forecast` validates price subjects (`info-economy.ts#1222–1233`); `set_marketing_plan` spreads `recordMarketingPlan` (`info-value.ts#67–76`); `sell_spot` rejects caller price marks (`markets-tool-sell-spot.ts#249–261`). | source-verified |
| PFM-08 | High/Open — no accurate-vs-inaccurate report-day lane | **Still open** as PFM-08 above (proxy lane only). | source-verified |
| Information price movement seam | Separate seam `ADVICE_SALE_PRICE_CAP_BPS` | **Live** at 100 bps (`engine/market-advice.ts#65,521–555`), consumed by `sell_spot` (`markets-tool-sell-spot.ts#698–719`); its economic consequence is PFM-12. | source-verified |
