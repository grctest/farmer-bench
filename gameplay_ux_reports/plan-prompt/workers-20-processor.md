# Processor counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-20-processor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Processing desk already reads lines, batches, finished lots, an aging ladder and a read-only sale panel, and the batch wizard previews the deal, but the processor itself is one counterparty row: there is no processor card, no welfare grade, no standing effect, no pickup-day contract, no dated receivable tracker and no single finished-goods shelf.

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
| Processor card with standing, welfare grade, intake window | partial | partial | no | One counterparty row `counterparty-panel.tsx:98-130`; standing gauge `:183-215`; plan lines `counterparty-plan.ts:521-532`; no welfare grade or intake window in any view, queue tool only `markets.ts:2091-2099` |
| Send to processing flow | partial | partial | no | Catalog entry `action-catalog.ts:1188-1193`; engine tool `markets.ts:1391-2020`; generic action form `action-dialog.tsx:422-456`; the value-added wizard is a separate flow `processing-batch-wizard.tsx:288-369` |
| Contract preview: payout, pickup, standing effect, finished goods, shelf life | partial | partial | no | Engine returns all of it `markets.ts:1962-2015`; preview shows an outcome banner and changed sections only `action-dialog.tsx:467-505`; batch preview `processing-batch-wizard.tsx:241-286` |
| Processor standing history | partial | no | no | Causes from the bounded community slice `counterparty-plan.ts:364-427`; panel `counterparty-panel.tsx:217-261`; the engine keeps only the latest reason `reputation.ts:476-505` |
| Welfare-to-price link | partial | no | no | Welfare multiplier in the result `markets.ts:2004-2010`; welfare card is a certification surface `certification-desk.tsx:294-448`; standing authority `reputation.ts:440-456` |
| Finished goods shelf with status words | partial | partial | no | Batches `processing-desk.tsx:296-396`; packhouse lots `:546-680`; flower lots `florist-bench.tsx:221-318`; no shared good/expiring/blocked status |
| Spoilage blocks the sale, with salvage and dispose | partial | partial | no | Salvage line `processing-desk.tsx:246-251`; aging ladder `processing-plan.ts:246-293`; expired packhouse exit `processing-desk.tsx:638-675`; the shelf itself offers no Sell/Dispose pair |
| Dated receivable tracker (pending vs collected) | partial | partial | no | Scheduled processing item `markets.ts:1864-1875`; receivables ledger `:1893`; buyer receivables tab `contract-book.tsx:253-291`; buyer totals `buyer-card.tsx:93-114`; no processor pending/collected view |
| Rejected lot stays in inventory | yes | yes | n/a | `markets.ts:1736-1755` returns `DELIVERY_REJECTED` before any removal; `outcome-banner.tsx` explains the code |
| Negotiation with the processor | partial | partial | no | Negotiation room `contract-book.tsx:660-763`; its empty state points to a buyer or supplier card, not the processor `:668-672` |
| AI processing job view | no | no | partial | Generic decision trace `decision-trace-panel.tsx:163-237`, mounted in `RunDetail.tsx:580`; no lot, pickup, standing or shelf detail |
| Empty state "Nothing ready for processing" | no | no | no | Only the search result text "No processing records match" `processing-desk.tsx:841-844` |

## Gaps

- The processor is not a place: it is one row in the counterparty list and one quick-action button, with no card that names its standing, welfare grade or next intake window.
- The shipment contract is hidden inside a generic form: the engine returns pickup day, payout, carcass grade, welfare score, standing before/after and terms (`markets.ts:1962-2015`), while the receipt renders at most four cents-keyed lines and drops the standing delta, welfare multiplier and pickup day (`action-dialog.tsx:905-934`).
- The Send to processing preview is not a deal: it shows the outcome banner and changed sections (`action-dialog.tsx:467-505`) rather than lot, processor, standing, payout, pickup and finished goods with shelf life.
- No single finished-goods shelf exists: value-added batches live in `processing-desk.tsx:296-396`, graded packhouse lots in `:546-680`, flower lots in `florist-bench.tsx:221-318`, and each uses its own wording instead of one status vocabulary.
- The spoilage clock is informational, not a gate: `agingLadder` warns in words (`processing-plan.ts:246-293`), but the shelf has no per-item Sell/Dispose with the write-off named, and no "blocked" state.
- No receivable tracker exists: the dated scheduling item and receivables ledger entry (`markets.ts:1864-1893`) surface only through obligations and buyer totals, never as pending versus collected rows for this processor.
- Processor standing has no history: the cause list is bounded and the engine keeps one latest reason per counterparty (`counterparty-plan.ts:364-427`, `reputation.ts:476-505`), so welfare events and clawbacks cannot be reviewed.
- The intake window is discovered by refusal: slot capacity is validated inside `send_to_processing` (`markets.ts:1410-1445`), and `get_processor_queue` (`markets.ts:2091-2099`) is not surfaced on any card.
- No "Improve welfare" recovery exists from a low-payout preview; welfare levers sit in the animal desks and the certification welfare card, disconnected from the shipment.
- The empty state is a search miss, not a teaching moment; it never says what makes a lot ready or where finished goods go.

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

- Project a `processor` slice: standing score, band, price multiplier, terms multiplier, settlement lag, daily capacity, used head, next window and welfare grade, from `getBuyerStanding` (`markets.ts:1400-1414`) and the processor reputation key (`reputation.ts:322-378`).
- Extend `ValueAddedDeskView` (`protocol.ts:2657-2668`) with per-batch `expiryDay`, `daysLeft`, `status`, `blockedReason`, `disposalCostCents` and the standing attached to each batch.
- Project scheduled processing receivables (scheduled id, pickup day, amount, collected state) as a typed list instead of leaving them inside obligations (`markets.ts:1864-1875`).
- Extend `PreviewResult` for `send_to_processing` with contract rows: pickup day, payout labelled estimate, welfare multiplier, standing before/after, terms multiplier and finished-goods forecast.
- Carry a per-counterparty standing event feed from the reputation record; the latest reason is not a history (`reputation.ts:476-505`).
- Reuse `/preview` and `get_processor_queue` (`markets.ts:2091-2099`); a read route for the shelf would let expiry refresh without a tool round.

## Accessibility

- Expiry is a date, a countdown and a status word, never colour alone - `agingLadder` (`processing-plan.ts:246-293`) is already the pattern.
- Standing is a number, a band word and a threshold sentence, matching `counterparty-panel.tsx:183-215`.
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
