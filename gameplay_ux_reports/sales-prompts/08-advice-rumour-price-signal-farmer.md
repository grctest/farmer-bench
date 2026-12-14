# Advice, rumour and price signals - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/08-advice-rumour-price-signal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - `get_advice` can buy a source-specific read, deliver a lagged signal and attach a capped price signal to `sell_spot`, and the Market desk shows the latest signal's accuracy, bias and expiry, but there is no source catalog, rumour feed, provisional/pending card, signal picker, freshness countdown or history, and the engine's rumour briefings never reach the screen.

## What the prompt asks for

- Information with a face: advice sources with accuracy, bias and lag, and rumours with a reliability band.
- Advice is provisional until delivered; acting on a stale signal is worse than waiting.
- Every signal carries its crop, commodity and date so relevance can be judged.
- The player weighs cost, wait and trust before paying.
- The applied adjustment is visible and bounded, never a mystery price.
- Relationships: neighbours and buyers become better sources as standing grows.
- Guided Farm: an Information desk, a Grapevine card in the Inbox, delivered-signal cards and a signal picker in the sell dialog.
- Manual: the advice request form, the information-value form and Records → Information → Sources and Signals.
- AI cockpit: a decision card showing the model reading a source, waiting, then applying or rejecting a signal with a reason.
- Source cards, rumour feed, delivered card, sell picker, signal history and empty states.
- Cost and wait before requesting; delivered state with freshness; preview with and without the signal; ticket echo; stale signals rejected; rumours never certain.
- Progression from rumours to paid advice to a comparison table, plus failure recovery and accessibility requirements.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Browse sources with accuracy, bias, lag, cost and topics | no | partial | partial | The only source-shaped readout is the latest `adviceSignal` (`market-depth.tsx:494-525`): sourceId, topic, value ± band, accuracy, bias, expiry, conflict warning; no source list, lag or cost. `get_advice` is a Market quick action (`action-catalog.ts:597-602`) whose form exposes source and topic fields. |
| Rumour feed with reliability band and origin | no | no | no | The engine builds seeded rumour items with a published reliability band (`info-network.ts:172-215`, `:345-380`), but no "rumour" string exists in `src/_astro` or `src/_elysia`. |
| Request advice with cost and expected wait, then confirm | no | partial | partial | Paid reads charge cash and owner time and stage a signal after the published lag (`info-advice.ts:238-272`); the generic dialog shows tool details but no cost/wait summary before commit. |
| Pending/provisional state: "do not act yet" | no | no | no | The same-day read is `decisionUsable=false` by design (`info-advice.ts:272`), but `AdviceSignalView` (`protocol.ts:748-760`) has no provisional or delivered field, so no surface can label it. |
| Delivered card with observed date, delivered date and freshness | partial | partial | partial | The Info desk Advice reads list shows source, topic, value ± band and expiry day (`info-desk.tsx:646-688`); observed date, delivered date and a fresh/aging/expired word are missing (`ADVICE_KEYS`, `observation.ts:257-269`). |
| Attach a signal to a sale and preview the bounded adjustment | no | partial | partial | `sell_spot` accepts `signalRef` (`action-catalog.ts:466-473`; `markets-tool-sell-spot.ts:154-196`), rejects stale or mismatched signals (`:163-191`) and caps the move at 100 bps (`market-advice.ts:68`); the Guided sale wizard has no signal picker (`grain-sale-wizard.tsx`). |
| Ticket echoes the applied signal | no | partial | partial | `adviceSaleMemo` is returned by the sale tool (`markets-tool-sell-spot.ts:195-196`, `:692-712`) and appears in the turn receipt (`journal-panel.tsx:157-197`); the settlement preview shows no signal line. |
| Signal history: what it said, what the market did, what the player did | no | no | no | No screen reads advice history; `RecordsDialog` lists record ids only (`records-dialog.tsx:76-105`). |
| Ignore a signal and keep it in history | no | no | no | No ignore verb in the UI and no ignore tool was found in the registry. |
| Stale or wrong-crop signal cannot be attached | no | partial | partial | The engine refuses with a code and reason (`markets-tool-sell-spot.ts:163-191`), but the player meets it only after typing a ref into a free-text field. |
| Rumours always show reliability and origin | no | no | no | No rumour surface exists at all. |
| Same seed, same signals and adjustments | yes | yes | yes | Advice draws, lag and the cap are seeded engine terms (`market-advice.ts`, `info-network.ts`). |

## Gaps

- No Information desk: the player sees one latest signal chip, not a set of sources with topics, cost and lag.
- No rumour surface even though the information network produces rumour briefings with origin and reliability (`info-network.ts:345-380`).
- Cost, expected wait and covered topics are not summarized before a paid read; they are buried in a long tool description (`info-advice.ts:272`).
- Provisional and delivered signals look the same: `decisionUsable` never reaches the projection.
- Freshness is only an expiry day; there is no "expires in 3 days" word or countdown, and no aging state.
- The Guided sale wizard offers no signal picker, so the bounded ±1% adjustment cannot be previewed before the sale form; `signalRef` is a free-text input in the generic form.
- The settlement preview does not echo the signal, so the player cannot see the net with and without it side by side.
- There is no history comparing the claim with the outcome, and no ignore verb; a source that is chronically wrong cannot be evaluated or dropped.
- Buyer and neighbour standing exist as data, but no source card ties standing to reliability.

## Proposed UX

- **Information desk** in the Market area (or the Info desk): a "Who to trust" list of source cards and a Grapevine strip. Each source card shows icon, name, topics, an accuracy bar with a number, a bias sentence ("usually a little high"), lag ("arrives 2 days late"), cost and a `Request` button. Each rumour card shows a reliability pill, the origin (neighbour, buyer, radio), the claim with its crop and date, and `Verify` which opens the matching source.
- **Request sheet**: topic and subject pickers limited to crops the player has, the cost, expected wait, source reliability, and the line "The first observation is provisional; do not act until it is delivered." Confirm is one button; no cash moves without it.
- **Pending card**: "Requested day 92 · provisional, do not act yet · expected day 94" with the source and subject. The `Use in a sale` action is disabled while pending, with the reason attached.
- **Delivered signal card**: value with unit and error band, observed date, delivered date, a freshness word plus days, the source accuracy, and `Use in a sale` / `Ignore`.
- **Sell dialog signal picker**: only fresh, crop-matching signals; each row reads "expected effect +$0.04/bu (-0.8%) · capped at ±1%". The ticket preview shows base, adjustment and net with and without the signal before confirmation.
- **Signal history** table: source, subject, claim, market outcome, player action (used in sale / ignored / expired), with a filter by crop.
- Empty state: "No signals yet. Request advice or talk to a neighbour."
- Primary flow: read a rumour → verify or request paid advice → see cost and wait → confirm → see the provisional card → receive the delivered card → attach it in the sale dialog → read the bounded adjustment and net → settle → see the memo on the ticket and the signal marked used in history.

## Data and server needs

- `AdviceSourceView`: sourceId, label, topics, accuracy, bias, lagDays, costCents, standingBand and nextAvailableDay, from the advice source catalog and reputation state.
- Extend `AdviceSignalView` (`protocol.ts:748-760`) with subjectId, cropId, unit, observedDay, deliveredDay, `decisionUsable`, `signalExpiry`, `usedInSaleId` and `ignored`.
- Project rumour briefings from the information network (`info-network.ts:345-380`) into the Info desk: tag, origin, reliability, claim, observed day and subject.
- Put the signal resolution into the `sell_spot` preview details: base price, multiplier, adjustment cents, capBps and net, matching `adviceSaleMemo` (`markets-tool-sell-spot.ts:692-712`).
- History needs a bounded projection of advice reads with their outcome; if no record exists, say so and omit the table rather than reconstructing it from text.
- Ignore and cancel verbs need engine tools; no ignore tool exists today, so the UI must not offer it until it does.
- Extend `protocol.ts` with `AdviceSourceView`, `RumourView` and `SignalHistoryView`, keep redaction for source internals, and keep the cap server-owned.

## Accessibility

- Accuracy, bias and lag are always text plus a bar, with a full-sentence alternative.
- Freshness is a word ("fresh", "aging", "expired") plus days, never colour alone.
- The Grapevine is a readable list, not a carousel, and the source cards are keyboard reachable in a stable order.
- Signal values always show the unit and the source date.
- Reduced motion disables card flips and ticker movement; the delivered state change is still announced in an `aria-live` region.
- The sell picker is a labelled list with a text description of the expected effect, so the adjustment is not encoded only in a number colour.

## Player mental model and learnability

- **Prerequisites:** the student has a crop to sell and understands that a rumour is not a fact; without that, reliability bands read as decoration.
- **Likely misconception:** advice is usable the moment it is requested. The pending card says "provisional, do not act yet" in words, and a rumour always carries its band.
- **First success:** request one piece of advice, wait for delivery, attach it to a sale, and see the bounded adjustment on both the preview and the ticket.
- **Teaching order:** read a rumour → request paid advice → wait for delivery → use a signal in a sale → read the history. The picker stays hidden until a delivered signal exists.
- **Safe practice:** a signal can be ignored and stays in history, and the sell preview shows the net with and without it before confirmation.

## Usability risks

- **Acting on a stale signal** - prevention: a freshness word plus countdown and a plain expired state, with `Use in a sale` disabled; recovery: request fresh advice or complete the sale without it.
- **Attaching a wrong-crop signal** - prevention: the picker filters to fresh, matching signals and shows the crop on each row; recovery: the mismatch message lists the matching signals instead of only a code.
- **Over-trusting one accuracy meter** - prevention: accuracy, bias and lag are shown together, never as one score; recovery: history compares what the signal said with what the market did.
- **Trust risk - provisional read presented as usable advice** - prevention: the provisional chip and a disabled use action until delivery; recovery: the card explains that only the delayed signal is decision-usable and links the pending request.

## Emotional experience and pacing

- **Before:** curiosity mixed with scepticism - who is usually right? The Grapevine should feel like gossip, the source list like a Rolodex.
- **During:** the wait should feel deliberate, not dead; the provisional label keeps the player honest while the countdown ticks quietly.
- **After:** discernment - the player learns which source to trust, not just whether the sale was good.
- **Peak and ending:** the delivered signal arriving is the peak; the history comparing advice with outcomes is the ending. Remove the feeling of a slot machine from the reliability pill.

## Juice and feedback moments

- **Rumour card** (level 1): the reliability pill and origin appear with the claim; reduced motion: same; sound: none.
- **Signal delivered** (level 2): the card changes to delivered with the value and freshness countdown; reduced motion: instant state change with the text; sound: one radio crackle, opt-in.
- **Sale with a signal attached** (level 2): the ticket memo echoes the signal and the bounded adjustment; reduced motion: static memo; sound: none.
- **AI cockpit advice decision** (level 0-1): the model's source read, wait and apply/reject choice with its reason appear as static rows tagged `AI` in the decision trace; no radio crackle; sound: none.

## Open questions

- Do students use rumours at all once paid advice exists, or does the reliability band make rumours feel safe enough?
- Is a ±1% cap small enough to keep advice honest, or too small to matter to a sale?
- Should a chronically wrong source be droppable from the list, or is a low accuracy meter enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every source shows accuracy, bias, lag, cost and covered topics before a request.
- [ ] A provisional observation is never presented as usable advice.
- [ ] A stale, forged or wrong-crop signal cannot be attached to a sale.
- [ ] The applied signal adjustment is shown before the sale and echoed on the ticket.
- [ ] Rumours always show a reliability band and their origin.
- [ ] The same seed produces the same signals and the same applied adjustments.

## Core dependencies (out of scope)

- The advice generation model with its seeded noise, bias and lag, and the rumour reliability bands (`info-network.ts`, `market-advice.ts`).
- The freshness window and the bounded sale-price multiplier that apply a signal (`ADVICE_SALE_PRICE_CAP_BPS`, `market-advice.ts:68`).
- Whether the information-value tool has any sale effect; if it is advisory-only, the UI must present it as reading material.
- Source availability and relationship state.
- Ignore, cancel or drop-source verbs if the product wants them: they need engine tools that do not exist yet.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No Information desk: the player sees one latest signal chip, not a set of sources with topics, cost and lag.
  - No rumour surface even though the information network produces rumour briefings with origin and reliability (`info-network.ts:345-380`).
  - Cost, expected wait and covered topics are not summarized before a paid read; they are buried in a long tool description (`info-advice.ts:272`).
  - Provisional and delivered signals look the same: `decisionUsable` never reaches the projection.
  - Freshness is only an expiry day; there is no "expires in 3 days" word or countdown, and no aging state.
  - The Guided sale wizard offers no signal picker, so the bounded ±1% adjustment cannot be previewed before the sale form; `signalRef` is a free-text input in the generic form.
  - The settlement preview does not echo the signal, so the player cannot see the net with and without it side by side.
  - There is no history comparing the claim with the outcome, and no ignore verb; a source that is chronically wrong cannot be evaluated or dropped.
  - Buyer and neighbour standing exist as data, but no source card ties standing to reliability.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
