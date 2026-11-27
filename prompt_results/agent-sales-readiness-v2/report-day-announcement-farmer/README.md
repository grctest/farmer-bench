# Report-day-announcement farmer — agentic readiness audit (v2)

This folder audits, from current source, whether an agent can play a full 365-day season whose entire edge is watching four fixed market-report days and selling just after a favourable bounded price step. The persona does not run livestock, agronomy or equipment; it needs the report calendar, rhythm state, nightly step, post-report engine quote and real settlement to be reachable through the public tool surface.

## Scope and method

- Grounded in `README.md` and non-test docs `[[lat.md/events-markets#Market report rhythm]]`, `[[lat.md/information-programs]]`, `[[lat.md/marketing-channels]]`, `[[lat.md/validity]]`, `[[lat.md/validity-evidence#Baselines]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains]]`, `[[lat.md/agent-readiness]]`, `[[lat.md/simulation#Tick ordering]]`, `[[lat.md/finance#Night settlement]]`.
- Opened every section-4 symbol (`market-rhythm.ts#MARKET_REPORTS/#reportStepBps/#advanceMarketRhythmNight/#enableMarketRhythm`, `finance-system.ts#createFinanceSystem`, `tools/registry/market-rhythm.ts`, `markets.ts#stepMarketPrices`, `market-sale-paths.ts`, `observe.ts`, `profit-opportunities.ts`, `dispatcher.ts`, `scenario.ts`, `systems.ts`) and traced all callers across `src/` and `tests/`.
- One fixed-seed probe attempted: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`; direct `facade.ts` import failed on `catalog/loader.ts`. No live model provider was used; no result fabricated. Profit evidence is the committed baseline JSON.

## Verdict

**Partially ready.** Rhythm state is on by default in dispatcher runs and the four report days move a real engine price that settles through `sell_spot` to cash/NAV with caller prices rejected. The single most important gap is that **the report step is written only to `pricesCents` and is erased at the next evening close recomputed from `basePricesCents`, while the day-210 livestock step now moves `cattle`/`hog` quotes that no sale path consumes and the day-90/190 crop reports precede any harvestable grain** — so the "four tradable report days" edge is mostly theoretical.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Calendar tool and clock/report reads work; direction is never pre-announced. |
| 2. Rhythm enabling | [stage-2-rhythm-enabling.md](stage-2-rhythm-enabling.md) | `enable` action exists and `createSession` seeds state; engine-only runs still lack the seam. |
| 3. Report schedule | [stage-3-report-schedule.md](stage-3-report-schedule.md) | Four fixed days with bands; livestock targets have quotes but no sale consumer. |
| 4. Bounded step | [stage-4-bounded-step.md](stage-4-bounded-step.md) | Seeded bounded step drawn on an isolated stream. |
| 5. Nightly advance | [stage-5-nightly-advance.md](stage-5-nightly-advance.md) | Live Night caller; step is overwritten by the next evening close. |
| 6. Finance path | [stage-6-finance-path.md](stage-6-finance-path.md) | Post-report quote settles through the real engine sale path. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Full alias set rejected; advisory bid is unlabelled. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/NAV real; no announcement-timing counterfactual, seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10, resolved-since-v1 list, fix order. |

## Cross-cutting facts

- Four reports: `MARKET_REPORTS` days 90, 190, 210, 250 with bands 90/120/140/180 bps (`src/farmbench/engine/market-rhythm.ts:17-32`); step via `reportStepBps` on `markets.report` (`:59-68`). `[[lat.md/events-markets#Market report rhythm]]`
- `enableMarketRhythm` (`market-rhythm.ts:70-80`) has a live tool caller (`tools/registry/market-rhythm.ts:39-45`); `createSession` seeds `marketRhythm:{appliedReports:[]}` (`runner/dispatcher.ts:362-373`), but `buildStartingState`/`createRun` do not (`engine/scenario.ts`, `engine/facade.ts`).
- `[src/farmbench/engine/finance-system.ts#createFinanceSystem]` calls `advanceMarketRhythmNight` at `finance-system.ts:141` on every Night tick; the night system runs last in `[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]` (`tick.ts:26-40`).
- Steps are written to `state.market.pricesCents` (`market-rhythm.ts:103-112`) but not `basePricesCents`; `[src/farmbench/engine/markets.ts#stepMarketPrices]` (`markets.ts:400-437`) recomputes the close from `basePricesCents` on the next evening.
- Sale path: `sell_spot` (`markets-tool-sell-spot.ts:103-673`) → `counterpartySalePriceCents` (`market-system.ts:890-904`) → `sellSpotLot` cash/receivables (`markets.ts:567-681`) → reputation (`reputation.ts:154-161`) → NAV (`observe.ts:1273`). `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`
- Evidence: `docs/reference/scripted-year-baseline.json:14-44` — seed 1 −470,673c unprofitable, seeds 2/3 +883,993c/+1,511,275c profitable, one harvested lot; no report-timing scenario. `[[lat.md/validity-evidence#Baselines]]`
