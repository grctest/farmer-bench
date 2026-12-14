# Verification walkthrough - sales reports 01-18

Evidence-only verification of the 18 sales reports against the current repository. `met` requires a cited file/symbol or test; engine-only evidence is used only for engine-behavior criteria. Reports are `supported` only when every criterion is `met`.

## 01-seasonal-price-path-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided sale exists (`src/_astro/src/components/game/market-desk.tsx#MarketDesk`, `grain-sale-wizard.tsx#GrainSaleWizard`), but no seasonal read is rendered; the seasonal factor lives only in `src/farmbench/engine/markets.ts#seasonalMarketFactor`. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `src/_astro/src/components/game/action-dialog.tsx#ActionDialog` Details -> Review -> confirm; `src/_astro/src/components/common/game-flows.tsx#SettlementTicket`; `src/_astro/tests/game-flows.test.ts` action-wizard stages. |
| 3 | Result in journal/inbox and inspectable | met | `src/_astro/src/components/game/journal-panel.tsx#JournalPanel` Turns/Inbox tabs; `src/_astro/src/islands/GameScreen.tsx#recordTurnResult`; server inbox from `src/_elysia/app/src/sessions/manager.ts`. |
| 4 | Seasonal position visible before a sale | unmet | No frontend component reads the seasonal factor; the price board only shows change vs base (`market-desk.tsx:393`). |
| 5 | Store-versus-sell assumptions, never a promise | unmet | No hold-vs-sell projector; only `src/_astro/src/game/sale-estimate.ts#estimateSale`. |
| 6 | Settlement ticket itemizes every adjustment | partial | `sale-estimate.ts#estimateSale` itemizes only base/haircut/net; `src/_astro/src/game/settlement-preview.ts#settlementPreview` maps quantity/price/basis/discount/fees/net only when the engine returns those details. No grade/moisture split from the quote. |
| 7 | Keyboard-only sale, screen-reader readable | partial | Native controls + focus trap (`action-dialog.tsx` uses `useFocusTrap`), aria-live journal (`src/_astro/tests/game-a11y.test.ts`); no end-to-end keyboard/screen-reader sale test. |
| 8 | Same seed reproduces price path and sale outcome | met | `src/farmbench/core/rng.ts#RNG_STREAMS` markets stream; seeded `markets.ts#stepMarketPrices`; `tests/unit/consequence-single-mode-determinism.test.ts`. |

Notes: A sale surface and ticket primitives exist, but the seasonal lesson (board, band, delta, store-vs-sell) is absent.

## 02-report-day-announcement-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `src/_astro/src/components/game/info-desk.tsx#InfoDesk` renders a report-day calendar, but `manage_markets` remains a specialist form; `farm-summary.tsx#Hud` has no market chip. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog` (enable action goes through Review/confirm). |
| 3 | Result in journal/inbox and inspectable | partial | `MARKET_REPORT` notice exists in raw state (`src/farmbench/engine/market-rhythm.ts:156`), but `src/_elysia/app/src/sessions/records.ts` skips notices and the journal only records submitted calls (`GameScreen.tsx#recordTurnResult`). |
| 4 | Four report days, bands, countdown visible | partial | Calendar strip reads report days from records/marketReport (`info-desk.tsx#reportDaysOf`), but `MARKET_REPORTS` days/bands (`market-rhythm.ts#MARKET_REPORTS`) are not projected and there is no countdown chip. |
| 5 | Reports-enabled state always displayed; one enable action | unmet | `marketReport` exists only when enabled (`src/farmbench/engine/observe.ts:2147`) and is not rendered as a state pill; no toggle UI. |
| 6 | Post-report card attributes change and new close | unmet | No card; only notice text in the unrendered observation; no old/new close or exposure attribution. |
| 7 | Player who does nothing gets the result in the journal | unmet | Journal only records submitted calls; notices are not inbox entries. |
| 8 | Same seed reproduces report steps | met | `market-rhythm.ts#reportStepBps` uses `uniform(seed,'markets.report',...)`; `tests/unit/engine/market-rhythm.test.ts` "report steps are seeded and bounded". |

Notes: The rhythm engine is complete and tested, but the UI has no state pill, countdown, briefing or result attribution.

## 03-cash-bid-weight-advice-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Bid/weight reads are only a `manage_markets` form (`src/farmbench/tools/registry/market-rhythm.ts`); livestock sale is guided (`src/_astro/src/game/action-catalog.ts#DEFINITIONS`). |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; `GameScreen.tsx#recordTurnResult`. |
| 4 | Bid shows age, spread, unit, buyer before use | partial | A lot-bound bid returns quote/spread/unit (`market-rhythm.ts:140`; `tests/unit/engine/market-rhythm.test.ts` "lot-bound bids report the sale quote, unit, spread..."); no bid board, no age or buyer. |
| 5 | Weight advice states thresholds/reason and can be ignored | partial | `market-rhythm.ts#weightClassAdvice` returns class/advice/target; the herd page shows only average weight (`src/_astro/src/components/game/animals-desk.tsx#HerdPage`); advice is tool text only. |
| 6 | Net after hauling, fees and shrink before the sale | partial | Haul wizard shows handling and a moisture dock (`src/_astro/src/game/haul-plan.ts#haulEstimate`); the sale estimate shows only the standing/grade haircut (`sale-estimate.ts#estimateSale`); no shrink or commission lines. |
| 7 | Stale or mismatched bid can never settle | partial | Bids are read-only and `sell_spot` settles from the engine quote, not a bid, so no bid settles - but no freshness state or stale-bid guard is shown. |
| 8 | Same seed produces the same bids and advice | met | `market-rhythm.ts#cashBidCents` is seeded; weight advice is deterministic; `market-rhythm.test.ts` "cash bids are noisy but bounded around the spot price". |

Notes: Engine bid/weight reads exist, but the player still experiences them as inbox text.

## 04-price-spike-event-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Guided sale exists and the market desk now shows the spike event and multiplier (`market-depth.tsx#MarketEventBoard`); choosing which outlet to sell through is still a tool form. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`; the sale result is recorded. |
| 4 | Magnitude, age, remaining duration before selling | partial | `desks.market` now projects active events with severity and phases remaining plus `spikeMultiplier` (`protocol.ts#MarketEventView`, `observation.ts#marketEventViews`); age is not shown. |
| 5 | Ticket separates spike adjustment from base price | unmet | `settlement-preview.ts#settlementPreview` has no spike/base line; the sale result carries no split. |
| 6 | UI never claims a spike price is guaranteed | partial | No spike UI makes a false promise, but nothing warns of reversion either; the temporary nature is not surfaced. |
| 7 | Event appears and resolves without colour or motion | partial | The event board lists events with severity text and days left (`market-depth.tsx#MarketEventBoard`); resolution still relies on the next context refresh and there is no dedicated resolve notice. |
| 8 | Same seed produces the same event and bumped close | met | Seeded events (`src/farmbench/engine/events.ts#rollEvents`); `tests/unit/engine/p0-markets-core-integrity.test.ts` "price spikes bump the close...". |

Notes: The engine spike is real and tested, but the report's entire visual surface is missing.

## 05-supply-shock-pricing-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `order_input` is a guided action; shock/quote detail is only tool output. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Shocked input shows multiplier, category, expected end | unmet | `src/_astro/src/components/game/shop-dialog.tsx` has no prices; the input-price list shows only price/change (`market-desk.tsx:349`); no shock badge. |
| 5 | Quote drawer explains the final price line by line | unmet | No quote drawer; `get_input_market` is rendered as inbox text. |
| 6 | Rationing/substitutes before order, partial-fill preview | partial | Order result details carry `rationingPct`, `substituteUsed`, requested/fulfilled (`src/farmbench/engine/input-market.ts:1016`); no rationing panel or substitute choice. |
| 7 | Margin card shows shock effect on enterprise profitability | unmet | No enterprise margin projection; `Hud` shows cash/debt/NAV only. |
| 8 | Same seed produces the same shocks and quotes | met | `RNG_STREAMS` supply.shocks stream; `tests/unit/w1-input-market.test.ts` "supplier quote matches the seeded order price and shock outcome"; `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` "shock duration, price, rationing, substitutes and expiry". |

Notes: The engine exposes shock, rationing and substitute data; no shock surface exists in the UI.

## 06-macro-coupling-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Order input is guided; the coupling read is tool output only. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Adjusted quote shows reference, move, beta, final price | partial | Order result details include `priceIndexId`, `commodityMovePct`, `betaCommodity`, `betaEnergy`, `unitPriceCents` (`src/farmbench/engine/input-market.ts:1006`); shown as flat preview details, with no breakdown view and nothing on the shop/price board. |
| 5 | Unlinked input labelled honestly | partial | `input-market.ts#macroCouplingReadout` returns null betas and a 0 energy move; `tests/unit/w1-input-market.test.ts` "unindexed quotes mark macro terms as unavailable"; no neutral UI note. |
| 6 | Margin card shows the two-sided effect | unmet | No enterprise margin view. |
| 7 | Hiding the coupling explanation never changes the price | unmet | No hide control exists, so this cannot be demonstrated. |
| 8 | Same seed produces the same moves and quotes | met | Seeded markets stream; `w1-input-market.test.ts` "indexed quotes disclose the applied macro terms". |

Notes: Coupling math and the honest unlinked readout exist server-side; the UI only exposes flat key/value details.

## 07-price-forecast-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `submit_forecast`/`get_forecast_calibration` are specialist actions; `info-desk.tsx` shows a forecast-skill audit. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Forecast shows commodity, unit, target day, point, range | partial | `MarketingSignals` shows topic/value/horizon/resolved/error (`src/_astro/src/components/game/market-depth.tsx:429`); no unit, target day, or p10/p90 range. |
| 5 | Pending never shown as scored; unscorable labelled | partial | Rows show open/resolved/error; there is no "not scored: no price" label. |
| 6 | Calibration card explains the score in plain language | partial | InfoDesk mean-error table with caption and caution (`info-desk.tsx:734`); no MAE/RMSE/bias explainer or "what this means" expander. |
| 7 | Forecast to sale plan/order only via a confirmed action | unmet | No forecast-aware action; `set_marketing_plan` is an unrelated tool form. |
| 8 | Same seed produces the same closes and scores | met | Seeded markets stream (`src/farmbench/core/rng.ts#RNG_STREAMS`); determinism test. |

Notes: Forecast output is partly visible, but there is no studio, range feedback, per-forecast status or plan link.

## 08-advice-rumour-price-signal-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Advice request is a `get_advice` form; attaching a signal is a free-text `signalRef` extra input (`src/_astro/src/game/action-catalog.ts:337`). |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Source shows accuracy, bias, lag, cost, topics before request | partial | The engine source list returns accuracy/bias/cost/lag/ownerHours/conflict (`src/farmbench/tools/registry/info-advice.ts:361`); `info-desk.tsx:646` renders only advice reads, not source cards. |
| 5 | Provisional never presented as usable advice | partial | Expiry day is shown; there is no `decisionUsable`/provisional label (stale is flagged only in `MarketingSignals`, `market-depth.tsx:419`). |
| 6 | Stale, forged or wrong-crop signal cannot attach | met | `src/farmbench/engine/market-advice.ts#adviceSaleDecision` rejects unknown/stale signals; wrong crop is rejected in `markets-tool-sell-spot.ts:173`; `tests/market-advice-settlement.test.ts`. |
| 7 | Adjustment shown before sale, echoed on ticket | partial | The sale result carries `advicePriceMultiplier`/`capBps` (`markets-tool-sell-spot.ts:705,910`) and a ledger memo (`market-advice.ts#adviceSaleMemo`); preview details only, no signal picker or ticket line. |
| 8 | Rumours show reliability band and origin | unmet | No rumour/grapevine UI under `src/_astro/src`, though `src/farmbench/engine/info-network.ts` models them. |
| 9 | Same seed produces the same signals and adjustments | met | Advice RNG stream (`RNG_STREAMS`); seeded delivery tests in `tests/market-advice-settlement.test.ts`. |

Notes: Signal safety is enforced in the engine, but the information desk, rumour feed and signal picker are absent.

## 09-futures-margin-liquidation-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `buy_futures`/`close_position`/`deposit_futures_margin` are tool forms; the position book is read-only (`src/_astro/src/components/game/market-depth.tsx#PositionBook`). |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Opening previews margin, fees, call price, worst case | partial | `buy_futures` returns `notionalCents`, `marginCents`, `feeCents` (`src/farmbench/tools/registry/markets.ts:1230`); no call price or worst-case projection. |
| 5 | Margin call shows amount, deadline, consequence | partial | `PositionBook` flags `marginCallRisk` with a gauge (`market-depth.tsx:523`); the engine notice carries deadline/consequence (`src/farmbench/engine/market-system.ts:1270`) but is not rendered; no amount and no call dialog. |
| 6 | Nightly mark/P&L in journal and statement | partial | Marks/margin are visible in `PositionBook` and the IntegrityDesk table (`integrity-desk.tsx:508`); no nightly journal line and no futures statement view. |
| 7 | Liquidation receipt and balanced cash/NAV story | unmet | The engine liquidates (`market-system.ts:1278`) and posts notices, but there is no receipt model or UI. |
| 8 | Hedge link shows physical lot and combined net | unmet | No lot link in `FuturesPositionView` (`src/_elysia/app/src/protocol.ts:660`) or in the UI. |
| 9 | Same seed produces the same marks and call timing | met | Seeded markets/marks; `tests/unit/engine/p0-markets-core-integrity.test.ts` "futures expiry drives the quote... margin calls are reachable". |

Notes: Position/margin readouts and engine enforcement exist; the call-to-liquidation narrative (dialog, receipt, hedge link, statement) does not.

## 10-futures-curve-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Futures actions are tool forms; the market desk now renders a forward curve board (`market-depth.tsx#FuturesCurveBoard`) from the engine quotes. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Every futures order and position shows its expiry | partial | The order form has an expiry field, but `PositionBook` omits `expiryDay`/`expiryYearIndex` (`market-depth.tsx:517`). |
| 5 | Curve board shows real term structure or says none exists | met | `desks.market.futuresCurve` projects spot plus +30/+60/+90/+180d quotes per crop via the engine's `futuresQuoteCents`, and `FuturesCurveBoard` renders the table or an empty state; server test in `tests/observation.test.ts`. |
| 6 | Carry shown net of storage and fees with assumptions | unmet | Carry is inside `src/farmbench/engine/markets.ts#futuresQuoteCents`, but no calculator or assumptions are shown. |
| 7 | Rolling previews both legs and net | partial | `roll_futures` reports the two-quote spread (`advanced-systems.ts:1470`; `tests/unit/engine/enh-futures-roll.test.ts`); no roll dialog or net preview. |
| 8 | Same seed produces the same curve and convergence | met | Seeded futures pricing; `tests/unit/engine/enh-futures-curve.test.ts`; determinism test. |

Notes: Term-structure math and tooling exist; the curve board, carry calculator, position expiry card and roll UX do not.

## 11-options-pricing-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `get_options`/`open_option`/`settle_option` are tool forms; `PositionBook` shows option rows only. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Ticket shows premium, intrinsic, time value, breakeven, max loss | partial | `PositionBook` shows premium/mark (`market-depth.tsx:577`); the engine computes intrinsic/time value (`src/farmbench/engine/options.ts#optionIntrinsicValueCents`, `#optionTimeValueCents`); no ticket, breakeven or max-loss display. |
| 5 | Days to expiry and decay visible while open | partial | Position status is shown; no days-left or time-value-remaining line (`OptionPositionView` has no expiry, `protocol.ts:675`). |
| 6 | Short option shows margin and any call with amount/deadline | partial | Option expiry is a deadline (`observe-alerts.ts` option:expiry / `settle_option`) and engine posts short margin calls (`market-system.ts:1887`); option rows show no margin and no call amount. |
| 7 | Settlement receipt with net cash effect | partial | `settle_option` output lands in journal/inbox; `SettlementDesk` can itemize ticket fields (`settlement-desk.tsx#SettlementDesk`); no dedicated option receipt. |
| 8 | Same seed produces the same premiums, marks, expiry outcomes | met | `RNG_STREAMS` options stream; `tests/unit/engine/negotiation-options-marketing.test.ts` premium/margin/settlement tests. |

Notes: The options engine is rich and tested; the UI is a summary list with no chain, ticket, payoff, decay or call flow.

## 12-limit-order-price-provenance-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | `place_limit_order` is a specialist form; no orders panel. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | partial | Placement is journaled; nightly fills/expiry happen in the engine (`p0-markets-core-integrity` "resting limit orders fill...") with no journal/inbox card. |
| 4 | Every price shows source and as-of day on request | partial | Lot quality shows `priceSourceId` and "Quote as of day" (`src/_astro/src/game/lot-quality.ts:199,205`); the price board shows no provenance (`market-desk.tsx:393`). |
| 5 | Provisional estimate labelled everywhere | partial | `MoneyValue` estimate tags on buyer/settlement estimates (`market-depth.tsx:293`); quoted prices carry no provisional register label. |
| 6 | Order lifecycle visible with a reason per state change | unmet | `parkedOrders` is projected (`src/farmbench/engine/observe-views.ts:959`) but never rendered (`SalesDeskView.parkedOrders`, `protocol.ts:787`); no history. |
| 7 | Fill produces a real ticket with itemized fees and net | partial | SettlementDesk receipt + reconciliation (`settlement-desk.tsx:415`, `src/_astro/src/game/ticket-reconcile.ts#reconcileTicket`); no order-linked fill ticket. |
| 8 | If fills are unimplemented, say so and never fake a fill | partial | The fill engine exists (`market-system.ts`, p0 test); the UI never states that fills happen at the Night close and shows no order state. |
| 9 | Same seed produces the same closes and fill outcomes | met | Seeded markets; `p0-markets-core-integrity.test.ts` "resting limit orders fill at the engine close and unfilled orders expire". |

Notes: Orders are placed and filled by the engine, but the player cannot see an order after submission.

## 13-grain-grade-haircut-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | met | Market desk saleable lots with grade/factors (`market-depth.tsx#SaleableLots`), guided sale (`grain-sale-wizard.tsx`), settlement desk (`settlement-desk.tsx`). |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`; `game-flows.tsx#SettlementTicket`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Every lot shows grade and the factors behind it | partial | Saleable lots show grade + quality detail (`src/_astro/src/game/lot-quality.ts#lotQuality`); `TurnContext.inventory` still aggregates away grade/moisture (`src/_elysia/app/src/sessions/observation.ts:691`); storage desk shows only risk lots. |
| 5 | Discount is its own ticket line | met | `settlement-desk.tsx#SettlementDesk` Discount row; `sale-estimate.ts#estimateSale` haircut row; `tests/unit/engine/p0-grain-quality-integrity.test.ts` "settlement ticket shows a real grade line...". |
| 6 | Buyer comparison uses the same lot and every deduction | partial | `lot-quality.ts#buyerComparison` exists and is tested (`src/_astro/tests/lot-quality.test.ts`), but `MarketDesk` passes no lot to `BuyerBoard` (`market-desk.tsx:482`); it models only the standing multiplier, not grade/other deductions. |
| 7 | Same lot never shows two conflicting grades | partial | One `grade` in the saleable projection (`observe-views.ts:839`) and a separate storage-lot grade (`protocol.ts:826`); no authoritative-grade rule or defect flag. |
| 8 | Improvement actions show cost, expected grade, break-even | unmet | No cleaning/drying grade projection; actions are generic storage tools. |
| 9 | Same seed produces the same buyer grade and settlement | met | Seeded crop.quality stream; `p0-grain-quality-integrity.test.ts` grade/settlement tests. |

Notes: Grade and discount are legible on lots and tickets; buyer comparison is unwired and improvement economics are absent.

## 14-moisture-shrink-drying-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Wet sale via guided haul/settle (`haul-settle-wizard.tsx`), storage desk moisture; drying is a `manage_storage` action form. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Wet-vs-dry comparison shows every cost and break-even moisture | unmet | No comparison component; only the drying offer in `src/_astro/src/game/haul-plan.ts:64`. |
| 5 | Ticket separates shrink bushels, drying fees and net | partial | `settlement-preview.ts#settlementPreview` collapses shrink/drying into one Discount row; `settlement-desk.tsx` Discount row; net is shown. |
| 6 | Wet lot shows a spoilage clock and next action | partial | Wet-holding hours/limit and wet/heating flags on saleable lots (`lot-quality.ts`) and storage desk (`storage-desk.tsx:259`); no clock and no next-action buttons beyond quick actions. |
| 7 | Moisture number matches between lot and sale preview | partial | Moisture shown in saleable lots (`market-depth.tsx:133`) and the haul wizard lot list (`haul-settle-wizard.tsx:157`); absent from `estimateSale` ticket rows. |
| 8 | Same seed produces the same moisture, dryer capacity, settlement | met | Deterministic `src/farmbench/engine/drying.ts`; `tests/unit/engine/drying.test.ts`, `harvest-moisture.test.ts`; crop.quality stream. |

Notes: Wet-lot risk data is visible, but the dry-or-sell decision, dryer workspace and shrink/fee ticket lines are missing.

## 15-mycotoxin-phi-downgrade-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Saleable lots and storage desk surface PHI/mycotoxin/traceability; spray/lab/divert actions are tool forms. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | PHI clock visible before spraying and harvesting | partial | Spray-label PHI days in the Crop desk (`crop-desk.tsx:516`) and a stage window in the Pest desk (`pest-desk.tsx:174`); no application-date countdown or harvest-dialog warning (engine `phiUntilDay`, `src/farmbench/engine/application-constraints.ts:305`). |
| 5 | Wet-held lot shows mold-risk estimate and two next actions | partial | Mycotoxin index, wet hours and sample-grade flags are shown (`lot-quality.ts:141`; `storage-desk.tsx`); no two-action risk card. |
| 6 | Residue failure/downgrade changes buyer response and settlement visibly | partial | Settlement receipt has discount lines and inbox shows rejection codes; no attribution or residue result card (`explainCode` covers a few codes). |
| 7 | Traceability gaps named individually with a fix | partial | `traceable:false` and provenance id shown (`lot-quality.ts:180`); no per-document gaps or fix links; engine gate `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock`. |
| 8 | Same seed produces the same mold risk, test results, buyer responses | met | Seeded crop.quality/lab streams; `p0-grain-quality-integrity.test.ts` mycotoxin/wet-lot tests. |

Notes: Compliance state is visible at the lot level, but there is no PHI clock, mold-risk action card, residue card or rejection letter.

## 16-test-weight-protein-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Quality is visible on saleable lots; `sample_lot` and specialty contracts are tool forms. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Harvest sample shows test weight, protein, band, sample time | partial | Test weight/protein lines and gauges (`src/_astro/src/game/lot-quality.ts:109,115`); no band and no sample timestamp. |
| 5 | Band ladder shows the price effect of each band | unmet | No band-ladder component; premiums exist only in engine/catalog data. |
| 6 | Segregation warns about value lost before blending | partial | `lot-quality.ts#mixingWarning` names bin-mixing dockage; no value-lost figure and no routing action. |
| 7 | Malting contract shows requirements/penalties before signing | partial | `get_specialty_terms`/`sign_specialty_contract` tool forms (`markets-specialty.ts`); engine settles the premium (`tests/unit/engine/enh-malting-contract.test.ts`); no summary card. |
| 8 | Settlement ticket applies the band the player saw | unmet | No band line in `settlement-preview.ts` or the settlement desk. |
| 9 | Same seed produces the same samples, bands, settlements | met | crop.quality stream; `p0-grain-quality-integrity.test.ts` "realized test weight and protein are stored and readable". |

Notes: Quality readings reach the lot card, but bands, segregation value and contract terms have no dedicated UI.

## 17-stored-quality-aging-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Storage desk has bin/risk views; nightly quality changes are not surfaced. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Every bin shows grade, moisture, temperature, days held, value | partial | Structure cards show capacity/condition/risk (`storage-desk.tsx:206`); the risk-lot table shows moisture and held days (`storage-desk.tsx:285`); no grade/temperature/estimated value per bin. |
| 5 | Nightly quality change in journal with reason and value effect | unmet | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` mutates lots but emits no notice; journal records only submitted calls. |
| 6 | Sell-or-hold projector includes quality loss | unmet | No projector; only `sale-estimate.ts#estimateSale`. |
| 7 | Drying shows cost and expected grade recovery before commitment | partial | `manage_storage` dry_batch preview returns cost/shrink (`storage.ts:1996`, `drying.ts#estimateDrying`); no expected grade recovery. |
| 8 | Settlement uses regraded value and the ticket shows it | partial | SettlementDesk receipt fields + reconciliation (`settlement-desk.tsx`); no original-vs-applied grade line. |
| 9 | Same seed produces the same nightly quality path and settlement | met | Deterministic `advanceStoredCropQuality`; storage/crop-quality tests; RNG streams. |

Notes: Bins and risk flags are partly legible; aging is invisible until sale and no hold-vs-sell projection exists.

## 18-milk-components-scc-farmer.md
Status: in-progress
| # | Criterion (short) | Result | Evidence / missing surface |
|---|---|---|---|
| 1 | Core task without JSON or tool name | partial | Collect/sell are guided (`action-catalog.ts`) and the herd page shows production (`animals-desk.tsx#HerdPage`); milk-check reads are only `milk_test` text. |
| 2 | Expensive/irreversible action has preview + confirmation | met | `action-dialog.tsx#ActionDialog`. |
| 3 | Result in journal/inbox and inspectable | met | `journal-panel.tsx#JournalPanel`. |
| 4 | Milk check preview itemizes components, SCC, grade, hauling, net | unmet | No priced-check component; `milk_test` is text only (`observability.ts:1528`); the herd page shows product units/weight/lactation, no tank or SCC. |
| 5 | Cold-chain break shows spoilage estimate before sell/dump | unmet | Engine has `src/farmbench/engine/dairy-operations.ts#tankDumpShare` and `#milkSpoilageShare`, but no UI projection. |
| 6 | SCC changes show cause and trend | unmet | No SCC trend in the UI; engine SCC pricing in `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt`. |
| 7 | Milk and block both saleable routes with costs | partial | Milk sale chore and `process_value_added` tool form; no comparison of value, time or fees. |
| 8 | Spoiled load cannot silently pay full price | partial | Engine grades/dumps warm milk and blocks high-SCC milk (`dairy-operations.ts:757`); `tests/unit/engine/enh-milk-shipment-pricing.test.ts` aggregates SCC/grade; no statement line in the UI shows the deduction. |
| 9 | Same seed produces the same components, SCC, settlement | met | dairy RNG stream (`RNG_STREAMS`); `enh-milk-shipment-pricing.test.ts` per-lot multiplier tests. |

Notes: The dairy engine prices components, SCC and spoilage; the dashboard has no tank card, milk check, SCC trend or cold-chain alert.

## Progress (2026-12-13)

- **Ledger:** no `LEDGER.json` entry for this path (walkthroughs are not in the ledger).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`): market board v2; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell.
- **Still open:**
  - all 18 sub-reports remain open (18 in-progress); the walkthrough's own tables count 56 met, 69 partial and 26 unmet criteria.
  - A sale surface and ticket primitives exist, but the seasonal lesson (board, band, delta, store-vs-sell) is absent.
  - The rhythm engine is complete and tested, but the UI has no state pill, countdown, briefing or result attribution.
  - The engine spike is real and tested, but the report's entire visual surface is missing.
  - The engine exposes shock, rationing and substitute data; no shock surface exists in the UI.
  - Forecast output is partly visible, but there is no studio, range feedback, per-forecast status or plan link.
  - Signal safety is enforced in the engine, but the information desk, rumour feed and signal picker are absent.
  - ...and 12 more per-report Notes lines in the walkthrough above.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
