# Market analyst - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-23-market-analyst.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a paid analyst read can be requested as a generic tool and its value, band, expiry and accuracy reach the Info and Market desks, but there is no advisor comparison, request preview, report reader, freshness chip or advice-versus-outcome journal.

## What the prompt asks for

- A comparison of the paid analyst with free sources on cost, accuracy band and lag.
- A request dialog that shows the fee, the one-day wait, the three-day freshness window and the owner-hours before purchase.
- A report reader with a headline, a price outlook and confidence band, basis/contract notes, buyer-reputation guidance and a "what this does not guarantee" footer.
- A freshness chip (fresh / use today / stale) with an exact date, and stale reports that cannot be applied.
- A marketing decision dialog with the report pinned beside the price table, covering spot, co-op contract, direct CSA and food hub.
- A buyer-reputation card explaining the standing band and what it changes.
- A marketing journal that records the advice used, the price at request, the price at sale and the difference.
- An explicit "information only in this season" label when advice cannot change a settlement.
- Failure recovery for no cash, wrong phase, duplicate request, stale report, a contradicted report and a fee with no report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare analyst with free sources | no | no | no | No advisor tray; `get_advice` is one generic action (`action-catalog.ts:597-602`) |
| Request preview with fee, lag, freshness, owner-hours | no | partial | no | Generic schema form (`action-dialog.tsx`); the engine charges fee, lag and 0.25 h (`info-network.ts:116-124`) |
| Report reader with confidence band | no | partial | no | Advice read shows `value ± errorBand`, expiry and `estimate` label (`info-desk.tsx:646-689`); market signal adds accuracy/bias/stale (`market-depth.tsx:494-530`) |
| Freshness chip and stale blocking | no | partial | no | `expiresDay` text only (`info-desk.tsx:675-679`); stale marked in marketing signals (`market-depth.tsx:513-519`); stale advice alert exists in engine (`observe-alerts.ts:2835-2852`) |
| Apply report to a sale, pinned | no | partial | no | Grain sale wizard picks lot and channel then opens the generic form (`grain-sale-wizard.tsx:57-135`); `sell_spot` accepts `signalRef` (`action-catalog.ts:467-473`) |
| Buyer reputation explained | no | partial | no | Buyer board shows band, score and multiplier (`market-depth.tsx:252-310`); no "what this changes" explainer |
| Marketing journal with advice versus sale | no | no | no | Journal entries are per action (`journal-panel.tsx`); no advice/outcome correlation |
| Information-only labelling | no | no | no | No such label anywhere in the client |
| Failure recovery | partial | partial | no | `explainCode` maps engine codes to plain sentences (`language.ts:3-38`); no recovery actions for stale or duplicate advice |

Legend: `yes` = the surface exists and is usable; `partial` = some evidence or only a generic form; `no` = not represented in that surface.

## Gaps

- The analyst is invisible as a character: the only trace is a monospace `sourceId` in a list, with no name, portrait, fee or lag (`info-desk.tsx:653-665`).
- The request form gives no total-cost sentence; the $500 fee, the one-day lag and the 0.25 owner-hours are only discoverable after submitting (`info-network.ts:116-124`).
- No report body: there is no "what could change this", basis note or "what this does not guarantee" text anywhere.
- The price outlook is a bare number ± band with no comparison to today's settled elevator price.
- Freshness is a date, not a chip with state; nothing disables an action on a stale read.
- No path from a report to a pre-filled sale that keeps the `signalRef` (`sell_spot` supports it at `action-catalog.ts:467-473` but the wizard never passes it).
- Buyer standing never says what it changes, only a multiplier (`market-depth.tsx:295-300`).
- No advice-versus-outcome review, so the $500 fee can never be judged.
- No "information only" honesty label, even though several advice topics cannot move a settlement in this build (`market-advice.ts:61-68` caps the sale adjustment at 100 bps).

## Proposed UX

- Market desk gets one "Need a read?" card above the store-or-sell advisory, not a new panel: analyst card with $500, answer tomorrow, useful for 3 days, "usually right" band and a "no conflict of interest" badge; beside it the neighbour and bulletin cards as cheaper, slower/noisier alternatives.
- Request dialog: topic picker (price, basis, HTA, options, buyer reputation), a cost sentence "$500 and 0.25 owner-hours; report tomorrow", and a note on what the fee waives under a `market_news` subscription.
- Report reader: headline, one paragraph, a price outlook row that places the band next to the current spot quote, a "what could change this" list, basis/contract notes and a grey "what this does not guarantee" footer. A chip reads "Fresh - 3 days left", "Use today" or "Stale - request again" with the date.
- Apply path: "Sell with this read" opens the grain sale wizard with the report pinned and passes its `signalRef`; "Hold" records a decision with no cash change.
- Buyer card: band, what it changes about price and terms, and how it was earned.
- Marketing journal row per decision: source, advice value, price at request, price at sale, difference, and a neutral "the market moved" when the advice lost.
- If a topic cannot change a settlement, the action is replaced by "Information only this season" and an explanation, never a fake button.
- Empty states: "No reports yet - ask the analyst from the card above"; "No lots to sell - check the Storage desk".

## Data and server needs

- `DeskViews.information` is typed `unknown` (`protocol.ts:944`); promote a bounded `AdviceSourceView` (id, kind, accuracy, bias, cost, lag, owner-hours, conflict) from `PUBLISHED_ADVICE_SOURCES` (`info-network.ts:54-135`).
- `AdviceRead` already carries `sourceId`, `topic`, `value`, `errorBand`, `expiresAt`, `minTempC` and `recommendation` (`info-advice.ts:614-626`); add `costCents`, `ownerHours`, `lagDays` and `observedAt`.
- The report body needs published fields only: `curveShape`/`impliedCarry` already exist in `market-teach.ts:152-225`, and market closes are on the wire (`MarketCloseView`, `protocol.ts`).
- Journal correlation needs the request-time price snapshot (`truthObservedAt`, `market-advice.ts:78`) and the settled sale ticket (`SettlementTicketBoard`, `market-depth.tsx:397`).
- Redaction: never publish the noise draw or the realized error, only the coarse band (`info-network.ts:406-484`).

## Accessibility

- The comparison tray is one keyboard-navigable list read in a stable order: name, cash cost, lag, accuracy words, conflict.
- Confidence bands are described in words ("likely between $4.20 and $4.85") as well as drawn.
- Freshness uses text and an exact date, never color alone.
- Prices show cents and the unit; any trend sparkline has a table alternative.
- Reduced motion: no band draw-in, the report appears complete.

## Player mental model and learnability

- **Prerequisites:** the student can read today's elevator price, knows a lot can be sold or contracted, and has seen a sale line in the journal.
- **Likely misconception:** a paid forecast is a promise. The reader labels the 0.60-accuracy output as a probability beside the settled price (`info-network.ts:118-119`).
- **First success:** request one read on a ready lot, see the fee and lag in the confirm sentence, then apply it to a sale with the recommendation pinned.
- **Teaching order:** free sources, fee and lag, fact versus forecast versus recommendation, basis and contracts, buyer reputation, outcome review.
- **Safe practice:** the comparison tray and an information-only report let the student rehearse; holding costs nothing irreversible.

## Usability risks

- **Buying advice without noticing the fee or owner-hours** - prevention: the request button states "$500 and 0.25 owner-hours, report tomorrow"; recovery: the pending request can be cancelled before delivery.
- **Applying a stale report** - prevention: the freshness chip turns to "Stale" with the date and apply buttons disable; recovery: "Request a fresh read" is offered inline.
- **Treating a recommendation as a guarantee** - prevention: every headline carries a band and a "what this does not guarantee" footer; recovery: the journal places the forecast beside the sale price.

## Emotional experience and pacing

- **Before:** a small, real lump of uncertainty before a big sale - "should I hold?".
- **During:** focused comparison of cost, wait and confidence; the fee should feel like a decision, not a button.
- **After:** quiet vindication, or an honest "the market moved" that teaches without shame.
- **Peak and ending:** the report landing in the inbox is the peak; the journal's advice-versus-sale line is the ending. Remove any feeling that the analyst lost the student money.

## Juice and feedback moments

- **Report delivered** (level 2): the inbox line opens into a one-page brief and the band draws in; reduced motion: the brief appears with the band already drawn; sound: opt-in paper rustle.
- **Fee charged** (level 1): the ledger line slides into the cash strip with the exact $500; reduced motion: instant update with a highlight; sound: none.
- **Outcome review** (level 2, Guided only): the journal draws the advice price and the sale price as two bars; reduced motion: the two numbers and their difference; sound: none.

## Open questions

- Is $500 the right fee to make the analyst worth considering but not automatic in the first season?
- Should the free sources show a confidence band too, or are "solid" and "hit or miss" enough?
- Which report line do students act on first: the headline, the basis note or the buyer-reputation note?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] A student can compare the paid analyst with the free sources on cost, wait and usefulness.
- [ ] The fee and the one-day lag are shown before the request and charged exactly once.
- [ ] The report is clearly a forecast with a confidence band, not a guarantee.
- [ ] A stale report cannot be applied, and the UI offers a fresh request.
- [ ] Advice that cannot change a settlement is labeled information only.
- [ ] The marketing journal shows whether the advice beat the price at request time.
- [ ] Buyer reputation explains what it changes.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.

## Core dependencies (out of scope)

- The accuracy/bias draw and the actual quality of the generated forecast.
- Price spike, supply shock, basis and buyer-standing data in the market simulation.
- Settlement support for advanced instruments (HTA/options) where not yet modeled.
- Owner-hours accounting and the scheduler's Night delivery (`info-subscriptions.ts`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - The analyst is invisible as a character: the only trace is a monospace `sourceId` in a list, with no name, portrait, fee or lag (`info-desk.tsx:653-665`). - still open
  - The request form gives no total-cost sentence; the $500 fee, the one-day lag and the 0.25 owner-hours are only discoverable after submitting (`info-network.ts:116-124`). - still open
  - No report body: there is no "what could change this", basis note or "what this does not guarantee" text anywhere. - still open
  - The price outlook is a bare number ± band with no comparison to today's settled elevator price. - still open
  - Freshness is a date, not a chip with state; nothing disables an action on a stale read. - still open
  - No path from a report to a pre-filled sale that keeps the `signalRef` (`sell_spot` supports it at `action-catalog.ts:467-473` but the wizard never passes it). - still open
  - Buyer standing never says what it changes, only a multiplier (`market-depth.tsx:295-300`). - still open
  - No advice-versus-outcome review, so the $500 fee can never be judged. - still open
  - No "information only" honesty label, even though several advice topics cannot move a settlement in this build (`market-advice.ts:61-68` caps the sale adjustment at 100 bps). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
