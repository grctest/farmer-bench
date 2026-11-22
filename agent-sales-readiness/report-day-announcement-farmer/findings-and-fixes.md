# Findings and fixes — report-day-announcement farmer

Severity-ranked findings from a source-verified audit of the four-report-day announcement loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including dispatcher session defaults, nightly system order, sale settlement, and NAV inputs. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on `src/**` for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json` and internal mechanics on `tests/unit/engine/market-rhythm.test.ts`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `livestock_on_feed` report targets `cattle`/`hog` keys absent from market state: a step is drawn but no price moves; only a false "moved prices" notice. | 1, 3, 5, 8 |
| F-02 | Medium-High | Day-90 and day-190 crop reports fire before harvest with no opening grain inventory, so a first-year crop agent cannot monetize them. | 3, 6, 8 |
| F-03 | Medium-High | No fixed-seed artifact or scenario shows announcement-timed sales beating a naive seller; all three reference seeds lose money. | 8 |
| F-04 | Medium | Report step is a one-evening shock damped by mean reversion at the next close; no capture window is signalled to the agent. | 4, 7, 8 |
| F-05 | Medium-High | Rhythm seam is auto-created by `createSession` but absent from engine-only runs, where `advanceMarketRhythmNight` silently no-ops. | 2, 5 |
| F-06 | Medium | Discovery weak: step direction is never pre-announced, and the `market_rhythm` opportunity can be crowded out of the top-4 observation list. | 1, 2 |
| F-07 | Low | `cashBidCents` (±2% noisy) can be mistaken for a settlement price; `place_limit_order` is notice-only and never captures a step. | 1, 7 |
| F-08 | **Info (works)** | Four bounded seeded reports, live Night caller, real price mutation, engine-quote settlement to cash/receivables/NAV, and caller-price rejection are all verified wired. | all |
| F-09 | Info | Fixed-seed runtime probe unreproducible in this environment (`EIO reading rng.ts`); no result fabricated. | all |

---

## F-01 — High — livestock report is notice-only (no price key)

- **Evidence:** `MARKET_REPORTS` day 210 lists `crops:['cattle','hog']` (`src/farmbench/engine/market-rhythm.ts:12-27`). `advanceMarketRhythmNight` computes a step (`reportStepBps` at `:93`), then `const current = prices[key]` with `key = marketCrop(crop)` and `if (current === undefined) continue` (`:98-102`). Market keys come only from `DEFAULT_PRICE_PROFILES` (`src/farmbench/engine/markets.ts:116-182`) and catalog crop base prices (`src/farmbench/engine/scenario.ts:328-336`), neither of which defines `cattle`/`hog`. Nevertheless `appliedReports` is updated and a notice `Scheduled livestock_on_feed moved prices` is emitted (`:105-128`). `cashBidCents` also returns `null` for those crops (`:137-138`).
- **Effect:** one quarter of the advertised four-report calendar has zero price, cash, receivable, NAV, or standing effect; the agent is actively misled by a notice claiming a move occurred, and may hold inventory waiting for a livestock step that never comes.
- **Fix:** either add `cattle`/`hog` price keys to market state (profiles + catalog-derived bases) so the day-210 step reaches a quote, or replace the report with a crop report; in both cases suppress the "moved prices" notice when no matching price key exists and expose `movedProducts`/`skippedProducts` in the notice and tool data.

## F-02 — Medium-High — two crop reports precede the first harvest

- **Evidence:** day 90 and day 190 reports affect `corn`/`soybean` (`market-rhythm.ts:13-19`), whose harvest peak day is 225 (`src/farmbench/engine/markets.ts:117-126`). Opening inventory has only diesel, layer ration, and straw bedding (`src/farmbench/engine/scenario.ts#INVENTORY:82-103`) and no grain, while `sellSpotLot` rejects a sale when there is no matching lot (`src/farmbench/engine/markets.ts:409-418`). Day 250 is the only report after both the corn/soybean (225) and wheat (130) harvests.
- **Effect:** a first-year crop-only agent can observe two announcements it cannot trade, reducing the usable calendar from four reports to one and making the "four report days" edge largely theoretical.
- **Fix:** add a small stored-grain carryover lot at scenario start for multi-year continuity, re-time reports toward/after harvest, or add wheat to the day-190 report; add a test asserting that at least two reports per year are tradable with inventory on hand.

## F-03 — Medium-High — no artifact proves the announcement edge moves NAV

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, `harvestedCropLots:1`; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state no profitability floor is enforced. The baseline driver creates a dispatcher session (`src/farmbench/runner/scripted.ts:102`) but has no report-timed sale logic, and `src/farmbench/runner/scenario-library.ts` contains no announcement scenario. Only unit tests cover internal mechanics (`tests/unit/engine/market-rhythm.test.ts:29-111`).
- **Effect:** the strategy has no published score band or counterfactual; an agent cannot know whether report-day timing beats simply selling at harvest, and the benchmark cannot detect a regression that makes the effect cosmetic.
- **Fix:** add a `report_day_announcement` driver/scenario that sells the evening after a favourable post-report quote, publish its profit/NAV band, and add a seeded counterfactual asserting higher net cash and terminal NAV than a naive harvest-day sale after friction.

## F-04 — Medium — one-evening capture window, undiscounted friction

- **Evidence:** `stepMarketPrices` recomputes prices from seasonal target and a mean-reverting deviation each evening with `DAILY_MEAN_REVERSION = 0.12` (`src/farmbench/engine/markets.ts:184-186,286-316`); `sell_spot` is phase `'E'` only (`src/farmbench/tools/registry/markets.ts:163`). Tool-layer friction (`spotSaleFrictionCents`, `:544-578`) plus drying/queue debits (`:390-424,579-609`) reduce proceeds, and the sale result carries no report/step provenance (`:654-703`).
- **Effect:** a favourable step is worth roughly ±90–180 bps for a single evening and can be fully eroded by fees on a marginal lot; the agent cannot tell from the result whether timing paid.
- **Fix:** persist the step as a slowly decaying basis term (or clearly document the one-evening window in the alert), and add `appliedReportId`, `stepBps`, `spotBefore/After`, and `netCaptureCents` to the `sell_spot` result.

## F-05 — Medium-High — rhythm seam absent outside dispatcher sessions

- **Evidence:** `createSession` seeds `extendedSystems.marketRhythm = { appliedReports: [] }` (`src/farmbench/runner/dispatcher.ts#createSession:366-377`, asserted at `tests/unit/agent-readiness-wave-h.test.ts:305`), while `createRun`/`buildStartingState` never set it (`src/farmbench/engine/scenario.ts:407-429`). `advanceMarketRhythmNight` returns state unchanged when the seam is absent (`src/farmbench/engine/market-rhythm.ts:83`). [[lat.md/events-markets#Market report rhythm]] calls the domain optional.
- **Effect:** engine-only 365-day loops, or any future driver that does not open a dispatcher session, silently lose all report steps with no notice or error — the suspected seam remains live at the engine layer even though dispatcher runs are covered.
- **Fix:** move rhythm initialisation into `createRun`/`buildStartingState` so all run paths agree, or emit an explicit notice when a Night tick sees no `marketRhythm` seam; add a test that a dispatcher-free tick loop still applies crop report steps.

## F-06 — Medium — discovery and direction gaps

- **Evidence:** `marketRhythmAlerts` emits only `"<id> due in N day(s)"` at `severity:'low'` with no direction (`src/farmbench/engine/market-rhythm.ts:165-187`); the step is drawn only inside the nightly application (`:61,93`). The `market_rhythm` opportunity has relevance 5 (25 only with a co-op/counterparty domain) and observations surface at most four opportunities (`src/farmbench/engine/profit-opportunities.ts:284-288,501-502`; [[lat.md/tools#Observations]]).
- **Effect:** an agent must already know to call `manage_markets`, cannot pre-position on direction, and may never see the enabling opportunity in a crowded observation.
- **Fix:** raise `market_rhythm` opportunity relevance when `appliedReports` is empty for the year, add an always-on `marketReport` observation hint with `enablingTool:'manage_markets'`, and optionally expose a fidelity-limited pending-direction field.

## F-07 — Low — advisory bid and notice-only limit orders can be mistaken for execution

- **Evidence:** `cashBidCents` returns a ±2% noisy quote (`src/farmbench/engine/market-rhythm.ts:132-147`) whereas settlement uses the full engine quote (`src/farmbench/tools/registry/markets.ts:200-217`), and `place_limit_order` explicitly reports `fillSimulated:false, cashEffectCents:0` (`:769-786`).
- **Effect:** planning margins from the bid or "placing" a limit order around a report can produce no or mis-estimated capture.
- **Fix:** mark bid results as advisory (`isSettlementPrice:false`) and require sell-path tools for actual capture; surface `get_market_prices` in the report alert's `enablingTool`.

## F-08 — Info (verified working, no fix required)

- Four fixed report days with bounded bands (`market-rhythm.ts:12-27`); seeded isolated bounded step (`:55-63`); `enableMarketRhythm` with a live tool caller (`:66-75`; `registry/market-rhythm.ts:40-45`); live Night caller in the always-present finance system (`finance-system.ts:54,122`; `systems.ts:135,184-193`); real price mutation with once-per-year markers (`market-rhythm.ts:98-128`); caller `priceCents` rejection and engine-derived graded settlement (`registry/markets.ts:185-194,200-217,440-538`); cash/receivable ledger postings and NAV inclusion (`markets.ts:445-501`; `scoring.ts:205-207,220`); observation alerts and market views (`observe.ts:965,1264-1271`; `registry/observe.ts:740-753`); committed mechanic tests (`tests/unit/engine/market-rhythm.test.ts:29-111`).
- The named suspect seam is therefore **disproven for dispatcher-driven `--seed 1` runs**: rhythm is on by default and the effect is real. It is only partially exploitable and not yet evidenced as profitable (F-01–F-05).

## F-09 — Info — runtime probe unreproducible in this environment

- Attempted fixed-seed driver probe (`bun run farmbench run --driver scripted_farm_year --seed 1`) and direct file reads both fail with `EIO: i/o error, open 'src/farmbench/core/rng.ts'` (`/workspace/.tools/bun`, `/home/opencode/bun`; nested `bun` not on `PATH`). No probe output is fabricated; all findings rest on source caller chains, committed tests, and `docs/reference/scripted-year-baseline.json`.
- Re-run the probe on a clean filesystem and attach observed `appliedReports`, price deltas, cash postings, and NAV to Stage 8.

## Recommended fix order

1. **F-01, F-05** — make every published report target a real price key and make the rhythm seam default across all run paths, so the four-report calendar is genuinely live everywhere.
2. **F-02** — ensure at least two reports per year are tradable with inventory on hand, so the persona has more than one capture opportunity.
3. **F-03** — add the announcement-timing driver/scenario and a seeded counterfactual proving higher cash/NAV than a naive seller, and publish its band.
4. **F-04, F-06** — define and signal the capture window, expose price provenance, and make the enabling opportunity/alert discoverable to a text-only agent.
5. **F-07, F-09** — clarify advisory versus settlement prices and re-run the fixed-seed probe in a clean environment to confirm the source-verified chain at runtime.
