# Processor counterparty - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/workers-20-processor.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the Processing desk now reads lines, batches, finished lots, an aging ladder, a read-only sale panel with lien and salvage states, a packhouse grade shelf and a flower bench, the batch wizard previews the deal, and the processor now has a real standing number behind it (`observe-views.ts:1747-1766`, `:2015-2035`); but the processor is still just a row (`processor`, labelled `Community · reputation` in the directory) with no processor card, no welfare grade (grep finds no `welfareGrade` anywhere), no intake window, no contract preview, no dated pending/collected receivable tracker, no single finished-goods shelf with good/expiring/blocked status and Sell/Dispose per item, and no AI processing job view. Worse, the processor-specific terms the engine computes are filtered out before they reach the browser (`observation.ts:945-954`).

## What the prompt asks for

- Make processor standing visible and earnable through welfare and quality.
- Make a processing shipment a clear contract: intake, pickup day, receivable and finished goods.
- Teach spoilage: finished goods have a clock, and holding them too long blocks the sale.
- Make the welfare-to-price link explicit.
- Keep the processor a counterparty with no invented person or home life.
- Provide a Processor card (name, kind, standing band, welfare grade, next intake window), a Send to processing dialog, a Finished goods shelf, a Receivable tracker and a Standing history.
- Preview payout, pickup date, finished goods and expected shelf life before commitment; warn on strained welfare and expiring stock; after commitment post a journal line, a dated receivable and shelf items.
- Recover specifically from spoiled goods, low standing, a missed pickup, a clawback and a rejected lot.
- Show expiry as a date, a countdown and a status word; standing as number plus band; reflow the shelf and tracker at 360 px.
- Give AI mode a processing job view with standing, shipment, pickup, receivable, finished goods and spoil risk.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor card with standing, welfare grade, intake window | partial | partial | no | Buyer standing card for the `processor` row in Neighbours (`neighbours-desk.tsx:293`, `:720-741`; facts `buyer-card.tsx:39-92`, card `:120-166`), and the counterparty row with standing (`counterparty-panel.tsx:114-128`, `:184-216`). The engine computes processor price/terms/delivery standing (`observe-views.ts:2015-2035`), but the Elysia view forwards only band, blacklist and price multiplier (`observation.ts:945-954`). No welfare grade anywhere; `get_processor_queue` (`markets.ts:2086-2093`) is not in the frontend. |
| Send to processing flow | partial | partial | no | Catalog entry `action-catalog.ts:1192-1197`; engine tool `markets.ts:1418-2018`; generic action form and wizard `action-dialog.tsx:471-540`; the value-added batch is a separate flow `processing-batch-wizard.tsx:287-370`. |
| Contract preview: payout, pickup, standing effect, finished goods, shelf life | partial | partial | no | The engine returns pickup, payout, standing before/after, welfare multiplier, grade, capacity and remaining slots (`markets.ts:1954-2015`); the preview shows an outcome banner and changed sections only (`action-dialog.tsx:506-540`); batch preview `processing-batch-wizard.tsx:240-285`. |
| Processor standing history | partial | no | no | Causes from the community slice (`counterparty-plan.ts:367-430`; panel `counterparty-panel.tsx:218-262`), latest reason kept by the engine (`reputation.ts:461-490`), linked history table (`counterparty-panel.tsx:291-334`). No welfare, delivery or clawback timeline for the processor. |
| Welfare-to-price link | partial | no | no | Welfare score and multipliers are in the result (`markets.ts:1998-2000`); welfare certification card is a separate surface (`certification-desk.tsx:295-407`); standing writer `reputation.ts:423-458`. Nothing joins the two at the shipment. |
| Finished goods shelf with status words | partial | partial | no | Batches on line cards (`processing-desk.tsx:297-397`); packhouse graded lots (`:470-692`, list `:547-683`); flower lots (`florist-bench.tsx:217-314`). Each uses its own wording; no shared good/expiring/blocked vocabulary. |
| Spoilage blocks the sale, with salvage and dispose | partial | partial | no | Salvage value in the sale panel (`processing-desk.tsx:247-252`); aging ladder with text bands (`processing-plan.ts:247-294`); expired packhouse exit with `Dispose`/`Sell for salvage` (`processing-desk.tsx:641-678`). The line-card sale panel is read-only (`:239-293`), so the shelf has no per-item Sell/Dispose pair. |
| Dated receivable tracker (pending vs collected) | partial | partial | no | Scheduled processing item and receivable posting (`markets.ts:1884-1911`); generic receivables tab with contract, buyer, due, amount and status (`contract-book.tsx:332-397`); buyer totals (`buyer-card.tsx:95-103`). Only outstanding rows are published (`observation.ts:744-766`), so collected receivables vanish; no processor view. |
| Rejected lot stays in inventory | yes | yes | n/a | `DELIVERY_REJECTED` returns before removal (`markets.ts:1766`, `:1815`); `outcome-banner.tsx` explains the code. |
| Negotiation with the processor | partial | partial | no | Negotiation room with rounds, band bar, offers, probe ledger and withdraw/reopen (`contract-book.tsx:627-775`); its empty state points to a buyer or supplier card, not the processor (`:817-822`). |
| AI processing job view | no | no | partial | Generic decision trace grouped by round with errored decisions (`decision-trace-panel.tsx:190-291`), mounted at `RunDetail.tsx:668`; no lot, pickup, standing or shelf detail. |
| Empty state "Nothing ready for processing" | no | no | no | Only the search miss `No processing records match.` (`processing-desk.tsx:844-847`). |

## Gaps

- **The processor is not a place.** There is no processor card: one buyer-standing row (`buyer-card.tsx:120-166`), one counterparty row and quick actions. The row is labelled `Community · reputation` because the reputation slice entry has no kind (`counterparty-plan.ts:175-194`), so even the word "processor" only appears as the id. No welfare grade or intake window exists in any view.
- **The processor's real standing is computed and then dropped.** `observe-views.ts:2015-2035` projects `processorStandingKey`, price multiplier, terms multiplier, reputation score and delivery standing into `buyerTerms`, but `buyerTermsView` keeps only `standingBand`, `blacklisted` and `priceMultiplier` (`observation.ts:945-954`), so the dashboard shows the generic `processor` reputation row instead of the resolved standing that prices a shipment (`buyer-standing.ts:153-214`). (new)
- **The shipment contract is hidden inside a generic form.** The engine returns pickup day, payout, carcass grade, welfare score, standing before/after and terms (`markets.ts:1954-2015`), while the receipt renders every settlement-shaped detail (`settlement-preview.ts:37-50`) but still drops the standing delta, welfare multiplier and pickup day because those keys are not settlement-shaped. (partly fixed: more lines than the old four)
- **The Send to processing preview is not a deal.** It shows the outcome banner and changed sections (`action-dialog.tsx:506-540`) rather than lot, processor, standing, payout, pickup and finished goods with shelf life.
- **No single finished-goods shelf exists.** Value-added batches live in `processing-desk.tsx:297-397`, graded packhouse lots in `:547-683`, flower lots in `florist-bench.tsx:217-314`, each with its own wording instead of one status vocabulary.
- **The spoilage clock is informational, not a gate on the line shelf.** `agingLadder` warns in words (`processing-plan.ts:247-294`) and the packhouse expired lot offers Dispose or salvage (`processing-desk.tsx:641-678`), but a line's SalePanel is read-only and there is no per-item Sell/Dispose with a blocked state.
- **No processor receivable tracker.** The dated scheduled item and receivables posting (`markets.ts:1884-1911`) surface only through obligations and the generic outstanding-receivables tab (`contract-book.tsx:332-397`); collected rows are not published (`observation.ts:744-766`).
- **Processor standing has no history.** (partly fixed) The panel now shows the latest reason with its day and a linked history table (`counterparty-panel.tsx:218-262`, `:291-334`), but welfare events, deliveries and clawbacks are not a timeline and the engine keeps one reason (`reputation.ts:461-490`).
- **The intake window is discovered by refusal.** Slot capacity and pickup validation sit inside `send_to_processing` (`markets.ts:1584-1609`), and `get_processor_queue` (`markets.ts:2086-2093`) has no dashboard entry point.
- **No `Improve welfare` recovery** from a low-payout preview; welfare levers sit in the animal desks and the certification welfare card, disconnected from the shipment.
- **The empty state is a search miss**, not a teaching moment; it never says what makes a lot ready or where finished goods go.

## Proposed UX

- **Processor card (Guided, Market or Neighbours):** `🏭 Milltown Meat Co · processor`, standing `63 - Neutral` with a one-line terms sentence, `Welfare grade B`, `Next intake: day 121 · 28 head left`, and buttons `Send livestock`, `Finished goods`, `Receivables`.
- **Send to processing dialog, three short steps:** (1) pick the herd or lot with head, weight and welfare band; (2) read the contract; (3) confirm. The contract restates lot, processor, welfare grade, `Payout estimate $4,180`, `Pickup day 128`, `Receivable collected on pickup`, and `Finished goods: 780 kg cheese · 60-day shelf`.
- **Standing block inside the dialog:** score, band, price multiplier and terms multiplier, each with a why-line such as `Better standing shortens the settle lag from 16 to 14 days`, plus `Improve welfare` linking to the herd's welfare levers.
- **Finished goods shelf:** one list across value-added, packhouse and flower output - product, quantity, value, `expires day 145`, `11 days left`, and a status word `good / expiring / blocked`. Per row: `Sell`, `Move to cooler`, `Dispose` with the disposal charge.
- **Receivable tracker:** dated rows `day 128 · pickup · $4,200 · pending` that flip to `collected`, with a total and an overdue marker; each row links to its ledger posting.
- **Standing history:** a timeline of welfare events, deliveries, grade outcomes and clawbacks with day, signed delta and reason.
- **Spoilage banner:** `Two lots expire in 3 days and one is blocked. Sell or dispose before day 145.` with `Review shelf`.
- **Missed pickup recovery:** `The pickup was missed; the receivable moved to day 132.` with `See reason` and `Contact processor`.
- **Empty state:** `Nothing ready for processing. Animals and milk lots appear here when they are ready.`
- **Manual:** keep the tool form but render the same contract block - graded payout, standing lines, pickup day - above the irreversible confirmation.
- **AI cockpit:** a processing job strip per turn - lot, head, pickup day, payout, standing delta, finished goods - each line linked to the settled result and the journal entry.

## Data and server needs

- Forward the processor standing already computed: extend `BuyerTermsView` and `buyerTermsView` (`observation.ts:945-954`) to carry `processorStandingKey`, price/terms multipliers, reputation score and delivery standing from `observe-views.ts:2015-2035`.
- Project a `processor` slice: standing score, band, welfare grade, daily capacity, used head and next window, from `getBuyerStanding` (`markets.ts:1426-1436`) and the processor reputation key (`reputation.ts:339-356`).
- Extend `ValueAddedDeskView` (`protocol.ts:3073-3084`) and `FinishedGoodView` (`:3043-3055`) with per-lot `expiryDay`, `daysLeft`, `status`, `blockedReason` and `disposalCostCents`.
- Project scheduled processing receivables (scheduled id, pickup day, amount, collected state) as a typed list; today only outstanding contract receivables are published (`observation.ts:744-766`).
- Extend `PreviewResult` for `send_to_processing` with contract rows: pickup day, payout labelled estimate, welfare multiplier, standing before/after, terms multiplier and finished-goods forecast (`markets.ts:1954-2015` already returns most of it).
- Carry a per-counterparty standing event feed from the reputation record; the latest reason is not a history (`reputation.ts:461-490`).
- Reuse `/preview` and `get_processor_queue` (`markets.ts:2086-2093`); a read route for the shelf would let expiry refresh without a tool round.

## Accessibility

- Expiry is a date, a countdown and a status word, never colour alone - `agingLadder` (`processing-plan.ts:247-294`) is already the pattern.
- Standing is a number, a band word and a threshold sentence, matching `counterparty-panel.tsx:184-216`.
- Shelf rows reflow to a definition list at 360 px; the table keeps a caption and right-aligned tabular figures.
- Money and quantities always carry units (`$`, kg, head, days) through the shared `money()` formatter.
- `Sell` and `Dispose` are separated by layout and by a confirmation; `Dispose` names the charge before the button.
- Reduced motion removes the shelf fill animation and the counts appear final; focus is trapped in the dialog and Escape cancels.
- Each shelf item's accessible name includes its status word, not just its amber colour.

## Player mental model and learnability

- **Prerequisites:** the student has an animal or milk lot ready and knows a sale can settle after delivery, not at pickup.
- **Likely misconception:** the shipment pays when it leaves the farm. The preview must show the pickup day and the dated receivable before the first send.
- **First success:** send one lot, read the payout and pickup date, then sell the finished goods before the expiry countdown blocks them.
- **Teaching order:** send a lot -> read the receivable -> sell finished goods in time -> read standing -> improve welfare -> negotiate terms.
- **Safe practice:** the send preview is free to open and cancel, a rejected lot stays in inventory with the reason, and a blocked shelf item can still be disposed of cleanly.

## Usability risks

- **Ignoring the finished-goods expiry** - prevention: one shelf with date, countdown and status word plus a banner when anything is near the line; recovery: `Sell` at a buyer or `Dispose`, with the write-off named.
- **Expecting cash on the shipment day** - prevention: the receivable tracker marks `pending` versus `collected` with dates and the settlement lag; recovery: the journal explains a pickup delay and the moved date.
- **Reading a low welfare payout as a bug** - prevention: the welfare grade and multiplier sit beside the payout with the standing terms; recovery: `Improve welfare` lists the levers and the expected effect.
- **A pending receivable read as paid** - prevention: the tracker uses the words `pending` and `collected` with dates, never a colour alone; recovery: the journal explains the pickup delay and the moved date.
- **Trusting the generic standing row as the processor's terms** - prevention: label the resolved processor standing beside the shipment, not the unfiltered reputation row; recovery: show the settlement lag the terms produce. (new)
- **Dispose mistaken for Sell on the shelf** - prevention: distinct labels, layout and a confirmation, with the write-off cost on `Dispose`; recovery: a disposed item cannot be sold afterwards and the receipt says so.

## Emotional experience and pacing

- **Before:** pride - the animals are ready and the processor knows this farm.
- **During:** planning the shipment while watching the shelf clock, with the contract legible at a glance.
- **After:** satisfaction when finished goods sell in time; a clean, non-punitive loss when they spoil.
- **Peak and ending:** finished goods arriving on the shelf is the peak; the receivable clearing is the ending. Remove dread from the spoilage clock - it should be a deadline, not a threat.

## Juice and feedback moments

- **Shipment booked** (level 2): the truck leaves and the pickup date stamps onto the receivable row; reduced motion: the date appears instantly; sound: none.
- **Finished goods arrive** (level 2): shelf cards fill with product, quantity and expiry, ending on the settled counts; reduced motion: final cards; sound: soft clink, opt-in.
- **Spoilage warning** (level 1): the expiry chip turns amber with `expiring · 3 days left`; reduced motion: same; sound: none.

## Open questions

- Is the shelf expiry clock fair for a student who has never handled perishable finished goods, or should the first shipment be non-perishable?
- Does welfare standing change behaviour, or is it only noticed when the payout is lower?
- Should a spoiled item be disposed of automatically at a cost, or always wait for the player?

## Acceptance criteria

- [ ] A student can send a lot to processing and understand the payout and pickup date without reading JSON.
- [ ] Finished goods show an expiry countdown and are blocked from sale when spoiled.
- [ ] Processor standing changes with welfare and quality events and affects terms.
- [ ] A receivable is dated and collected once.
- [ ] A spoiled or rejected lot never becomes cash.
- [ ] The processor is shown as a counterparty, not a persona.
- [ ] No raw tool name, JSON or lot id appears on the send dialog or shelf; each shelf item names its product and status in words.
- [ ] The send preview restates standing, payout, pickup date and shelf life, and the booked shipment ends in an in-dialog receipt with `Send another`.
- [ ] A pending receivable is never shown as collected, and a disposed item can no longer be sold.
- [ ] At 360 px the shelf and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the spoilage block.

## Core dependencies (out of scope)

- Payout pricing, welfare standing effects, spoilage timers, pickup scheduling, slot capacity and clawbacks are engine rules (`markets.ts`, `reputation.ts`, value-added processing); the UX presents them.
- The processor is a reputation key; a named staff identity or portrait would require catalog work.
- A per-delivery payment record is not persisted; only outstanding receivables are published.
- No home life is simulated for the processor.
