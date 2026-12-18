# Advice, rumour and price signals - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the information fantasy is split across honest but disconnected surfaces: a town board with rumour bands and speaker track records (`info-desk.tsx:705-909`), a read-only source catalog with accuracy, bias, cost and lag (`:1690-1787`), an advice inbox with an evidence drawer (`:1821-1971`), and a marketing signal card (`market-depth.tsx:1027-1067`). The generic `sell_spot` form now has an optional Advice-signal field (`action-fields.ts:373-376`, `:707-712`) and the engine really applies a capped adjustment (`markets-tool-sell-spot.ts:698-719`), but there is no signal picker with dates or freshness, no side-by-side net with and without the signal, no ±1% cap on any surface, and no ignore/used state.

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
| Rumour feed with reliability band and origin | yes | partial | no | `TownBoard` shows tag, speaker, band word plus dots, claim age, a stale badge, a track-record line and an inspect route (`info-desk.tsx:705-909`); the band words are local thresholds (`:599-608`). |
| Source catalog with accuracy, bias, cost, lag | yes | partial | no | The source table lists all five columns, a "covered" badge and a "sells what it recommends" warning (`info-desk.tsx:1690-1787`); rows are read-only with no Request button. |
| Request advice with cost and wait | partial | partial | partial | `get_advice` is a generic action (`action-catalog.ts:848-854`, `info-advice.ts:235-273`); source is free text, topic is an unfiltered select (`action-fields.ts:776-783`), and cost appears only in the pending row after the fact (`info-desk.tsx:1989-1996`). |
| Provisional until delivered | partial | partial | no | The engine marks the immediate observation `decisionUsable:false` and stages a later signal (`info-advice.ts:741-762`), but the inbox lists immediate and delivered reads together under "Advice reads" with no provisional label (`info-desk.tsx:1821-1974`). |
| Delivered signal card with dates and freshness | partial | partial | no | Reads show age in days, expiry, value and band (`info-desk.tsx:1846-1883`); observed day, lag, price and accuracy live inside the evidence drawer (`:1889-1930`). |
| Signal picker in the sell dialog | partial | partial | no | The `GrainSaleWizard` has no signal step (`grain-sale-wizard.tsx:42-102`); the generic `sell_spot` form has an optional Advice-signal field (`action-fields.ts:373-376`, `:707-712`) whose only option is the single `marketing.adviceSignal` (`entity-options.ts:212-220`). |
| Applied adjustment and both nets before sale | partial | partial | no | The engine resolves a persisted signal and caps its price multiplier (`markets-tool-sell-spot.ts:154-201`, `:698-719`) and returns `effectivePriceCentsPerUnit`, `advicePriceMultiplier` and `capBps` (`:909-919`); the wizard estimate is unsignalled (`grain-sale-wizard.tsx:71`, `sale-estimate.ts:36-144`) and no surface shows both nets. |
| ±1% cap visible to the player | no | no | no | The cap is engine-owned (`market-advice.ts:65`, `:515-555`) but `AdviceSignalView` drops `capBps` (`protocol.ts:1306-1318`, `observation.ts:468-480`) and the card shows no cap (`market-depth.tsx:1027-1067`). |
| Stale signal plainly rejected | partial | partial | no | The market card turns the expiry line warning-coloured and says "stale by N days" (`market-depth.tsx:1045-1064`); the advice read gets a destructive age badge (`info-desk.tsx:1846-1858`); there is no request-fresh action beside either. |
| Signal history: said vs did vs player did | partial | partial | no | The evidence drawer shows a settlement check with realized value, absolute error, band hit and resolved day (`info-desk.tsx:1936-1969`); what the player did with the signal is not recorded. |
| Ignore and keep in history | no | no | no | No ignore verb or ignored/used state exists on a read; reads simply age out (`info-desk.tsx:1821-1974`). |
| Settlement ticket echoes the signal | partial | partial | no | The sale writes a ledger memo with the signal reference (`markets-tool-sell-spot.ts:194-201`), but the shared receipt renders only settlement-shaped detail keys (`settlement-preview.ts:37-50`), so no memo line appears. |
| Same seed, same signals and adjustments | yes | yes | yes | Signals resolve from persisted state and the bounded multiplier is engine-owned (`market-advice.ts:484-555`). |

## Gaps

- The source catalog is a dead table: no Request button, no topic or crop scoping, no expected wait, and no way to ask a source from its row (`info-desk.tsx:1690-1787`); it also has no display name - each row title-cases the raw source id (`:1738`, `sensor-plan.ts:244-285`).
- The advice request form is generic: `source` is a free-text id with no options (`action-fields.ts:776-783`), the topic select offers every topic regardless of what the source covers (`:277-291`), and there is no cost, cash check or expected wait before submitting. The engine checks cash only on submit and returns `INSUFFICIENT_FUNDS` (`info-advice.ts:488-498`).
- A duplicate source/topic read on the same day is rejected as `DUPLICATE_ADVICE_REQUEST` (`info-advice.ts:473-487`) with no hint that the first read already exists.
- Pending reads have no "provisional - do not act yet" language and no countdown; the immediate read and the delivered signal share one list (`info-desk.tsx:1821-2001`).
- No delivered-signal list is projected: `MarketingView` carries one `adviceSignal` (`protocol.ts:1333-1338`), and the form's signal options come from that one signal (`entity-options.ts:212-220`). The engine's `deliveredSignals` store is not exposed.
- The ±1% cap, the expected effect range and the applied adjustment are absent from every player surface; `AdviceSignalView` also has no unit, and the projection drops `capBps`, `truthObservedAt`, `expiresAt` and `signalExpiry` (`protocol.ts:1306-1318`, `observation.ts:468-480`).
- The market card compares `currentDay > expiresDay` using day-of-year only (`market-depth.tsx:1045-1064`) and the view has no year index, so a signal from a previous crop year can look fresh; the engine checks absolute dates (`market-advice.ts:484-508`).
- The sale wizard never consumes a signal, and the estimate ladder is built from the lot quote alone (`grain-sale-wizard.tsx:71`, `sale-estimate.ts:36-144`); the generic form's signal field gives no dates, freshness, cap or detach, and the preview cannot show the net without the signal.
- A stale signal is only recoloured; there is no "request fresh advice" action and no blocked-attach reason (`market-depth.tsx:1045-1064`).
- The town board shows a claim and an inspect route to a general tool, not a "verify with a more reliable source" path, and there is no spread/origin chain (`info-desk.tsx:610-627`, `:834-849`).
- The evidence drawer prints the outcome's raw forecast id and subject id (`info-desk.tsx:1964-1967`), violating the plain-name rule.
- No ignore verb and no used/ignored state means the history cannot answer "what did I do with it".
- No cash-based disable reason on a request: the dialog's ready state does not know the source's price, and the source cost is not in the action inputs (`action-dialog.tsx:215-219`).

## Proposed UX

- **Information desk header:** three cards in order - `Today's word` (rumours), `Who knows what` (sources), `What you asked` (reads). One layer down for detail; never all three expanded.
- **Source card:** name and icon, topics as chips, `Usually right about 6 in 10` with a small bar, `Tends to be 10% optimistic`, `Arrives 1 day late`, `Free` or a price, and one primary `Ask about...` button that opens a topic picker limited to covered topics.
- **Request sheet:** topic and subject pickers, the cost line, `Usually arrives in N days`, and a disabled state with the reason (`Not enough cash - this source costs $500`). Confirm ends in a receipt naming the pending read and its due day.
- **Pending card:** dashed border, `Provisional - do not act yet`, due-day countdown and a cancel action; it never appears in the sell picker.
- **Delivered card:** topic, subject, value with unit and error band, observed day and delivered day, `Fresh for N more days` as a word plus days, `Use in a sale` and `Ignore`.
- **Sell dialog signal picker:** a collapsed row above the quantity field - `Advice attached: none` - opening a list of fresh, crop-matching signals with `Estimate ±0.4% (capped at ±1%)` per row; attaching updates the estimate ladder with an `Advice` line and shows `Net with: $X / without: $Y` side by side.
- **Detach:** the attached chip has a clear `Remove` button that restores the unsignalled net before confirmation.
- **Ticket memo:** the settlement ticket adds one line `Signal: market analyst, price, day 172 - adjustment +$0.03/bu`, and the advice card flips to `Used on day N`.
- **History:** a table per signal with source, subject, said, market did, player did (used/ignored/expired), and a row-level "ask again" action.
- **Stale state:** `This advice is 4 days old and has expired` with `Request fresh advice` and `Sell without it` as two actions.
- **Primary flow:** read a rumour → open the source catalog → request advice → wait with a provisional card → receive the signal → attach it in the sale dialog → compare nets → sell → read the ticket memo → check the history.

## Data and server needs

- `capBps`, unit, `truthObservedAt`, `expiresAt`, `signalExpiry` and a year index on `AdviceSignalView` (`protocol.ts:1306-1318`); the engine already publishes most of them (`market-advice.ts:692-740`).
- A signal resolution at the sale gate exposed to the client (`AdviceSignalResolution`, `market-advice.ts:484-508`) so the preview can show the bounded adjustment before confirmation.
- A typed delivered-signal list for the sell dialog rather than only the one `adviceSignal` in `MarketingView` (`protocol.ts:1333-1338`).
- A used/ignored state per signal, persisted with the read, for the history table.
- Per-source topic coverage and request cost in the information projection so the picker can limit and price options (`info-desk.tsx:1690-1787`).
- A "request fresh advice" link from a stale card to the `get_advice` action, prefilled with source and topic.
- A receipt line for the advice memo, either as a named settlement row or as a first-class memo field (`settlement-preview.ts:37-50`).

## Accessibility

- Accuracy, bias and lag are a sentence plus a bar, never a bare meter; the source row's accessible name should carry the sentence, not only the table headers.
- Freshness is a word plus days (`fresh`, `aging, 2 days left`, `expired`), never colour alone; today it is only `Nd old` plus a destructive badge.
- The town board is a readable list, not a carousel; the reliability dots are `aria-hidden` beside the word (`info-desk.tsx:804-815`).
- Signal values always show the unit and the observed date; the current view has no unit (`protocol.ts:1306-1318`).
- The sell-dialog picker is keyboard operable, Escape closes it and focus returns to the quantity field through the focus trap (`use-focus-trap.ts:53-57`), and the attached chip is announced politely.
- At 360 px the source table, town board and picker must stack with no horizontal overflow; shared controls are 40 px (`min-h-10` inputs, `size-10` steppers, `action-inputs.tsx:395-400`, `:733-780`), below the 44 px target; axe has not been run and cannot be claimed clean.

## Player mental model and learnability

- **Prerequisites:** the student has a crop to sell and understands that a rumour is not a fact.
- **Likely misconception:** advice is usable the moment it is requested, and a rumour with a confident tone is a quote. Pending cards must say "provisional", and every rumour must keep its band and its "not a quote" line.
- **First success:** request one read, watch it arrive, attach it to a sale and see the bounded adjustment on the preview and ticket.
- **Teaching order:** read a rumour, ask a source, wait for delivery, use a signal in a sale, then read the history.
- **Safe practice:** signals can be ignored and stay in history, and the sale dialog compares the net with and without the signal before confirmation.

## Usability risks

- **Acting on a stale signal** - prevention: countdown, plain "expired" state, year-aware expiry and a picker that excludes stale rows; recovery: request fresh advice or fall back to the sale without it.
- **Attaching a wrong-crop signal** - prevention: the picker filters to fresh, matching signals; recovery: the mismatch message lists the matching ones (`markets-tool-sell-spot.ts:173-192`).
- **Over-trusting an accuracy meter** - prevention: accuracy, bias and lag shown together, with the band as a sentence; recovery: the history compares what the signal said with what the market did.
- **Trust risk - a pending request read as usable advice** - prevention: the pending card says "provisional, do not act yet" and the picker only lists delivered signals; recovery: the delivered card appears with its freshness countdown.
- **Trust risk - a prior-year signal looking fresh** - prevention: expiry carries a year index and the card says "expired" from the engine's absolute date; recovery: request a fresh read.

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

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands (`market-advice.ts:480-555`, `info-advice.ts:460-538`).
- The freshness window and the bounded sale-price multiplier that apply a signal (`market-advice.ts:484-555`).
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
