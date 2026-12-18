# Market-data terminal - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/sensor-05-market-data-terminal.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the marketing signals card already shows an advice value with its band, accuracy, bias and a stale flag, and the engine already publishes the terminal's sensor multiplier, before/after bands and the 1% sale cap, but the dashboard reads none of those, has no terminal coverage view, and the guided sale estimate never shows the advice shift that settlement can apply. The settlement path does apply it when a signal is attached (`markets-tool-sell-spot.ts:700-719`, `:912-919`), so preview and settlement can differ with no explanation. The terminal also has no player-facing name: My sensors and the field strip print the public kind, which maps a market terminal to `imagery` (`info-records.ts:34-35`; `info-desk.tsx:1474-1477`).

## What the prompt asks for

- Buy one farm-wide terminal with price, accuracy, focus scope, install hours and lifetime visible; no field binding.
- Tighten advice error only for covered market sources - never for hidden prices, never as a caller override.
- Keep the advice honest: a fresh signal may shift the sale quote by a capped amount (about 1%), and the UI shows the cap and the "advice, not price" disclaimer.
- Change at least one real marketing decision, such as sale timing on a report day, and make the active feed observable.
- Post the purchase once, persist the terminal through the year boundary, count its residual in NAV once, and make clear it never becomes a price authority.
- Guided Farm: a Marketing card with advice reads and a terminal-backed chip, a report-day calendar, and a sale preview showing the capped advice shift.
- Manual: Shop -> Sensors & Information, My sensors, the marketing/advice panel, the spot sale screen, the NAV breakdown.
- AI cockpit: a trace of reading advice, noting terminal coverage, and timing a sale with the capped shift visible in the settlement preview.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop terminal card with price, accuracy, scope, hours, lifetime | no | partial | no | No sensors tab in the Shop (`shop-dialog.tsx:17-32`); `buy_sensor` is a generic form (`info-economy.ts:275-425`); the catalog row (`info-sensors.ts:84-94`) reaches the client only through `get_sensors` (`info-economy.ts:430-464`) |
| Install farm-wide, one click, no field | partial | partial | no | Buy is reached from a field or selected entity (`field-desk.tsx:1653-1670`; `selected-entity.tsx:96-101`); the engine ignores a field for a farm-wide device (`info-economy.ts:332-335`); no one-click farm-wide flow |
| Terminal-backed chip on covered advice | no | no | no | No terminal label in `market-depth.tsx` or `info-desk.tsx`; `MarketingView` carries no coverage or multiplier (`protocol.ts:1333-1338`) |
| Tighter band only for covered sources | partial | partial | no | The multiplier is applied for price topics (`info-advice.ts:545-550`) and published (`info-advice.ts:774-788`) but not rendered; the source catalog shows advisor terms with a "covered" badge from active subscriptions (`info-desk.tsx:1689-1788`, badge at `:1742-1746`) |
| Capped advice shift shown with "advice, not price" | no | no | no | The cap is engine-owned (`market-advice.ts:65`) and published on the signal (`market-advice.ts:693-739`) but trimmed from the desk view (`observation.ts:468-480`, `:620-623`); the sale preview prices from the lot quote only (`sale-estimate.ts:29-144`; `grain-sale-wizard.tsx:123-161`) while settlement applies the shift (`markets-tool-sell-spot.ts:700-719`) |
| Real timing decision, active feed observable | partial | partial | no | The advice signal card (`market-depth.tsx:1027-1069`) and report-day calendar (`info-desk.tsx:2013-2048`) exist but are not linked; a signal can be attached to a sale (`entity-options.ts:212-219`) |
| Purchase once, persists, NAV once, never a price authority | partial | partial | no | Expiry via `sensorRows` (`sensor-plan.ts:84-161`); NAV bucket is engine-side (`scoring.ts:362-381`); the Info desk residual sums record fields (`info-desk.tsx:1177-1195`, `:1500-1505`) |
| Warnings: duplicate, cash, expired, stale, uncovered | partial | partial | no | Stale advice is shown with days past expiry (`market-depth.tsx:1045-1064`); duplicate copy is generic (`language.ts:202`); no uncovered badge on a read |
| Coverage view - what the terminal improves | no | partial | no | The source catalog lists all advisors (`info-desk.tsx:1689-1788`); the Info desk coverage matrix is field-based sensor kinds, not market sources (`sensor-plan.ts:173-198`; `info-desk.tsx:1506-1549`) |
| Report-day calendar | no | partial | no | The Info desk Skill tab builds it from report records and the market report slice (`info-desk.tsx:498-520`, `:2013-2048`) |
| AI trace of advice -> coverage -> timed sale | no | no | partial | Rounds group tool names and error codes (`decision-trace.ts:94-149`; `decision-trace-panel.tsx:348-409`); no advice or cap context |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- The terminal cannot be discovered or bought deliberately: no Sensors & Information shop tab (`shop-dialog.tsx:17-32`) and no farm-wide install entry; the only route is a field's sensor button or the generic tool form.
- Nothing is terminal-backed. No read says which device tightened it, and the desk view of the marketing signal carries no coverage or multiplier (`protocol.ts:1306-1318`; `observation.ts:468-480`, `:620-623`).
- The terminal's actual effect is invisible: the multiplier is applied to price advice (`info-advice.ts:545-550`) and the result publishes `marketSensorMultiplier` plus `errorBandBeforeSensor` / `errorBandAfterSensor` for price (`info-advice.ts:774-788`), but no panel shows them.
- The cap is never shown. `adviceSignalView` publishes `capBps`, `signalExpiry`, `standingEffect` and `truthObservedAt` (`market-advice.ts:693-739`), but the marketing slice keeps only value, band, accuracy, bias, expiry and ref (`observation.ts:468-480`, `:620-623`).
- The sale preview does not show the advice shift. The guided sale prices from the lot's net quote (`sale-estimate.ts:29-144`; `grain-sale-wizard.tsx:123-161`), while `sell_spot` applies a delivered signal at settlement and publishes the multiplier and cap back (`markets-tool-sell-spot.ts:700-719`, `:912-919`); preview and settlement can therefore differ with no explanation.
- The Store-or-sell card is a futures-carry heuristic with no band, no source and no advice disclaimer (`market-desk.tsx:524-617`; `market-teach.ts:326-351`), so it can be mistaken for the paid advice read.
- An uncovered source has no "not covered - published band applies" badge; only the aggregate source table hints at coverage, and that badge is subscription-based (`info-desk.tsx:1742-1746`).
- The report-day calendar is buried in the Skill tab and is not linked to the sale screen or the advice card (`info-desk.tsx:2013-2048`).
- Stale advice shows its age but offers no "request a fresh read" action beside it (`market-depth.tsx:1045-1064`).
- An expired terminal has no visible fallback on the advice panel; the band silently reverts.
- The duplicate message is written for a field probe (`language.ts:202`), wrong for a farm-wide terminal.
- The residual NAV line is a record-field sum in the Info desk (`info-desk.tsx:1177-1195`), not the sensors NAV bucket (`scoring.ts:362-381`).
- (new) The terminal is displayed as "imagery" in My sensors and the field strip because `toSensorState` maps `market_terminal` to `imagery` (`info-records.ts:34-35`; `info-desk.tsx:1474-1477`), so the player never sees the product they bought.

## Proposed UX

- **Marketing card:** each advice read shows source in words, topic, value ± band, a delivered date, a freshness word, and either a "terminal-backed" chip or a "not covered - published band" chip; a written cap line ("advice can move the sale by at most 1%") and the disclaimer "Advice can be wrong; the market sets the price at settlement." sit under the value. A report-day strip sits beside it with the next report and the crops it affects.
- **Sale preview:** engine quote, the advice shift with its cap ("+1% maximum from advice"), the net estimate, the signal's source and freshness, and the same disclaimer; the Sell button stays disabled until the preview is shown.
- **Shop -> Sensors & Information:** the terminal card with price, accuracy ("price-advice error ×0.7"), focus chip "market advice", "farm-wide", install hours, lifetime and a details expander; Buy opens a one-click install with a receipt (cash before/after, 0.5 owner hours, lifetime end day, NAV note).
- **Duplicate path:** "You already have a market-data terminal (installed day X). One covers the whole farm." with a link to My sensors; no cash taken.
- **Coverage matrix:** market sources as rows and the terminal plus the four feeds as columns, with check marks only where coverage is real - so overlaps and gaps are obvious.
- **Terminal detail:** install day, life left, status, covered versus uncovered sources, and Replace when expired.
- **Stale and expired states:** "This signal expired on day X; it cannot move the sale" with a Request fresh read button; "terminal expired - published band applies" with Replace.
- **Empty state:** "No market-data terminal. Price advice uses the published band; a terminal costs $120 and tightens covered reads."
- **Primary flow:** advice read with a wide band -> suggestion opens the terminal card -> install receipt -> the read shows a tighter band and the terminal chip -> report day arrives -> preview shows the capped shift -> sell -> the ticket shows the shift beside the final price.

## Data and server needs

- Project `capBps`, `expiresAt`/`signalExpiry`, `standingEffect` and `truthObservedAt` from `adviceSignalView` (`market-advice.ts:693-739`) into `MarketingView` (`protocol.ts:1333-1338`); today they are dropped (`observation.ts:468-480`).
- Surface `marketSensorMultiplier`, `errorBandBeforeSensor` and `errorBandAfterSensor` (`info-advice.ts:774-788`) in the advice panel.
- Carry the advice decision into the sale preview so the estimated net matches `sell_spot`'s settlement path (`markets-tool-sell-spot.ts:700-719`); the preview currently has no advice line.
- Publish terminal-specific source coverage; `coveredSourceIds` reflects subscriptions (`observe.ts:4142-4144`) and the source catalog lists terms (`observe.ts:4157-4166`), but nothing says which sources the terminal improves.
- Expose `SENSOR_CATALOG` (`info-sensors.ts:34-95`) to the Shop projection.
- Join the residual to the NAV bucket (`scoring.ts:362-381`) instead of the Info desk record sum (`info-desk.tsx:1177-1195`).
- Type `DeskViews.information` and the market report slice (`protocol.ts:2788`, `:2791`) so the calendar and coverage cards stop re-sniffing.

## Accessibility

- Prices and bands carry units and tabular figures, and the advice shift is written out ("+1% maximum"), not only implied by a number.
- Coverage is text + icon + colour, never a check mark alone, and the matrix is a real table with row and column headers.
- Freshness is a date plus a text status, and stale advice is not carried by colour only.
- The purchase dialog traps focus, Escape closes it, focus returns to the marketing card, and the receipt is announced.
- At 360 px the coverage matrix reflows to stacked rows without horizontal overflow and every target is 44 px; Tab order is terminal card -> confirm -> receipt.
- The marketing panel is axe-clean for serious/critical violations, and the terminal-backed chip's accessible name matches its visible text ("Terminal-backed advice, +1% cap").
- Reduced motion stops ticker animation; the values, dates and cap remain.

## Player mental model and learnability

- **Prerequisites:** the student knows prices move and that advice is a tip, not a guarantee.
- **Likely misconception:** the terminal gets better prices. It improves advice fidelity, capped at about 1%, and never becomes a price authority.
- **First success:** install it, then compare a covered and an uncovered advice read and see only the covered band tighten.
- **Teaching order:** the advice band, source coverage, the cap, sale timing, then settlement.
- **Safe practice:** the sale preview shows the capped shift and the disclaimer before any sale, and the report calendar makes timing a deliberate choice.

## Usability risks

- **Expecting a guaranteed higher sale price** - prevention: the disclaimer and the written "+1% maximum"; recovery: the settlement ticket shows the engine quote the advice fed into.
- **Thinking an uncovered source improved** - prevention: the coverage matrix and a "not covered" badge; recovery: the published band is shown unchanged.
- **Acting on stale advice** - prevention: freshness date plus text status; recovery: a fresh-read request beside the stale badge.
- **Buying a second terminal** - prevention: My sensors shows the existing one; recovery: the duplicate message links to it and no cash is taken.
- **A missing quote read as $0** - prevention: "no quote for this source" with the reason; recovery: the coverage matrix shows whether the terminal covers it.

## Emotional experience and pacing

- **Before:** savvy curiosity about sharper advice.
- **During:** measured anticipation on a report day as the band tightens and the cap line sets expectations.
- **After:** satisfaction from good timing, and honesty when the advice was wrong.
- **Peak and ending:** the sale preview with the capped shift is the peak; the settlement ticket is the ending. Remove overconfidence.

## Juice and feedback moments

- **Terminal installed** (level 1): the marketing card gains the terminal-backed chip; reduced motion: same; sound: none.
- **Advice read arrives** (level 2, Guided): the band tightens and the delivered date stamps in; reduced motion: instant; sound: ticker, opt-in. Manual stays level 1.
- **Sale settled** (level 3, earned milestone in Guided): the ticket shows the capped shift beside the final price; reduced motion: final values; sound: cash, opt-in. The AI cockpit stays level 0-1 with the trace only.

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
- [ ] No raw tool name, JSON or source id appears on the marketing or sale surface; sources are named in words.
- [ ] The lot is a picker and the quantity is bounded to it; no free-text id.
- [ ] Uncovered and stale sources keep their published band and never show a tightened one.
- [ ] A test names the cap behaviour: advice moves the estimate by no more than the cap and never becomes the settlement price.

## Core dependencies (out of scope)

- Hidden prices, advice noise, multipliers, the sale-price cap and residual valuation are engine-owned; the UI displays the published band and cap.
- Sensor catalog rows and advice sources are content; the UI reads them.
- Settlement price authority stays with the market system; the terminal only improves advice fidelity.
- Which sources each terminal covers is a core rule; the UI can only display a published coverage map.
