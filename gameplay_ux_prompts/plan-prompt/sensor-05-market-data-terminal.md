# Market-data terminal - gameplay UX prompt

> Adapted from `prompts/plan-prompt/sensor-05-market-data-terminal.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"A terminal on the desk that makes the price tips I already pay for sharper." The player buys a farm-wide market terminal and watches the advice band tighten on covered market reads - while the game keeps saying, clearly, that this is advice about a price, not the price itself.

## Goals

- Let the player buy and install one farm-wide terminal with price, accuracy, focus scope, install hours and lifetime visible; no field binding.
- Tighten advice error only for covered market sources - never for hidden prices, and never as a caller override.
- Keep the advice honest: a fresh signal may shift the sale quote by a capped amount (about 1%), and the UI shows the cap and the "advice, not price" disclaimer.
- Change at least one real marketing decision, such as sale timing on a report day, and let the player see that the feed is active.
- Post the purchase once, persist the terminal through the year boundary, count its residual in NAV once, and make clear it never becomes a price authority.

## Where it appears

- **Guided Farm:** a Marketing card with advice reads and a "terminal-backed" chip; a report-day calendar; a sale preview showing the capped advice shift.
- **Manual:** Shop → Sensors & Information; My sensors; the marketing/advice panel; the spot sale screen; the NAV breakdown.
- **AI cockpit:** the trace shows the model reading advice, noting the terminal coverage, and timing a sale - with the capped shift visible in the settlement preview.

## Core loop

1. **Notice** - a market advice read shows a wide band and "covered source, default fidelity"; the Shop suggests a terminal.
2. **Buy** - the card shows price, accuracy, covered sources, install hours and lifetime. Purchase posts once.
3. **Install** - one click, farm-wide.
4. **Read** - advice cards on covered sources show a tighter band and a terminal-backed chip; uncovered sources keep their published band.
5. **Decide** - time a sale on a report day; the preview shows the engine quote, the capped advice shift and the final estimate.
6. **Keep** - the terminal ages, persists, and stays in NAV; it never supplies a price the market did not produce.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse terminal | Shop → Sensors & Information | None | Price, accuracy, focuses, lifetime |
| Buy terminal | Card | Confirmation | Cash posted once |
| Install terminal | My sensors | None | Farm-wide terminal active |
| Read advice | Marketing panel | Source, crop | Advice with band and coverage badge |
| View covered sources | Terminal detail | None | Which sources benefit and which do not |
| Preview sale | Spot sale screen | Lot, quantity | Engine quote, capped advice shift, net estimate |
| View NAV | Holdings | None | Residual counted once |
| Preview sale timing | Spot sale screen | Lot picker, quantity bounded to the lot, report day from the calendar; engine quote, capped advice shift and net estimate shown | No sale posts until confirm; the shift source is named |

## Screens and panels

- **Shop card:** name, price, accuracy, focus chips ("market advice"), "farm-wide", install hours, lifetime.
- **Marketing advice card:** source, crop, reported value, error band, delivered date, terminal-backed badge or "not covered", and the freshness note.
- **Coverage matrix:** market sources (price, basis, HTA, options, supply shock) with covered / not covered, so the player knows what improved.
- **Sale preview:** engine quote, advice multiplier with the cap ("+1% maximum from advice"), final estimate, and a disclaimer "Advice can be wrong; the market price is set at settlement."
- **Report-day calendar:** upcoming reports and which crops they affect.
- **My sensors:** terminal row with install day, lifetime, status, no field column.

## Feedback and consequences

- **Before buying:** price, covered sources, expected improvement, install hours, NAV note.
- **After buying:** receipt, terminal chip, narrower advice bands on covered reads.
- **Before selling:** the capped shift and its source; the sale is never shown as guaranteed.
- **Warnings:** duplicate terminal, insufficient cash, expired terminal, stale advice, uncovered source.
- **Honesty:** hidden prices are never shown; a stale or forged signal does not move settlement; the UI says "advice" wherever a shift is applied.
- **Deal visible before commitment:** the terminal purchase shows price, covered sources and cash after; the sale preview shows the engine quote, the capped shift and the net before the sell button is enabled.
- **In-dialog receipt:** the purchase and the sale keep their receipt on the surface - cash posted and NAV line, or the ticket with the capped shift beside the final price - not a toast.

## Progression and unlocks

- Appears when the player first pays for market advice or signs a marketing contract.
- First task: install and compare a covered vs uncovered advice read.
- Later layers: report-day timing, combining with forward contracts, and reading advice quality over a season.
- Teaching beat: "information improves decisions; it does not remove risk".

## Failure and recovery

- **Duplicate terminal:** "You already have a market-data terminal." with the existing one; no cash taken.
- **Insufficient cash:** price and cash shown.
- **Expired terminal:** advice reverts to the default band with a "replace" CTA.
- **Stale advice:** "This signal expired on day X; it cannot move the sale." with the option to request a fresh read.
- **Uncovered source:** "This source is not covered by your terminal; the published band applies."
- Every failure leaves cash, advice and sale state untouched.

## Workers and automation

- Installation consumes owner hours; the crew panel shows the duty.
- Advice feeds the marketing plan and the spot sale; the plan queue can chain "request advice → wait for delivery → preview sale".
- In the AI cockpit, the model's advice read and sale decision are shown with the multiplier source.

## Accessibility and comfort

- Prices and bands carry units and tabular figures.
- Coverage is text + icon + colour.
- The capped shift is written out ("+1% maximum"), not only implied by a number.
- Advice freshness is a date plus a text status.
- Dialogs trap focus; receipts are announced.
- Reduced motion stops ticker animation.
- **Keyboard and width:** the coverage matrix, the advice card and the sale preview are reachable by Tab in order; Escape closes the purchase dialog and returns focus to the marketing card; at 360 px the coverage matrix reflows without horizontal overflow and every target is 44 px.
- **Axe and names:** the marketing panel is axe-clean for serious/critical violations, and the terminal-backed chip's accessible name matches its visible text ("Terminal-backed advice, +1% cap").

## Player mental model and learnability

- **Prerequisites:** the student knows prices move and that advice is a tip, not a guarantee.
- **Likely misconception:** the terminal gets better prices. It improves advice fidelity, capped at about 1%, and never becomes a price authority.
- **First success:** install it, then compare a covered and an uncovered advice read and see only the covered band tighten.
- **Teaching order:** the advice band, source coverage, the cap, sale timing, then settlement.
- **Safe practice:** the sale preview shows the capped shift and the "advice, not price" disclaimer before any sale.

## Usability risks

- **Expecting a guaranteed higher sale price** - prevention: the disclaimer and the written "+1% maximum"; recovery: settlement shows the engine quote the advice fed into.
- **Thinking an uncovered source improved** - prevention: the coverage matrix and a "not covered" badge; recovery: the published band applies unchanged.
- **Acting on stale advice** - prevention: freshness date plus text status; recovery: request a fresh read.
- **Buying a second terminal** - prevention: My sensors shows the existing one; recovery: no cash taken.
- **A stale advice band drawn as fresh** - prevention: the delivered date plus text status on every band; recovery: request a fresh read before previewing the sale.
- **A missing quote read as $0** - prevention: "no quote for this source" instead of a zero, with the reason; recovery: the coverage matrix shows whether the terminal covers it.

## Emotional experience and pacing

- **Before:** savvy curiosity.
- **During:** measured anticipation on a report day.
- **After:** satisfaction from good timing; honesty when the advice was wrong.
- **Peak and ending:** the sale preview with the capped shift is the peak; the settlement ticket is the ending. Remove overconfidence.

## Juice and feedback moments

- **Terminal installed** (level 1): the marketing card gains the terminal-backed chip; reduced motion: same; sound: none.
- **Advice read arrives** (level 2): the band tightens and the delivered date stamps; reduced motion: instant; sound: ticker, opt-in.
- **Sale settled** (level 3): the ticket shows the capped shift beside the final price; reduced motion: final values; sound: cash, opt-in.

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
- [ ] The sale preview shows the engine quote, the capped shift and its source, and the "advice, not price" disclaimer before the sale.
- [ ] The lot is a picker and the quantity is bounded to it; no free-text id.
- [ ] Uncovered and stale sources keep their published band and never show a tightened one.
- [ ] A test names the cap behaviour: advice moves the estimate by no more than the cap and never becomes the settlement price.

## Core dependencies (out of scope)

- Hidden prices, advice noise, multipliers, the sale-price cap and residual valuation are engine-owned. The UI displays the published band and cap.
- Sensor catalog rows and advice sources are content; the UI reads them.
- Settlement price authority stays with the market system; the terminal only improves advice fidelity.
