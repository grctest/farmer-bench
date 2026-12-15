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

- **Request advice:** topic and subject come from pickers limited to what the source covers; the cost is shown on the confirm, and the request button is disabled with the reason ("no cash for this source") when it cannot be paid.
- **Signal picker in the sell dialog:** a list filtered to fresh, crop-matching signals, each row showing the expected effect as a range and the ±1% cap; attaching one updates the preview's net and the "without the signal" net side by side.
- **Ignore:** a two-state choice with a one-line consequence ("kept in history, never applied to a sale"), reversible from the history.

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
- In-dialog receipt after the sale: the signal memo, the bounded adjustment as a line, the net with and without it, and the signal marked used, with `Do another` returning to the lot.
- Deal before commitment: the sell dialog shows the signal's value, its observed and delivered dates, the applied adjustment and both nets together - a signal can be detached before confirmation and the preview returns to the unsignalled net.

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
- Keyboard path: Information desk → source card → request → Inbox signal → sell dialog signal picker → receipt, with Escape closing the picker and focus returning to the quantity field; a delivered signal can be ignored without a mouse.
- At 360 px the source cards, Grapevine feed and sell dialog signal list stack with no horizontal overflow, request buttons keep 44 px targets, and axe is clean for serious/critical; freshness is read as "aging, 2 days left", not only its colour.

## Player mental model and learnability

- **Prerequisites:** the student has a crop to sell and understands that a rumour is not a fact.
- **Likely misconception:** advice is usable the moment it is requested. The pending card must say "provisional, do not act yet", and a rumour must always carry its reliability band.
- **First success:** request one piece of advice, wait for delivery, attach it to a sale, and see the bounded adjustment on the preview and ticket.
- **Teaching order:** read a rumour, request paid advice, wait for delivery, use a signal in a sale, then read the history.
- **Safe practice:** signals can be ignored and stay in history, and the sell dialog shows the net with and without the signal before confirmation.

## Usability risks

- **Acting on a stale signal** - prevention: the freshness countdown and a plain "expired" state; recovery: request fresh advice or fall back to the sale without it.
- **Attaching a wrong-crop signal** - prevention: the signal picker filters to fresh, matching signals; recovery: the mismatch message lists the matching ones.
- **Over-trusting a source's accuracy meter** - prevention: accuracy, bias and lag are shown together, not as one score; recovery: the history compares what the signal said with what the market did.
- **A pending request read as usable advice** - prevention: the pending card says "provisional, do not act yet" and the signal picker only lists delivered signals; recovery: the delivered card appears in the Inbox with its freshness countdown.
- **A source with no track record shown as 0% accurate** - prevention: a new source reads "no record yet" with its reliability band, not a zero meter; recovery: after the first scored signal the history fills in.

## Emotional experience and pacing

- **Before:** curiosity mixed with scepticism - who is usually right?
- **During:** the wait should feel deliberate, not dead; the provisional label keeps the player honest.
- **After:** discernment - the player learns which source to trust, not just whether the sale was good.
- **Peak and ending:** the delivered signal arriving is the peak; the signal history comparing advice with outcomes is the ending.

## Juice and feedback moments

- **Rumour card** (level 1): the reliability pill and origin appear with the claim; reduced motion: same; sound: none.
- **Signal delivered** (level 2): the card flips to delivered with the value and freshness countdown; reduced motion: instant state change; sound: one radio crackle, opt-in.
- **Sale with signal attached** (level 2): the ticket memo echoes the signal and the bounded adjustment; reduced motion: static memo; sound: none.

## Open questions

- Do students use rumours at all if paid advice exists, or does the reliability band make them feel safe?
- Is a ±1% cap small enough to keep advice honest, or too small to matter?
- Should a chronically wrong source be droppable from the source list, or is a low accuracy meter enough?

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
- [ ] No raw tool name, JSON or signal id appears on a source card or the sell dialog; the signal reads by topic, value and source.
- [ ] The sell dialog shows the signal's dates, the bounded adjustment and the net with and without it before commitment, and the signal can be detached before confirming.
- [ ] A pending observation never appears in the signal picker, and a source without a record reads "no record yet" rather than 0%.
- [ ] A sale with a signal ends in an in-dialog receipt that echoes the signal and marks it used.
- [ ] At 360 px the Information desk and sell dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands.
- The freshness window and the bounded sale-price multiplier that apply a signal.
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
