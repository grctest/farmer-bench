# Market analyst - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-23-market-analyst.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The analyst is a real, priced advice source and the Market desk already shows settled prices, closing trends, seasonal bands, futures carry with a store-or-sell read, buyer standing, contracts and settlement receipts, but there is no analyst card, no request dialog that states the fee, owner-hours and one-day lag, no report reader with a confidence band and a fee line, and no marketing journal that compares the advice with what the sale actually paid.

## What the prompt asks for

- Teach the difference between a fact (today's price), a forecast (a probability) and a recommendation (someone's paid judgment).
- Show the fee, the one-day wait, the three-day freshness window and the owner-hours before the player buys advice.
- Show the analyst's honesty: it does not sell the commodity it recommends.
- Let the student compare the paid analyst with the free sources and decide whether the fee is worth it.
- Tie the report to real marketing choices: spot sale, co-op contract, basis or forward contract, and buyer reputation.
- Say explicitly when advice cannot change a settlement in this build.
- Provide the Advisors tray, request dialog, report reader, freshness chip, marketing dialog, buyer-reputation card, marketing journal and empty states.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Paid analyst with fee, lag, accuracy | partial | partial | partial | Source row `info-network.ts:116-124`; only the Info source table shows accuracy/bias/cost/lag `info-desk.tsx:1670-1790` |
| Compare paid vs free sources | partial | partial | no | Same source table; no side-by-side tray, no "what you get" line per source, no request from the card |
| Request dialog with fee, lag, owner-hours | no | no | no | `get_advice` form has topic, a free-text source id and signalRef only `action-fields.ts:740-747`; hours are charged in `info-advice.ts:499-510` |
| Report reader with confidence band | partial | partial | partial | Advice reads render as inbox cards with value ± band `info-desk.tsx:1830-1980`; a details panel at `2200-2260`; no one-page brief |
| Fact vs forecast vs recommendation | partial | partial | no | Price board shows settled quotes `market-desk.tsx:810-880`; store-or-sell card is a local heuristic labelled "not a promise" `market-teach.ts:329-354`; no source recommendation shown beside the fact |
| Freshness chip with exact date | partial | partial | no | Expiry day in the read card `info-desk.tsx:1878-1880`; the pinned marketing signal turns amber and says "stale by N days" `market-depth.tsx:737-757`; no chip on the desk |
| Stale report cannot be applied | partial | partial | partial | `STALE_ADVICE` is enforced server-side `info-advice.ts:318-335`; the UI has no disabled apply buttons with "request a fresh read" |
| Marketing dialog with the report pinned | partial | partial | no | Guided sale wizard `grain-sale-wizard.tsx:100-270`; Marketing signals `market-depth.tsx:687-760`; the report is not pinned beside the price ladder |
| Buyer reputation card | partial | partial | no | BuyerBoard bands and standing `market-depth.tsx:255-340`; BuyerCard; no "what it changes about terms" explainer |
| Marketing journal: advice vs sale | no | no | no | Advice outcomes exist as `outcomeToDate` `observe.ts:4190-4225`; no journal joins an advice read to the sale it informed |
| "Information only in this season" label | no | no | no | The tool returns `advisoryOnly` `info-advice.ts:730-800`, but no surface prints it |
| Fee shown in the ledger/report | partial | partial | no | Generic settlement receipt on the action `action-dialog.tsx:983-1074`; no fee line on a report |

Legend: yes = the surface supports the requirement today; partial = a generic or indirect path exists; no = no player-facing path.

## Gaps

- No "Need a read?" card on the Market desk. The analyst exists only as a row in the Info source table (`info-desk.tsx:1670-1790`); the Market desk (`market-desk.tsx:590-1199`) never mentions advisors.
- The request control hides its price. The form is the generic `get_advice` dialog (`action-fields.ts:740-747`); the fee ($500), the owner-hours (0.25), the one-day lag and the freshness window are only discovered after the read.
- No report reader. Delivered reads are inbox cards (`info-desk.tsx:1830-1980`) with no headline, no confidence band written as words plus a range, no "what could change this" list, no buyer-reputation notes and no "what this does not guarantee" footer.
- No fee line where the read is read. Cost is shown in the read's details (`info-desk.tsx:1926-1930`) but not as "Fee charged: $500" beside the band and freshness date.
- No freshness chip with the exact date and the word "stale". `expiresDay` is printed, but the only stale language lives on the pinned marketing signal (`market-depth.tsx:749-755`).
- No apply path from a report into a sale. The sale wizard does not pin a recommendation, and the `signalRef` picker only appears when a marketing signal exists (`entity-options.ts:216-224`).
- No advice-versus-sale review. The advice read carries a forecast outcome (`observe.ts:4190-4225`) but no surface compares it with the price the student actually got.
- `advisoryOnly` and `decisionUsable` are returned by the tool (`info-advice.ts:730-800`) but no UI prints them, so a read that cannot change a settlement looks like one that can.
- No empty states for "no reports yet" or "no lots to sell" on the advisory path.

## Proposed UX

- **Need a read? card** on the Market desk, above the price board: three compact source cards - Market analyst (`$500 · report tomorrow · useful 3 days · usually right · no conflict`), Extension bulletin (`free · 3 days · solid`), Neighbour coffee (`free · tomorrow · hit or miss · 0.25 h`). Each has a one-line "what you get" and a `Request` button that states the real cost.
- **Request dialog:** topic picker (price, basis, contract, buyer standing), lot or commodity picker by name and quantity, then a deal line: `$500 fee · 0.25 owner-hours · report tomorrow · useful until day N`. The confirm button repeats the total; a subscription waiver, when active, replaces the fee with `covered by your market news plan`.
- **Report reader as its own page:** headline, the outlook with a confidence band (`likely between $4.20 and $4.85/bu`), `what could change this` list, buyer-reputation notes, a `does not guarantee` footer, and a header line with `Fee charged: $500`, the read day, the freshness date and a `pinned recommendation` chip.
- **Freshness chip** everywhere the report appears: green `fresh, 3 days left`, amber `use today`, red `stale since June 12 - request again`, with the exact date always in the accessible name.
- **Marketing dialog:** sell spot / co-op contract / direct CSA tabs with the price ladder and the pinned report recommendation beside it; applying a stale report is disabled with `Request a fresh read`.
- **Marketing journal:** one row per decision - topic, source, advice value, price at request, price at sale, difference - so the fee can be judged.
- **Buyer reputation card:** standing band, what it changes (price multiplier, terms), and how it was earned.
- Primary flow: lot ready → need a read? → request → tomorrow's report → pin to sale → sell or hold → journal verdict.

## Data and server needs

- Project advice reads more completely in `TurnContext`: value, error band, topic, subject, confidence band, `expiresAt`, `signalExpiry`, `decisionUsable`, `advisoryOnly`, `costCents`, `ownerHours`, `lagDays` (`observe.ts:4190-4225`).
- Keep the request-day price for the journal: a price signal preserves request-day market truth (`info-advice.ts:272`), so the comparison "advice versus simply selling at request time" is computable from persisted fields.
- Join advice reads to sales by `signalRef` (already accepted by `sell_spot`, `entity-options.ts:216-224`) so the journal can show what the sale paid.
- Add the fee to the receipt: `costCents` is returned on the read (`info-advice.ts:738-745`); the ledger line exists in the cash strip, but the report needs its own fee row.
- Expose subscription coverage (`market_news` waives the fee, `info-subscriptions.ts:34-45`) in the request dialog.
- Expose owner hours left today in the dialog (People desk already projects the ring, `people-desk.tsx:708-740`).
- Map `DUPLICATE_ADVICE_REQUEST`, `INSUFFICIENT_FUNDS`, `NO_OPERATOR` and `STALE_ADVICE` (`info-advice.ts:318-510`) to plain copy with the next step.

## Accessibility

- Source cards are a keyboard-navigable list read in order (name, cost, lag, reliability); arrow keys move between them, focus starts on the topic picker, Escape returns focus to the tray.
- Confidence bands are words plus a range, never a lone percentage; charts have table alternatives.
- Freshness uses text and date, not colour alone; the chip's accessible name includes the date and the word "stale".
- Every price carries cents and a per-unit label; the request button's label contains the fee and hours.
- At 360 px the source cards, report brief and marketing dialog stack in one column with 44 px `Request` and `Apply to sale` targets and no horizontal overflow.
- Axe-clean with the report reader and the marketing dialog open.

## Player mental model and learnability

- **Prerequisites:** the student can read today's elevator price, knows a lot can be sold or contracted, and has seen sale lines in the marketing journal.
- **Likely misconception:** a paid forecast is a promise, and "free advice" is free. The report carries a confidence band and a `does not guarantee` footer; the source card states the fee and hours before the ask.
- **First success:** request one read on a ready lot, see the $500 fee and one-day lag in the confirm dialog, then apply the report to a sell dialog with the recommendation pinned.
- **Teaching order:** free sources, fee and lag, fact versus forecast versus recommendation, basis and contracts, buyer reputation, the outcome review.
- **Safe practice:** the compare view is read-only, and a hold decision costs nothing irreversible.

## Usability risks

- **Buying advice without noticing the fee or hours** - prevention: the request button says "$500 and 0.25 owner-hours, report tomorrow"; recovery: the pending read can be cancelled before delivery.
- **Applying a stale report** - prevention: the red chip names the date and the apply buttons disable; recovery: one click re-requests with the fee restated.
- **Treating a recommendation as a guarantee** - prevention: every headline has a band and a footer; recovery: the journal puts the forecast beside the realized sale price.
- **A price with no unit read as dollars** - prevention: every price carries its per-unit label and cents; recovery: the marketing dialog repeats the unit beside the quantity.
- **Trust risk: the analyst's fee hidden behind "Request"** - prevention: the fee is in the control's own label; recovery: the receipt and the ledger line agree exactly.

## Emotional experience and pacing

- **Before:** a small, real lump of uncertainty before a big sale - "should I hold?".
- **During:** focused comparison of cost, wait and confidence; the fee should feel like a decision, not a button.
- **After:** quiet vindication, or an honest "the market moved" that teaches without shame.
- **Peak and ending:** the report landing in the inbox is the peak; the journal's advice-versus-sale line is the ending. Remove any feeling that the analyst lost the student money.

## Juice and feedback moments

- **Report delivered** (level 2): the inbox card opens into a one-page brief and the confidence band draws in; reduced motion: the brief with the band already drawn; sound: opt-in paper rustle.
- **Fee charged** (level 1): the ledger line settles into the cash strip with the exact $500; reduced motion: instant update with a highlight; sound: none.
- **Outcome review** (level 2): the journal draws the advice price and the sale price as two bars; reduced motion: the two numbers and their difference; sound: none.

## Open questions

- Is $500 the right fee to make the analyst worth considering but not automatic for a first-season student?
- Should the free sources show a confidence band too, or are "solid" and "hit or miss" enough?
- Which report line do students act on first - the headline, the basis note or the buyer-reputation note?

## Acceptance criteria

- [ ] A student can compare the paid analyst with the free sources on cost, wait and usefulness.
- [ ] The fee and the one-day lag are shown before the request and charged exactly once.
- [ ] The report is clearly a forecast with a confidence band, not a guarantee.
- [ ] A stale report cannot be applied, and the UI offers a fresh request.
- [ ] Advice that cannot change a settlement is labelled as information only.
- [ ] The marketing journal shows whether the advice beat the price at request time.
- [ ] Buyer reputation explains what it changes.
- [ ] The request control states the fee and owner-hours in its own label, not a tooltip.
- [ ] Every price shows cents and a per-unit label, and the confidence band is words plus a range.
- [ ] The report arrives with the fee line and freshness date together.
- [ ] No raw tool name, report id or JSON appears on the desk.
- [ ] A 360 px render of the report reader has no horizontal overflow, and axe reports no serious or critical violations.
- [ ] A test would fail if a stale report became applicable or if the fee stopped being charged once.

## Core dependencies (out of scope)

- The accuracy/bias draw and the actual quality of the generated forecast.
- Price spike, supply shock, basis and buyer-standing data in the market simulation.
- Settlement support for advanced instruments (HTA/options) where not yet modelled.
- Owner-hours accounting and the scheduler's Night delivery.
