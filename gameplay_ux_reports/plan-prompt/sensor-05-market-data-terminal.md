# Market-data terminal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/sensor-05-market-data-terminal.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the marketing signals card already shows an advice value with its band, accuracy, bias and a stale flag, but the terminal's coverage, the 1% sale cap and any terminal-backed label are absent, and the sale preview cannot show the advice shift it will feed into settlement.

## What the prompt asks for

- Buy and install one farm-wide terminal with price, accuracy, focus scope, install hours and lifetime visible; no field binding.
- Tighten advice error only for covered market sources - never hidden prices, never a caller override.
- Keep advice honest: a fresh signal may shift a sale quote by a capped amount (about 1%), and the UI shows the cap and an "advice, not price" disclaimer.
- Change at least one real marketing decision, such as sale timing on a report day, and let the player see the feed is active.
- Post the purchase once, persist through the year boundary, count residual in NAV once, and make clear it never becomes a price authority.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Terminal in a shop with price, accuracy, focus chips, farm-wide note | no | no | no | No sensors tab (`shop-dialog.tsx:8-33`); `buy_sensor` is a humanised specialist form (`action-catalog.ts:1250-1264`) |
| Farm-wide install, no field | partial | yes | partial | Farm-wide devices skip the field requirement (`info-economy.ts:305-311`); the form never says why no field is asked |
| Duplicate terminal refused kindly | partial | partial | no | `DUPLICATE_SENSOR` from the engine (`info-economy.ts:325-340`) surfaces as a banner sentence |
| Advice band on covered reads with a terminal-backed label | partial | partial | no | Marketing signals show value ± band, accuracy, bias and expiry (`market-depth.tsx:494-523`); no coverage or terminal-backed badge exists |
| Coverage matrix of market sources | no | no | no | No covered/not-covered view; the info slice carries `coveredSourceIds` (`observe.ts:3459-3466`) but the UI ignores it |
| Capped advice shift and "advice, not price" in the sale preview | no | partial | no | The sale preview is the engine net quote (`sale-estimate.ts:10-48`); `capBps` is published by advice (`info-advice.ts:333`) but never read by the client |
| Report-day calendar tied to marketing | partial | partial | no | A 14-day report strip lives in the Info desk (`info-desk.tsx:699-731`), not on the marketing card or sale screen |
| Active feed observable | partial | partial | no | Subscription list with expiry warning (`info-desk.tsx:580-644`); no active chip on the marketing card |
| Persist and count residual once in NAV | partial | partial | no | Sensors persist in `info.sensors`; the `sensors` NAV bucket exists (`observability.ts:1417`); no `residualCents` is published (`info-desk.tsx:246-264`) |
| Never a price authority | partial | partial | no | The sale wizard says the final grade, dockage and fees settle later (`grain-sale-wizard.tsx:82`), but the advice cap is never mentioned |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The cap is invisible: `ADVICE_SALE_PRICE_CAP_BPS = 100` (`market-advice.ts:68`) is returned as `capBps` on delivered signals (`info-advice.ts:333`) and a grep of `src/_astro/src` finds no consumer, so the player cannot tell a 1% nudge from a price promise.
- No coverage matrix: `coveredSourceIds` is in the info projection (`observe.ts:3459-3466`) and the subscription catalog (`info-subscriptions.ts:32-90`), but no screen says which market sources the terminal improves.
- The advice card has no delivered date, no terminal-backed badge, and no "this is advice, not the price" line; freshness is only the word `stale` after expiry (`market-depth.tsx:517-519`).
- The sale preview never separates the engine quote from the advice shift, so the capped influence is unobservable at the moment of decision (`sale-estimate.ts:10-48`).
- Report days are buried in the Info desk and not linked to the marketing card or a sale decision (`info-desk.tsx:699-731`).
- No uncovered-source state ("the published band applies") and no expired-terminal state with a replace action.
- The terminal is missing from the public sensor JSON (`catalog/data/sensors/sensors.json` lists only the probe, station and yield monitor), so no shop row is possible.

## Proposed UX

- **Shop -> Sensors & Information:** a terminal card - "Market-data terminal", $120, "tighter market advice", focus chip "market advice", "farm-wide - no field needed", 0.5 owner hours, ~5-year life - plus the line "advice only: it never sets the price".
- **Marketing card on the Market desk:** a `terminal-backed` or `default band` chip, the covered-source count, the freshest advice with delivered date and status word, and a link to the coverage matrix and report days.
- **Coverage matrix:** market sources down the side (price, basis, HTA, options, supply shock) and `covered / not covered`, so the player knows exactly what improved; uncovered rows say "published band applies".
- **Sale preview:** three labelled lines - engine quote, `advice +1% (cap)` with the cap written out, final estimate - and the disclaimer "Advice can be wrong; the market price is set at settlement."
- **Report-day calendar** on the marketing card: upcoming reports, affected crops and a "time the sale" action that opens the sale wizard on the chosen lot.
- **Stale or expired advice:** "This signal expired on day 198 - it cannot move the sale", with Request a fresh read and, for an expired terminal, Replace.
- Primary flow: marketing card -> advice band -> coverage -> report day -> sale preview with cap -> settle -> ticket shows the capped shift beside the final price.

## Data and server needs

- An `AdviceCoverageView`: source id, covered boolean, terminal multiplier, delivered day and expiry, from `info` (`observe.ts:3459-3510`).
- `capBps` on the marketing signal and on the sale estimate so the preview can print the cap and the capped shift (`market-advice.ts:68`, `info-advice.ts:333`).
- A `terminalBacked` flag per advice read derived from `marketSensorMultiplier` (`info-sensors.ts:241-247`).
- Report days already flow through the bounded `marketReport` desk (`observation.ts:623`); expose them to the marketing card.
- Publish the market terminal row in `catalog/data/sensors/sensors.json`.
- `residualCents` for the terminal in the NAV projection (`observability.ts:1417`).

## Accessibility

- Prices and bands carry units and tabular figures; the cap is written as text ("+1% maximum"), not only implied.
- Coverage is text plus icon plus colour.
- Advice freshness is a date plus a text status, not a colour.
- The sale preview labels each line (quote / advice / estimate) so the three numbers are distinguishable without colour.
- Dialogs trap focus, the receipt is announced, and reduced motion stops ticker animation.

## Player mental model and learnability

- **Prerequisites:** the student knows prices move and that advice is a tip, not a guarantee.
- **Likely misconception:** the terminal gets better prices. It improves advice fidelity, capped at about 1%, and never becomes a price authority.
- **First success:** install it, then compare a covered and an uncovered advice read and see only the covered band tighten.
- **Teaching order:** the advice band, source coverage, the cap, sale timing, then settlement.
- **Safe practice:** the sale preview shows the capped shift and the disclaimer before any sale.

## Usability risks

- **Expecting a guaranteed higher sale price** - prevention: the disclaimer and the written "+1% maximum"; recovery: the settlement ticket shows the engine quote the advice fed into.
- **Thinking an uncovered source improved** - prevention: the coverage matrix and a `not covered` badge; recovery: the published band applies unchanged.
- **Acting on stale advice** - prevention: freshness date plus text status; recovery: request a fresh read.
- **Buying a second terminal** - prevention: the marketing card and My sensors show the existing one; recovery: no cash taken.

## Emotional experience and pacing

- **Before:** savvy curiosity about a sharper wire.
- **During:** measured anticipation on a report day.
- **After:** satisfaction from good timing, and honesty when the advice was wrong.
- **Peak and ending:** the sale preview with the capped shift is the peak; the settlement ticket is the ending. Remove overconfidence.

## Juice and feedback moments

- **Terminal installed** (level 1): the marketing card gains the terminal-backed chip; reduced motion: same; sound: none.
- **Advice read arrives** (level 2): the band tightens and the delivered date stamps; reduced motion: instant; sound: ticker, opt-in.
- **Sale settled** (level 3, first timed sale of the season): the ticket shows the capped shift beside the final price; reduced motion: final values; sound: cash, opt-in.

## Open questions

- Does a 1% cap feel meaningful, or like a rounding error?
- How do we show that advice was wrong without making the terminal feel useless?
- Should report days be forecast ahead or discovered on the day?

## Acceptance criteria

- [ ] A student can buy and install a farm-wide terminal without picking a field, and without reading JSON or a tool name.
- [ ] Covered advice reads show a tighter band and a terminal-backed label; uncovered sources do not.
- [ ] The sale preview shows the capped advice shift and an "advice, not price" disclaimer.
- [ ] The terminal changes a real timing decision and the active feed is observable.
- [ ] A duplicate purchase is refused without taking cash.
- [ ] The terminal persists through the year boundary, is counted once in NAV, and never becomes a price authority.

## Core dependencies (out of scope)

- Hidden prices, advice noise, multipliers, the sale-price cap and residual valuation are engine-owned; the UI displays the published band and cap.
- Sensor catalog rows and advice sources are content; the UI reads them.
- Settlement price authority stays with the market system; the terminal only improves advice fidelity.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-07-inputs-water-and-sensors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: amendment profile drawer/picker, diesel depot, variety chooser, irrigation receipts, nutrient advice, water service in the wizard.
- **Still open** (this report's own Gaps):
  - The cap is invisible: `ADVICE_SALE_PRICE_CAP_BPS = 100` (`market-advice.ts:68`) is returned as `capBps` on delivered signals (`info-advice.ts:333`) and a grep of `src/_astro/src` finds no consumer, so the player cannot tell a 1% nudge from a price promise. - still open
  - No coverage matrix: `coveredSourceIds` is in the info projection (`observe.ts:3459-3466`) and the subscription catalog (`info-subscriptions.ts:32-90`), but no screen says which market sources the terminal improves. - still open
  - The advice card has no delivered date, no terminal-backed badge, and no "this is advice, not the price" line; freshness is only the word `stale` after expiry (`market-depth.tsx:517-519`). - still open
  - The sale preview never separates the engine quote from the advice shift, so the capped influence is unobservable at the moment of decision (`sale-estimate.ts:10-48`). - still open
  - Report days are buried in the Info desk and not linked to the marketing card or a sale decision (`info-desk.tsx:699-731`). - still open
  - No uncovered-source state ("the published band applies") and no expired-terminal state with a replace action. - still open
  - The terminal is missing from the public sensor JSON (`catalog/data/sensors/sensors.json` lists only the probe, station and yield monitor), so no shop row is possible. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
