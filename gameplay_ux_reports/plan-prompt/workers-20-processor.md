# Processor counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-20-processor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Processing desk ships a three-step batch wizard over lot records and the processor appears as one generic counterparty row, but the shipment contract (standing effect, payout, pickup day, dated receivable, finished goods and their expiry) and the finished-goods shelf with a spoilage clock are absent from every player-facing screen.

## What the prompt asks for

- Make processor standing visible and earnable through welfare and quality, as a band with a welfare grade and a next-intake window on a Processor card.
- Make a processing shipment a readable contract: intake, pickup day, receivable and finished goods, all previewed before confirmation.
- Teach spoilage: finished goods carry a clock, and a blocked sale names the spoilage state and offers dispose.
- Make the welfare-to-price link explicit beside the payout instead of leaving it in herd data.
- Keep the processor a counterparty with no invented person or home life.
- In Guided Farm: the Processor card in Neighbours or Market, the Send to processing flow, the Finished goods shelf and spoilage alerts; in Manual: processor and value-added tools in the tool browser; in the AI cockpit: a processing job view with standing, shipment, pickup, receivable, finished goods and spoil risk.
- Support send to processing, check standing, view finished goods, sell finished goods, dispose of spoiled goods and negotiate (rounds consumed, terms respond).
- Show the Processor card (name, kind badge, standing band, welfare grade, next intake window), the Send dialog (lot details, standing effect, expected payout, pickup date, finished goods), the Finished goods shelf (product, quantity, value, expiry countdown, status), the Receivable tracker and the Standing history timeline, with the empty state "Nothing ready for processing."
- Before commitment show the payout, pickup date, finished goods and their expected shelf life; warn when welfare standing is strained and when goods expire.
- After commitment: a journal line, a receivable dated on pickup day, and shelf items when they arrive.
- Recover from spoiled goods, low standing, a missed pickup, a clawback and a rejected lot whose reason is specific and whose lot stays in inventory.
- Progress from basic processing at the first animal product, to the shelf and spoilage clock, to the standing panel, then negotiation, higher-value products and multiple processors.
- Keep processing logistics separate from the processor relationship, and never send animals or milk without confirmation.
- In AI mode, show the shipment decision, its standing effect and the finished-goods outcome.
- Accessibility: expiry as date plus countdown plus status word, standing as number plus band, shelf cards that reflow to a list, consistent money and quantity formatting, reduced motion for shelf animation, and sell separated from dispose in confirmation dialogs.

## Current UX support

Legend: yes = the surface does the job today; partial = some raw or adjacent support exists but the player-facing job is not done; no = nothing in the dashboard does it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor card with standing, welfare grade and intake window | partial | no | no | No processor card; a generic counterparty row can appear in `counterparty-panel.tsx:124-297`, and `counterparty-plan.ts:9` includes processor kinds |
| Send-to-processing contract preview (payout, pickup, goods) | partial | partial | no | `processing-batch-wizard.tsx:24-115` previews lot, quantity and warnings only; no payout, pickup day or finished goods |
| Lot readiness and selection | partial | partial | no | `processing-plan.ts:77-109` picks records by kind regex; nothing marks a lot "ready for processing" |
| Finished goods shelf with expiry countdown and status | no | no | no | No shelf component; graded lots with shelf life are projected at `observe-views.ts:5069-5097` but `protocol.ts:950` keeps postharvest untyped and no desk reads it |
| Spoilage alert with blocked sale and dispose | partial | partial | partial | Alerts reach text lists only (`office-dialog.tsx:629-655`, `journal-panel.tsx:355-388`); `dispose_expired_finished_good` exists as a Manual tool (`value-added-processing.ts:299`) |
| Receivable tracker (dated, pending/collected) | no | no | no | Receivables appear at most as record text (`settlement-plan.ts:155-159`) and a sentence in `settlement-preview.ts:339` |
| Standing history timeline | no | no | no | `counterparty-plan.ts:287-305` lists linked records, not standing events with signed deltas |
| Negotiate with rounds and terms | no | partial | no | The generic negotiate action opens `settle_negotiated_sale` (`action-catalog.ts:806-812`); negotiation tools live at `advanced-systems.ts:169-586` |
| Welfare-to-price link beside the payout | no | no | no | Processor terms are computed at `observe-views.ts:1571-1590` but dropped by `BuyerTermsView` (`protocol.ts:790-794`) |
| AI processing view | no | no | partial | `AIScreen.tsx:806-820` streams log lines; `decision-trace.ts:3-100` has no processing or processor domain |

## Gaps

- `src/_astro/src/components/game/processing-batch-wizard.tsx:33-40` picks the first available process action, `:62-72` just prefills and closes into the generic form, and `:82` says the engine settles yield, grade and value later - so the player never sees a payout, pickup day or finished-goods outcome before commitment.
- `src/_astro/src/game/processing-plan.ts:143-147` prints "unknown until processed" for expected output and only shows shelf life when the lot record happens to carry a `shelf|expiry` field (`:148-153`); there is no finished-goods estimate or expiry date.
- `src/_astro/src/components/game/storage-desk.tsx:363-447` covers grain risk (wet, hot, hold window, sample grade) but has no finished-goods section, expiry countdown or blocked-for-sale state; the flower guidance branch (`lot-quality.ts:798-830`) is the only shelf-life copy.
- `src/_elysia/app/src/protocol.ts:950` types postharvest as `unknown`, so `gradedLots` with `shelfLifeDays`, `spoiled` and `enablingTool` (`observe-views.ts:5069-5097`) never reach a component; the Storage desk only reads `desks.storage` (`desk-views.ts:26-32`).
- `src/_astro/src/components/game/counterparty-panel.tsx:167-198` shows one standing number and band for any counterparty, `:213-225` warns only about generic due/payment fields, and nothing states what the band changes for processor terms, welfare grade or intake.
- `src/_astro/src/game/counterparty-plan.ts:318-323` consumes only identity/standing keys, so processor contract fields such as intake windows or clawback amounts are silently dropped even when the record carries them.
- `src/_astro/src/game/action-catalog.ts:574-580` maps the visible "dispose" verb to `collect_waste`, not to `dispose_expired_finished_good` (`value-added-processing.ts:299`), so the only recoverable spoiled-goods verb is hidden in the tool browser.
- `src/_astro/src/game/suggestions.ts:195-221` builds a card only for storage heating and holding-window risk; a spoilage or processor-standing alert produces no suggestion and no action.
- No receivable tracker exists: `context.records` may hold receivable-shaped records, and `settlement-plan.ts:155-159` is the only place that names them, inside a forced-settlement view.
- The processor's standing history is not projected: reputation records expose score/band only (`observe.ts:2425-2429`), with no per-event cause list.

## Proposed UX

- **Processor card (Guided, Neighbours -> Processor section, or the Market desk header):** counterparty name, "Processor" kind badge, standing "68/100 - Good", welfare grade "Welfare B", next intake "Fri - day 42", open receivables total and a one-line "why this matters" ("Good standing: standard intake windows and prices").
- **Send to processing dialog (replacing the current wizard's review step):** step 1 picks a lot with a readiness chip (Ready / Expiring / Held); step 2 shows a contract preview card - standing effect ("+0 this shipment"), expected payout as a labeled estimate with a band, pickup day, finished goods list (product, quantity, expected shelf life) and a welfare grade line; Confirm is the only primary button and the receipt stamps the pickup date.
- **Finished goods shelf (Storage desk section, above Lot passport):** one card per finished lot with product, quantity and unit, value, expiry date plus "in 3 days" countdown and a status word (Good / Expiring / Blocked), and Sell or Dispose buttons; a Blocked card states "Expired on day 41 - cannot be sold" and offers Dispose only.
- **Receivable tracker (Processing desk):** dated rows (booked day, pickup day, amount, Pending / Collected) with a running total; a collected row links to the receipt.
- **Standing panel:** a score with band, a short history of welfare events, deliveries and clawbacks with signed deltas and reasons, and a "what moves it" list (welfare, quality, rejected lots, clawbacks).
- **Negotiation room:** round meter ("Round 2 of 4"), current terms, the processor's last move, a concession indicator and an expiry countdown, with Accept separated from Withdraw.
- **Spoilage alert card:** appears in Suggestions and the Processing desk when a finished lot enters its last three days; it names the lot, days left and the sale value at risk, with Sell and Dispose.
- **Primary flow:** "Milk ready for processing" -> open Send -> read payout, pickup and finished goods -> confirm -> receivable appears dated -> goods arrive on the shelf -> sell before expiry -> standing nudges and the next preview shows it.
- **Empty states:** "Nothing ready for processing." with a link to the animals or storage desk; "No finished goods."; "No receivables."

## Data and server needs

- Project a typed `processing` slice into `DeskViews` (`protocol.ts:931-962`): pending shipments, pickup day, expected payout band, finished goods with `expiryDay`, `shelfLifeDays`, `spoiled`, `valueCents`, and receivables with `bookedDay`, `collectionDay`, `amountCents`, `status`.
- Type the existing `postharvest` slice (`protocol.ts:950`) so `gradedLots` (`observe-views.ts:5069-5097`) can drive the shelf instead of staying opaque.
- Expose the processor reputation key, welfare grade, intake window and the terms multiplier already computed in `observe-views.ts:1571-1590` by widening `BuyerTermsView` (`protocol.ts:790-794`).
- Emit processor-standing events (welfare, delivery, clawback) as a bounded history list beside the score.
- Extend `PreviewResult` for `send_to_processing` (`markets.ts:1390`), `process_value_added_batch` (`value-added-processing.ts:111`) and `process_livestock` (`animal-care.ts:1136`) with payout, pickup day, finished goods and standing delta.
- Turn spoilage and pickup alerts into actionable alerts carrying the lot id and enabling tool (`dispose_expired_finished_good` or `sell_direct`), instead of free text.

## Accessibility

- Expiry is always date plus countdown plus a status word, never a colour alone; the status chip keeps its text under reduced motion.
- Standing is number plus band plus a one-word outlook, with the band never encoded only by tone.
- Shelf cards are a definition list per card and reflow to a single-column list under narrow widths; the receivable table keeps row headers and a caption.
- Money and quantities use the same formatter and units across shelf, receivable and preview (`money`, lot unit).
- Reduced motion removes shelf card animation and the negotiation meter transition; the numbers and round count remain.
- The Send dialog and the Sell/Dispose confirmations trap focus and keep Sell visually separated from Dispose.

## Player mental model and learnability

- **Prerequisites:** the student has an animal or milk lot ready and knows a sale can settle after delivery rather than at pickup.
- **Likely misconception:** the shipment pays when it leaves the farm. The preview must show the pickup day and the dated receivable, and the shelf must show the finished-goods expiry, so cash-on-shipment is corrected before commitment.
- **First success:** send one lot to processing, read the payout and pickup date on the receipt, then sell the finished goods before the expiry countdown blocks them.
- **Teaching order:** send a lot, read the receivable, sell finished goods in time, read standing, then negotiate terms; higher-value products and multiple processors come later.
- **Safe practice:** the send dialog previews standing, payout and shelf life before commitment, and a blocked shelf item can still be disposed of cleanly, so nothing is lost by experimenting.

## Usability risks

- **Ignoring the finished-goods expiry** - prevention: the shelf card shows a date, a countdown and a status word, and the alert names the value at risk; recovery: sell at the buyer or dispose, with the write-off named in the receipt.
- **Expecting cash on shipment day** - prevention: the receivable tracker marks Pending versus Collected with both dates; recovery: the journal explains a pickup delay and the moved date.
- **Reading a low-welfare payout as a bug** - prevention: the standing band and welfare grade sit beside the payout on the preview; recovery: Improve welfare lists the levers and their expected standing effect.
- **Trust risk: a blocked sale that looks like a UI error** - prevention: "Expired on day 41 - cannot be sold" appears on the card and in the dialog; recovery: Dispose is offered with the disposal charge previewed.

## Emotional experience and pacing

- **Before:** pride - the animals are ready and the processor knows this farm.
- **During:** planning the shipment, then watching the shelf clock as the deadline approaches.
- **After:** satisfaction when finished goods sell in time; a clean, non-punitive loss when they spoil.
- **Peak and ending:** finished goods arriving on the shelf is the peak; the receivable clearing is the ending. The spoilage clock should read as a deadline, not a threat - no dread, no red flashing.

## Juice and feedback moments

- **Shipment booked** (level 2): the truck leaves and the pickup date stamps onto the receivable row; reduced motion: the date appears instantly; sound: none.
- **Finished goods arrive** (level 2): shelf cards fill with product, quantity and expiry; reduced motion: final cards; sound: soft clink, opt-in.
- **Spoilage warning** (level 1): the expiry chip turns amber with "expiring" and the days left; reduced motion: same text; sound: none.

## Open questions

- Is the shelf's expiry clock fair for a student who has never handled perishable finished goods, or should the first shipment be non-perishable?
- Does welfare standing change behaviour, or is it only noticed when the payout is lower?
- Should a spoiled item be disposed automatically at a cost, or always wait for the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can send a lot to processing and understand the payout and pickup date without reading JSON.
- [ ] Finished goods show an expiry countdown and are blocked from sale when spoiled.
- [ ] Processor standing changes with welfare and quality events and affects terms.
- [ ] A receivable is dated and collected once.
- [ ] A spoiled or rejected lot never becomes cash.
- [ ] The processor is shown as a counterparty, not a persona.

## Core dependencies (out of scope)

- Payout pricing, welfare standing effects, spoilage timers, pickup scheduling and clawbacks are engine rules (`reputation.ts:315-380`); the UX presents them.
- The processor is a reputation key; a named staff identity would require catalog work.
- No home life is simulated for the processor.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - `src/_astro/src/components/game/processing-batch-wizard.tsx:33-40` picks the first available process action, `:62-72` just prefills and closes into the generic form, and `:82` says the engine settles yield, grade and value later - so the player never sees a payout, pickup day or finished-goods outcome before commitment. - still open
  - `src/_astro/src/game/processing-plan.ts:143-147` prints "unknown until processed" for expected output and only shows shelf life when the lot record happens to carry a `shelf|expiry` field (`:148-153`); there is no finished-goods estimate or expiry date. - still open
  - `src/_astro/src/components/game/storage-desk.tsx:363-447` covers grain risk (wet, hot, hold window, sample grade) but has no finished-goods section, expiry countdown or blocked-for-sale state; the flower guidance branch (`lot-quality.ts:798-830`) is the only shelf-life copy. - still open
  - `src/_elysia/app/src/protocol.ts:950` types postharvest as `unknown`, so `gradedLots` with `shelfLifeDays`, `spoiled` and `enablingTool` (`observe-views.ts:5069-5097`) never reach a component; the Storage desk only reads `desks.storage` (`desk-views.ts:26-32`). - still open
  - `src/_astro/src/components/game/counterparty-panel.tsx:167-198` shows one standing number and band for any counterparty, `:213-225` warns only about generic due/payment fields, and nothing states what the band changes for processor terms, welfare grade or intake. - still open
  - `src/_astro/src/game/counterparty-plan.ts:318-323` consumes only identity/standing keys, so processor contract fields such as intake windows or clawback amounts are silently dropped even when the record carries them. - still open
  - `src/_astro/src/game/action-catalog.ts:574-580` maps the visible "dispose" verb to `collect_waste`, not to `dispose_expired_finished_good` (`value-added-processing.ts:299`), so the only recoverable spoiled-goods verb is hidden in the tool browser. - still open
  - `src/_astro/src/game/suggestions.ts:195-221` builds a card only for storage heating and holding-window risk; a spoilage or processor-standing alert produces no suggestion and no action. - still open
  - No receivable tracker exists: `context.records` may hold receivable-shaped records, and `settlement-plan.ts:155-159` is the only place that names them, inside a forced-settlement view. - still open
  - The processor's standing history is not projected: reputation records expose score/band only (`observe.ts:2425-2429`), with no per-event cause list. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
