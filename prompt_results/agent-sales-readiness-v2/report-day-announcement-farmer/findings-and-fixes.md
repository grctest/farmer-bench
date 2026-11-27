# Findings and fixes — report-day-announcement farmer

Original v2 source audit of the four-report-day announcement loop. Each section-4 symbol was opened in current source and its callers traced (dispatcher session defaults, Night system order, price mutation, settlement, NAV). v1 findings were re-derived. The fixed-seed probe could not run (`bun` EIO on `cli/commands/verify-bundle.ts` and `catalog/loader.ts`); no live model provider was used and no result was fabricated. Profit facts come from `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | day-210 livestock step now moves `cattle`/`hog` quotes, but no sale path consumes them; still cash-inert. | 3, 8 |
| F-02 | **High** | day-90/190 (and day-250 corn/soy) reports precede harvest with no opening grain; at most one tradable crop report in year 1. | 3, 8 |
| F-03 | **High** | step is written only to `pricesCents` and erased at the next evening close from `basePricesCents`; no capture window. | 4, 5, 6 |
| F-04 | Medium-High | rhythm seam absent from `createRun`/`buildStartingState`; engine-only runs silently lose every report step. | 2, 5 |
| F-05 | Medium | direction never pre-announced and `market_rhythm` opportunity crowds out of the top-four slice. | 1, 2 |
| F-06 | Medium-High | no announcement-timing driver/counterfactual; seed 1 unprofitable. | 8 |
| F-07 | Medium | advisory `cashBidCents` unlabelled; `sell_spot` fallback advertises a rejected `priceCents`. | 7 |
| F-08 | Info (works) | four bounded seeded reports, default-on rhythm in dispatcher sessions, live Night caller, real price mutation, engine-quote settlement, caller-price rejection. | all |
| F-09 | Info | fixed-seed probe unreproducible in this environment (`EIO` on `src/**`); no result fabricated. | all |

---

## F-01 — High — livestock report still cannot reach a sale

- **Evidence:** `DEFAULT_PRICE_PROFILES` now defines `cattle`/`hog` keys (`src/farmbench/engine/markets.ts:248-259`), and `advanceMarketRhythmNight` writes to them (`market-rhythm.ts:103-109`), so v1's "no price key" sub-issue is fixed. But `send_to_processing` prices livestock from `avgWeightKg * 2.20462` and catalog product prices (`src/farmbench/tools/registry/markets.ts:1026-1048`), not `state.market.pricesCents['cattle'|'hog']`; a full `src/farmbench` search finds no sale consumer for those keys. `[[lat.md/events-markets#Market report rhythm]]`
- **Effect:** one quarter of the advertised four-report calendar still has zero cash/receivable/NAV/standing effect, and the `MARKET_REPORT` notice ("moved prices") is technically true but economically empty for the agent.
- **Fix:** route livestock sale pricing through the engine market quote for `cattle`/`hog` (preserving caller-price rejection) or replace the report with a crop target; expose `movedProducts` in the notice.

## F-02 — High — reports precede harvest / no inventory

- **Evidence:** report days 90, 190, 250 target corn/soy (`market-rhythm.ts:17-32`) whose harvest window starts ≈ day 263 (`catalog/data/crops/corn.json:45-52`; soybean `45-52` ≈ day 268). Opening inventory contains no grain (`scenario.ts:110-137`) and no crop stands exist initially. Day 190 is near winter-wheat harvest (≈ day 186, `winter_wheat.json:45-52`) but a year-1 agent has no wheat stand to harvest by then. `[[lat.md/events-markets#Markets and prices]]`
- **Effect:** a crop-only agent can observe announcements it cannot monetize, reducing the usable calendar to at most one report.
- **Fix:** add a small stored-grain carryover lot for multi-year continuity, re-time reports toward/after harvest, or add a tradable wheat target; add a seeded test that ≥2 reports per year are tradable.

## F-03 — High — step is erased at the next evening close

- **Evidence:** `advanceMarketRhythmNight` updates only `pricesCents` (`market-rhythm.ts:103-112`); `stepMarketPrices` treats `basePricesCents ?? pricesCents` as its prior and returns a newly computed close plus `basePricesCents: next` on evening ticks (`markets.ts:400-437`). No rhythm term is added back.
- **Effect:** the report effect exists from the night it lands until the next evening close; the agent has no signalled capture window and friction can exceed the ±90–180 bps step (`markets-tool-sell-spot.ts:502-567`).
- **Fix:** persist the step as a slowly decaying basis on market state, add it back on each evening close, and expose `captureEndsAtTick` in the alert plus report provenance in the sale result.

## F-04 — Medium-High — seam missing outside dispatcher sessions

- **Evidence:** `createSession` seeds `marketRhythm` (`runner/dispatcher.ts:362-373`) but `buildStartingState`/`createRun` do not (`engine/scenario.ts`, `engine/facade.ts`); `advanceMarketRhythmNight` returns unchanged state when absent (`market-rhythm.ts:88`), and `marketRhythmAlerts`/`marketReport` are empty (`observe.ts:1305-1312`).
- **Effect:** engine-only 365-day loops lose all report steps silently; the suspected seam is disproven for public tool runs but remains live at the engine layer.
- **Fix:** initialize the seam in `buildStartingState` and emit a notice when a Night tick sees no seam; add a dispatcher-free tick-loop test.

## F-05 — Medium — discovery and direction gaps

- **Evidence:** `marketRhythmAlerts` emits only "due in N day(s)" at `severity:'low'` with no direction (`market-rhythm.ts:169-192`); the step is drawn inside nightly application (`:98`). `market_rhythm` opportunity relevance is 5 (25 only with co-op) and observations cap to four opportunities (`profit-opportunities.ts:622,681-695`). `[[lat.md/tools#Observations]]`
- **Effect:** an agent must already know to call `manage_markets`, cannot pre-position, and may never see the enabling opportunity.
- **Fix:** add an always-on `marketReport` hint with `enablingTool:'manage_markets'`, raise relevance when `appliedReports` is empty, and exempt it from truncation.

## F-06 — Medium-High — no announcement-timing evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-44` records one harvested lot per seed, seed 1 −470,673c unprofitable and seeds 2/3 profitable; no report-timing driver exists, and the scripted driver sells without `manage_markets` (`runner/scripted.ts:685-733`). `[[lat.md/validity-evidence#Baselines]]`
- **Effect:** no published score band or counterfactual proves report timing beats a naive seller; regressions that make the effect cosmetic cannot be detected.
- **Fix:** add a `report_day_announcement` driver/scenario and a seeded counterfactual (higher net cash/terminal NAV) with published band.

## F-07 — Medium — advisory/settlement price ambiguity

- **Evidence:** `cashBidCents` is a ±2% noisy quote on `markets.report` (`market-rhythm.ts:137-152`) returned bare by `manage_markets action=bid` (`tools/registry/market-rhythm.ts:55-62`), while settlement uses `counterpartySalePriceCents` (`markets-tool-sell-spot.ts:150-160`). `sell_spot` fallback schema advertises `priceCents` (`input-schema-fallbacks.ts:424,471-478`) though the handler rejects it (`:132-144`).
- **Effect:** margins planned from the bid or a schema-conformant price call can be wrong or rejected.
- **Fix:** mark bid results `isSettlementPrice:false` with `enablingTool:'sell_spot'`; remove `priceCents` from the `sell_spot` fallback entry.

## F-08 — Info (verified working, no fix required)

- Four bounded reports and seeded step: `market-rhythm.ts:17-32,59-68`; `tests/unit/engine/market-rhythm.test.ts:29-111`.
- Default-on rhythm in tool sessions: `dispatcher.ts:362-373`; `enableMarketRhythm` tool action `tools/registry/market-rhythm.ts:39-45`.
- Live Night caller and real price mutation: `finance-system.ts:54,141`; `market-rhythm.ts:83-133`; `systems.ts:149,202-210`; `tick.ts:26-40`.
- Engine-quote settlement and caller-price rejection: `markets-tool-sell-spot.ts:132-167,476-496`; `market-system.ts:890-904`; `markets.ts:567-681`; `reputation.ts:154-161`; NAV at `observe.ts:1273`.

## F-09 — Info — fixed-seed probe unreproducible

- **Evidence:** `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` → `EIO reading ".../cli/commands/verify-bundle.ts"`; `bun -e "import ... from './src/farmbench/engine/facade.ts'"` → `EIO reading ".../catalog/loader.ts"`. Only bun available was `node_modules/.bin/bun` (v1.3.14); no live model provider invoked.
- **Effect:** no runtime observation of `appliedReports`, price deltas or NAV; all claims source-verified or artifact-backed.
- **Fix:** re-run in a clean filesystem and attach observed report steps and cash postings to Stage 8; no code change.

## Resolved since v1

- **v1 F-01 (livestock report has no price key):** partially fixed — `cattle`/`hog` keys added at `src/farmbench/engine/markets.ts:248-259` and stepped by `market-rhythm.ts:103-109`; the missing sale consumer remains open as F-01 above.
- **v1 F-05 (rhythm absent by default):** disproven for public tool runs — `createSession` seeds the seam at `runner/dispatcher.ts:362-373`; residual engine-only gap is F-04.
- **v1 F-07 (advisory bid / notice-only limit order):** partially fixed — `settleLimitOrdersNight` at `market-system.ts:922-1019` now fills orders at engine quote; residual labelling gap is F-07.
- **v1 F-03 (all seeds unprofitable):** substantially fixed — seeds 2/3 profitable per `docs/reference/scripted-year-baseline.json:25-44`; seed 1 remains open (F-06).

## Recommended fix order

1. **F-01, F-02** — make every published report target a tradable key with inventory, so the four-report calendar is genuinely exploitable.
2. **F-03** — persist the step as decaying basis and expose the capture window; otherwise a favourable report cannot be reliably monetized.
3. **F-04** — unify seam initialization across run paths.
4. **F-06** — add the announcement-timing driver, counterfactual and score band.
5. **F-05, F-07** — make the calendar/direction discoverable and distinguish advisory from settlement prices.
6. **F-09** — restore runtime probes and re-verify before publication.
