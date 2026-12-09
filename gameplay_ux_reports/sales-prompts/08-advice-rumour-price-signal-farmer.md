# Advice, rumour and price signals - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - the engine has advice sources with published accuracy and bias, bounded sale-price signals and value-of-information reads, and `sell_spot` accepts a `signalRef`, but the dashboard offers no Information desk, source cards, grapevine, delivered-signal cards or signal picker; the player types a signal id into a generic form.

## What the prompt asks for

- Information with a face: advice sources with a published track record (accuracy, bias, lag) and rumours with a reliability band.
- Advice as provisional until delivered; acting on a stale signal is worse than waiting.
- Every signal attached to a crop, commodity and date.
- Weighing cost, wait and trust before paying for advice.
- The signal's effect on a sale visible and bounded: the applied adjustment, not a mystery price.
- Relationships that improve sources as standing grows.
- An Information desk, a Grapevine card, delivered-signal cards and a sell-dialog signal picker.
- Request → Pending ("provisional, do not act yet") → delivered with observed and delivery dates → attach → ticket memo.
- Stale or wrong-crop signals rejected with a plain reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse advice sources with accuracy/bias/lag | no | partial | no | `get_advice` (`tools/registry/info-advice.ts`) returns source data as Inbox text. |
| Request advice with cost and wait | no | partial | no | Generic `SchemaForm` for `get_advice`; no cost/wait explanation. |
| Rumour feed with reliability | no | no | no | No component reads rumour data. |
| Delivered-signal cards with freshness | no | no | no | No signal list; Inbox text only. |
| Attach a signal to a sale | no | partial | no | `sell_spot` accepts `signalRef` (`tools/registry/markets-tool-sell-spot.ts:153`), but it is a free-text field in the generic form. |
| Preview the bounded adjustment | no | no | no | `PreviewResults` shows flat details only; the ±1% cap is not explained. |
| Signal history and outcomes | no | no | no | No records view. |
| Ignore a signal | no | no | no | No signal state exists in the UI. |

## Gaps

- Advice is a wall of tool output; there is no source card with an accuracy meter, bias note, lag, cost and covered topics.
- The signal picker is a text input: the player must paste an id they saw in Inbox text, and can easily pick the wrong crop.
- The sale preview does not show the applied multiplier or net with and without the signal, even though the engine applies a capped adjustment.
- Freshness (`fresh`, `aging`, `expired`) and the provisional/delivered distinction are not modelled in the UI.
- There is no rumour surface at all, so the trust-building progression ("rumours first") cannot happen.
- The journal does not record which signal was used, so the outcome-versus-what-it-said review is impossible.
- Cash for advice is deducted by the engine if the tool charges, but the form shows no cost line.

## Proposed UX

- **Information desk** as a tab in `MarketDeskDialog`: source cards (name, icon, topics, accuracy meter with a number, bias note "usually a little high", lag "arrives 2 days late", cost, `Request` button) and a `Grapevine` feed of rumour cards (reliability pill, origin, `Verify` action).
- **Request dialog**: topic, subject/crop, cost, expected wait, and a note that the first observation is provisional; confirm before spending cash.
- **Delivered signals** in the journal Inbox tab and a dedicated `Signals` list: topic, subject, value with unit, observed date, delivered date, freshness countdown ("expires in 3 days") and `Use in a sale` / `Ignore`.
- **Sell dialog signal picker**: only fresh, crop-matching signals; each row shows the expected effect as a range and "capped at ±1%". The preview shows net with and without the signal.
- **Settlement ticket memo**: names the signal and its effect; the signal is marked used.
- **Signal history** tab: source, subject, what it said, what the market did, what the player did.
- Stale/wrong-crop state: rejected inline with a plain reason and a `Request fresh advice` action.
- Empty state: "No signals yet. Request advice or talk to a neighbour."

Primary flow: open Information desk → compare sources → request → see Pending "provisional, do not act yet" → receive → read freshness → attach in the sell dialog → preview with and without → confirm → ticket memo and history.

## Data and server needs

- Project delivered signals into `TurnContext` (or a signals route): id, source, topic, subject, crop, value, unit, observed day, delivered day, expires day, freshness state, status (provisional/delivered/used/ignored).
- Project source metadata: accuracy, bias, lag, cost, covered topics, availability.
- Add the sale-signal adjustment to `PreviewResult` (`signalRef`, `multiplierBps`, `netWithCents`, `netWithoutCents`, `capBps`) so the preview and ticket are real.
- Replace the free-text `signalRef` with a select populated from fresh delivered signals for the chosen crop in the sale form.
- Surface `get_value_of_information` reads as structured cost-versus-value data if the engine returns them.
- Keep the advice generation, seeded noise, bias and lag server-side.

## Accessibility

- Accuracy, bias and lag are text plus a bar, with a full-sentence alternative.
- Freshness is a word ("fresh", "aging", "expired") plus days, not colour alone.
- The Grapevine feed is a readable list, not a carousel.
- Signal values always show the unit and source date.
- Reduced motion disables card flips and ticker movement.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every source shows accuracy, bias, lag, cost and covered topics before a request.
- [ ] A provisional observation is never presented as usable advice.
- [ ] A stale, forged or wrong-crop signal cannot be attached to a sale.
- [ ] The applied signal adjustment is shown before the sale and echoed on the ticket.
- [ ] Rumours always show a reliability band and their origin.
- [ ] The same seed produces the same signals and applied adjustments.

## Core dependencies (out of scope)

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands.
- The freshness window and the bounded sale-price multiplier that apply a signal (`engine/market-advice.ts`).
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
