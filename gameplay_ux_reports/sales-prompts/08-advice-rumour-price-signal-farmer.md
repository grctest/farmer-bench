# Advice, rumour and price signals - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the pieces of the information fantasy already exist as separate, honest surfaces (a town board with rumour bands, a source catalog with accuracy and bias, an advice inbox with pending reads and an evidence drawer, and a marketing signal card), but they are scattered across two desks with no signal picker in the sale flow, no visible ±1% cap, and no preview of how a signal changes the net.

## What the prompt asks for

- Advice sources with a published track record (accuracy, bias, lag, cost, topics) and rumours with an always-visible reliability band.
- The lesson that advice is provisional until delivered, and that acting on a stale signal is worse than waiting.
- Every signal attached to a crop, commodity and date so relevance is judgeable.
- A request flow that shows cost and expected wait before paying, and disables with a reason when it cannot be paid.
- A sell-dialog signal picker filtered to fresh, crop-matching signals, each showing the expected effect as a range and the ±1% cap, with the net with and without the signal side by side.
- A delivered-signal card with value, unit, observed date, delivered date, freshness countdown and use/ignore actions.
- A settlement ticket that echoes the signal memo and the bounded adjustment, with `Do another` back to the lot.
- A signal history table: source, subject, what it said, what the market did, what the player did.
- Rumours that never claim certainty, with origin and reliability, and a way to verify with a better source.
- Relationship progression: better sources and reliability as standing grows.
- Neutral empty states and plain-language failures for stale, wrong-crop, unknown-id and no-cash cases.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game` desks and wizards), Manual (`/play` tool index and forms), AI cockpit (`/ai` transcript and the RunDetail decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rumour feed with reliability band and origin | yes | partial | no | `TownBoard` shows tag, speaker, band word plus dots, claim age, a stale badge and an inspect route (`info-desk.tsx:704-874`); bands are published per tag (`info-network.ts:162-186`). |
| Source catalog with accuracy, bias, cost, lag | yes | partial | no | The source table lists all five columns, a "covered" badge and a "sells what it recommends" warning (`info-desk.tsx:1688-1786`); rows are read-only, with no Request button. |
| Request advice with cost and wait | partial | partial | partial | `get_advice` is a generic action (`action-catalog.ts:845-850`, `info-advice.ts:238-300`); pending reads show due day and cost after the fact (`info-desk.tsx:1975-1999`). |
| Provisional until delivered | partial | partial | no | Pending reads are listed under "Reads in flight" (`info-desk.tsx:1977-1999`), but no card says "provisional, do not act yet" and the immediate read is not separated from the delivered signal. |
| Delivered signal card with dates and freshness | partial | partial | no | Advice rows show age, expiry, value and band (`info-desk.tsx:1827-1929`); observed/delivered dates live inside the evidence drawer, not the card. |
| Signal picker in the sell dialog | no | no | no | `GrainSaleWizard` takes lots, actions, counterparties and moisture gates only (`grain-sale-wizard.tsx:38-57`); no signal prop exists (`market-desk.tsx:951-966`). |
| Applied adjustment and both nets before sale | no | no | no | `estimateSale` builds the ladder from the lot quote alone (`sale-estimate.ts:28-35`); the cap is applied inside the engine at the sale gate (`market-advice.ts:534-556`). |
| ±1% cap visible to the player | no | no | no | The engine publishes `capBps: 100` (`market-advice.ts:68`, `:412`), but `AdviceSignalView` has no cap field (`protocol.ts:1199-1211`) and the card shows none (`market-depth.tsx:719-761`). |
| Stale signal plainly rejected | partial | partial | no | Staleness is a warning colour plus "stale by N days" (`market-depth.tsx:737-756`) and a destructive badge (`info-desk.tsx:1845-1858`); there is no request-fresh action beside it. |
| Signal history: said vs did vs player did | partial | partial | no | Each advice row's drawer shows a settlement check with realized value, absolute error and band hit (`info-desk.tsx:1935-1969`); what the player did with it is not recorded. |
| Ignore and keep in history | no | no | no | No ignore verb exists on an advice card; reads simply age out. |
| Settlement ticket echoes the signal | no | no | no | The shared receipt prints money lines from result details (`action-dialog.tsx:907-930`); no signal memo is surfaced. |
| Same seed, same signals and adjustments | yes | yes | yes | Advice and caps are engine-derived (`market-advice.ts:534-556`). |

## Gaps

- The source catalog is a dead table: no request button, no topic or crop scoping, no expected wait, and no way to ask a source from its row (`info-desk.tsx:1688-1786`).
- The advice request form is generic: source and topic are free-form schema fields, not pickers limited to what the source covers (`info-advice.ts:246-270`).
- Pending reads have no "provisional" language and no countdown; the delivered card is the only place a player learns the read matured (`info-desk.tsx:1975-1999`).
- The immediate read and the delivered signal are both rendered as "advice reads", so the same-day provisional observation can be mistaken for usable advice (`info-desk.tsx:1819-1929`).
- The ±1% cap, the expected effect range and the applied adjustment are absent from every player surface; only accuracy, bias and expiry are shown (`market-depth.tsx:745-747`).
- The sale flow never consumes a signal: the wizard has no picker, the estimate has no adjustment line, and the ticket has no memo (`grain-sale-wizard.tsx:119-166`, `sale-estimate.ts:28-35`).
- No detach/attach state exists because nothing is ever attached; the prompt's "preview returns to the unsignalled net" has no counterpart.
- A stale signal is only recoloured; there is no "request fresh advice" action and no blocked-attach reason (`market-depth.tsx:737-756`).
- The rumour card shows a claim and an inspect route but no "verify" path to a more reliable source and no spread/origin chain (`info-desk.tsx:827-874`).
- The evidence drawer prints the outcome's raw forecast id and subject id (`info-desk.tsx:1963-1965`), violating the plain-name rule.
- No ignore verb and no used/ignored state means the history cannot answer "what did I do with it".
- No cash-based disable reason on a request: the button state comes from the generic action availability, not from the source's price (`action-inputs.tsx:23-60`).

## Proposed UX

- **Information desk header:** three cards in order - `Today's word` (rumours), `Who knows what` (sources), `What you asked` (reads). One layer down for detail; never all three expanded.
- **Source card:** name and icon, topics as chips, `Usually right about 6 in 10` with a small bar, `Tends to be 10% optimistic`, `Arrives 1 day late`, `Free` or a price, and one primary `Ask about...` button that opens a topic picker limited to covered topics.
- **Request sheet:** topic and subject pickers, the cost line, `Usually arrives in N days`, and a disabled state with the reason (`Not enough cash - this source costs $500`). Confirm ends in a receipt naming the pending read and its due day.
- **Pending card:** dashed border, `Provisional - do not act yet`, due day countdown and a cancel action; it never appears in the sell picker.
- **Delivered card:** topic, subject, value with unit and error band, observed day and delivered day, `Fresh for N more days` as a word plus days, `Use in a sale` and `Ignore`.
- **Sell dialog signal picker:** a collapsed row above the quantity field - `Advice attached: none` - opening a list of fresh, crop-matching signals with `Estimate ±0.4% (capped at ±1%)` per row; attaching updates the estimate ladder with an `Advice` line and shows `Net with: $X / without: $Y` side by side.
- **Detach:** the attached chip has a clear `Remove` button that restores the unsignalled net before confirmation.
- **Ticket memo:** the settlement ticket adds one line `Signal: market analyst, price, day 172 - adjustment +$0.03/bu`, and the advice card flips to `Used on day N`.
- **History:** a table per signal with source, subject, said, market did, player did (used/ignored/expired), and a row-level "ask again" action.
- **Stale state:** `This advice is 4 days old and has expired` with `Request fresh advice` and `Sell without it` as two actions.
- **Primary flow:** read a rumour → open the source catalog → request advice → wait with a provisional card → receive the signal → attach it in the sale dialog → compare nets → sell → read the ticket memo → check the history.

## Data and server needs

- `capBps`, delivered date and observed date on `AdviceSignalView` (`protocol.ts:1199-1211`); the engine already publishes the cap (`market-advice.ts:412`).
- A signal resolution at the sale gate exposed to the client (the engine has `AdviceSignalResolution`, `market-advice.ts:141-155`) so the preview can show the bounded adjustment before confirmation.
- A typed delivered-signal list for the sell dialog rather than only the one `adviceSignal` in `MarketingView` (`protocol.ts:1226-1232`).
- A used/ignored state per signal, persisted with the read, for the history table.
- Per-source topic coverage and request cost in the information projection so the picker can limit and price options (`observe.ts:2938-3005`).
- A "request fresh advice" link from a stale card to the `get_advice` action, prefilled with source and topic.

## Accessibility

- Accuracy, bias and lag are a sentence plus a bar, never a bare meter; the source row's accessible name carries the sentence.
- Freshness is a word plus days (`fresh`, `aging, 2 days left`, `expired`), never colour alone.
- The town board is a readable list, not a carousel; the reliability dots are `aria-hidden` beside the word.
- Signal values always show the unit and the observed date.
- The sell-dialog picker is keyboard operable, Escape closes it and returns focus to the quantity field, and the attached chip is announced politely.
- At 360 px the source table, town board and picker stack with no horizontal overflow; request buttons keep 44 px targets; axe must be clean for serious/critical.

## Player mental model and learnability

- **Prerequisites:** the student has a crop to sell and understands that a rumour is not a fact.
- **Likely misconception:** advice is usable the moment it is requested, and a rumour with a confident tone is a quote. Pending cards must say "provisional", and every rumour must keep its band and its "not a quote" line.
- **First success:** request one read, watch it arrive, attach it to a sale and see the bounded adjustment on the preview and ticket.
- **Teaching order:** read a rumour, ask a source, wait for delivery, use a signal in a sale, then read the history.
- **Safe practice:** signals can be ignored and stay in history, and the sale dialog compares the net with and without the signal before confirmation.

## Usability risks

- **Acting on a stale signal** - prevention: countdown, plain "expired" state and the picker excluding stale rows; recovery: request fresh advice or fall back to the sale without it.
- **Attaching a wrong-crop signal** - prevention: the picker filters to fresh, matching signals; recovery: the mismatch message lists the matching ones.
- **Over-trusting an accuracy meter** - prevention: accuracy, bias and lag shown together, with the band as a sentence; recovery: the history compares what the signal said with what the market did.
- **Trust risk - a pending request read as usable advice** - prevention: the pending card says "provisional, do not act yet" and the picker only lists delivered signals; recovery: the delivered card appears with its freshness countdown.

## Emotional experience and pacing

- **Before:** curiosity mixed with scepticism - who is usually right?
- **During:** the wait should feel deliberate, not dead; the provisional label keeps the player honest while the countdown gives it a beat.
- **After:** discernment - the player learns which source to trust, not just whether the sale was good.
- **Peak and ending:** the delivered signal arriving is the peak; the history comparing advice with outcomes is the ending. Remove the feeling of being tricked by an advisor.

## Juice and feedback moments

- **Rumour card** (level 1): the band word and origin settle beside the claim, with the dots drawn once; reduced motion: same static result; sound: none.
- **Signal delivered** (level 2): the pending card crosses to delivered, the value and freshness countdown appear, and the sell-dialog picker gains the row; reduced motion: instant state change; sound: one radio crackle, opt-in.
- **Sale with signal attached** (level 2): the estimate ladder gains the advice line and the two nets settle side by side, echoed on the ticket memo; reduced motion: static memo; sound: none.

## Open questions

- Do students use rumours at all once paid advice exists, or does the reliability band make them feel safe?
- Is a ±1% cap small enough to keep advice honest, or so small that students stop bothering?
- Should a chronically wrong source be droppable from the catalog, or is a low accuracy meter enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every source shows accuracy, bias, lag, cost and covered topics before a request.
- [ ] A provisional observation is never presented as usable advice.
- [ ] A stale, forged or wrong-crop signal cannot be attached to a sale.
- [ ] The applied signal adjustment is shown before the sale and echoed on the ticket.
- [ ] Rumours always show a reliability band and their origin.
- [ ] The same seed produces the same signals and the same applied adjustments.
- [ ] No raw tool name, JSON or signal id appears on a source card or in the sell dialog.
- [ ] The sell dialog shows the signal's dates, the bounded adjustment and both nets before commitment, and the signal can be detached.
- [ ] A pending observation never appears in the signal picker, and a source without a record reads "no record yet" rather than 0%.
- [ ] A sale with a signal ends in an in-dialog receipt that echoes the signal and marks it used.
- [ ] At 360 px the Information desk and sell dialog have no horizontal overflow and axe is clean for serious/critical.

## Core dependencies (out of scope)

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands (`info-network.ts:149-186`, `market-advice.ts:360-460`).
- The freshness window and the bounded sale-price multiplier that apply a signal (`market-advice.ts:534-556`, `:711-740`).
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
