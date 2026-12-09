# Advice, rumour and price signals - gameplay UX prompt

> Adapted from `prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The student feels like a farmer working the coffee shop and the radio: an analyst has a view, a neighbour has a rumour, and the skill is knowing who is usually right, who is late, and when to act.

## Goals

- Give information a face: advice sources with a published track record (accuracy, bias, lag) and rumours with a reliability band.
- Teach that advice is provisional until delivered, and that acting on a stale signal is worse than waiting.
- Keep every signal attached to a crop, a commodity and a date so the player can judge relevance.
- Let the player weigh cost, wait and trust before paying for advice.
- Make the signal's effect on a sale visible and bounded: the player sees the applied adjustment, not a mystery price.
- Reward relationships: neighbours and buyers become better information sources as standing grows.

## Where it appears

- **Guided Farm:** an Information desk in the Market area, a Grapevine card in the journal Inbox, delivered-signal cards, and the sell dialog's signal picker.
- **Manual:** the advice request form, the information-value form, and Records → Information → Sources and Signals.
- **AI cockpit:** a decision card showing the model reading a source, waiting for delivery, and applying or rejecting a signal with its reason.

## Core loop

1. **Notice.** "Market analyst has a price view for corn" or "Rumour from a neighbour: elevator may raise bids".
2. **Read.** Source card: accuracy, bias, lag, cost, and what topics it covers. Rumour card: reliability band, who said it, how it spread.
3. **Request.** The player requests advice for a subject, sees the cost and the expected wait, and confirms.
4. **Wait.** The request is Pending with an explicit "provisional, do not act yet" label.
5. **Receive.** A delivered signal appears with the observed value, the source date and the delivery date.
6. **Act.** In the sell dialog the player attaches the signal; the preview shows the bounded adjustment and the net.
7. **See.** The settlement ticket echoes the signal and its effect; the signal is marked used.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse sources | Information desk | topic, crop | Source cards with accuracy, bias, lag, cost |
| Request advice | Source card → Request | topic, subject, crop | Pending request with cost and wait |
| Read a rumour | Grapevine card | none | Rumour with reliability and source |
| Read delivered signals | Inbox → Signals | filter | Delivered signal cards |
| Attach a signal to a sale | Sell dialog → Signal | delivered signal | Preview of the bounded adjustment |
| Ignore a signal | Signal card → Ignore | none | Marked ignored, kept in history |
| Read signal history | Records → Information → Signals | crop, date | Outcome versus what the signal said |

## Screens and panels

- **Source card.** Name, portrait or icon, topics, accuracy meter with a number, bias note ("usually a little high"), lag ("arrives 2 days late"), cost and a request button.
- **Grapevine feed.** Rumour cards with a reliability pill, the origin (neighbour, buyer, radio), and a "verify" action that links to a more reliable source.
- **Delivered signal card.** Topic, subject, value, unit, observed date, delivered date, freshness countdown, and "use in a sale" or "ignore".
- **Sell dialog signal picker.** A list of fresh, crop-matching signals; each shows the expected effect as a range and the label "capped at ±1%".
- **Signal history.** A table of signals with source, subject, what it said, what the market did, and what the player did.
- **Empty states.** "No signals yet. Request advice or talk to a neighbour."

## Feedback and consequences

- Before requesting: cost, wait, source reliability and the fact that the first observation is provisional.
- On delivery: a clear "delivered" state with the freshness countdown ("expires in 3 days").
- Before attaching to a sale: the applied adjustment and the net with and without it.
- After the sale: the ticket memo names the signal, and the history marks it used.
- A stale signal is rejected with a plain reason and a "request fresh advice" action.
- Rumours never claim certainty: the reliability band is always shown.

## Progression and unlocks

- First week: rumours only, with an explainer on trust.
- After the first sale: paid advice sources and the signal picker.
- After the first scored signal: the source accuracy card becomes a comparison table.
- As buyer and neighbour standing grows: new sources, better reliability, and occasional free tips.

## Failure and recovery

- **Stale signal:** "This advice is 4 days old and has expired", with a fresh request action.
- **Wrong crop:** "This signal is about soybeans, not corn", with the matching signals listed.
- **Unknown signal id:** a plain error and a refresh, never a silent fallback.
- **Advice was wrong:** the history shows it and the calibration card updates; the player can drop the source.
- **No cash for advice:** the cost line and a cheaper or free alternative (rumour, neighbour) are offered.

## Workers and automation

- A market-analyst duty adds a second signal per request or a weekly digest.
- An automation can notify when a delivered signal arrives or when freshness drops below one day.
- Neighbour relationships are shown as contact cards; a coffee-visit chore can raise standing and reliability.

## Accessibility and comfort

- Accuracy, bias and lag are text plus a bar, with a full sentence alternative.
- Freshness is a word ("fresh", "aging", "expired") plus days, not color alone.
- The Grapevine feed is a readable list, not a carousel.
- Signal values always show the unit and the source date.
- Reduced motion disables card flips and ticker movement.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every source shows accuracy, bias, lag, cost and covered topics before a request.
- [ ] A provisional observation is never presented as usable advice.
- [ ] A stale, forged or wrong-crop signal cannot be attached to a sale.
- [ ] The applied signal adjustment is shown before the sale and echoed on the ticket.
- [ ] Rumours always show a reliability band and their origin.
- [ ] The same seed produces the same signals and the same applied adjustments.

## Core dependencies (out of scope)

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands.
- The freshness window and the bounded sale-price multiplier that apply a signal.
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
