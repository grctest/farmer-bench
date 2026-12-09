# Processor counterparty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/workers-20-processor.md` against the current FarmBench dashboard.

## Verdict

Partially supported - processing shipments, value-added batches and the processor queue are Manual tools, but there is no Processor card, Send-to-processing dialog, finished-goods shelf, expiry countdown or receivable tracker.

## What the prompt asks for

- Make processor standing visible and earnable through welfare and quality.
- Make a processing shipment a clear contract: intake, pickup day, receivable and finished goods.
- Teach spoilage: finished goods have a clock, and holding them too long blocks the sale.
- Make the welfare-to-price link explicit.
- Keep the processor a counterparty with no invented person or home life.
- Provide the Processor card in Neighbours or Market, the Send to processing flow, the Finished goods shelf and spoilage alerts.
- Support send to processing, check standing, view finished goods, sell finished goods, dispose of spoiled goods and negotiate.
- Show the processor card with name, kind badge, standing band, welfare grade and next intake window.
- Show the send dialog with lot details, standing effect, expected payout, pickup date and the finished goods you will receive.
- Show the finished-goods shelf with product, quantity, value, expiry countdown and status (good, expiring, blocked).
- Show a receivable tracker with dated payments, collected and pending.
- Preview the payout, pickup date, finished goods and expected shelf life.
- Warn when welfare standing is strained (lower payout) and when finished goods will expire.
- After commitment: journal line, receivable dated on pickup day, shelf items when they arrive.
- A blocked sale names the spoilage state and offers dispose.
- Recover from spoiled goods, low standing, missed pickup, clawback and a rejected lot (specific reason, lot stays in inventory).
- In AI mode, show the shipment decision, standing effect and finished-goods outcome.
- Expiry as date + countdown + status word, standing number plus band, shelf cards reflow, consistent formatting, reduced motion, sell/dispose separated.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Processor card with standing | no | no | no | No processor view; standing stays in the observation |
| Send a lot to processing | no | partial | no | `send_to_processing`, `process_livestock`, `process_harvest_lot` are Manual tools in `PlayScreen`'s tool browser |
| Finished goods shelf | no | no | no | No shelf component; finished lots appear only in inventory rows |
| Expiry countdown and blocked sale | no | partial | no | Inventory and `sell` show no spoilage state; the engine code surfaces after the fact |
| Receivable tracker | no | no | no | Receivables are records/ledger entries at most; no tracker |
| Standing history | no | no | no | No history projection |
| Preview payout, pickup and finished goods | partial | partial | no | `PreviewResults` shows code/sections/primitive details |
| Welfare-to-price explanation | no | no | no | Welfare data is in the herd observation and never linked to processor terms |
| Negotiation rounds | no | partial | no | Negotiation tool is Manual-only; no rounds panel |
| AI processing view | no | no | no | `AIScreen.tsx` streams raw log lines |

## Gaps

- `src/_astro/src/game/action-catalog.ts` has no processing verb or lot target; processing is specialist-only.
- `src/_astro/src/components/play/holdings-card.tsx` lists product holdings as label plus quantity, with no expiry or blocked state.
- `src/_astro/src/components/game/records-dialog.tsx` lists ids; there is no receivable or finished-goods record view.
- `src/_elysia/app/src/sessions/observation.ts` does not project processor standing, queue, receivables or shelf items.
- `src/_astro/src/components/game/journal-panel.tsx` would show spoilage as a code in the last turn, not a shelf alert.
- `src/_elysia/app/src/sessions/manager.ts` preview cannot show payout, pickup date or shelf life.

## Proposed UX

- **Processor card (Guided, Neighbours or Market):** name, kind badge, standing "68 - Trusted", welfare grade, next intake window and open receivables total.
- **Send to processing dialog:** lot picker (animal or milk lot), processor, preview rows - standing effect, expected payout, pickup date, finished goods (product, quantity, shelf life). Confirm is the only primary action.
- **Finished goods shelf:** cards with product, quantity, value, expiry date + countdown + status word (Good / Expiring / Blocked) and Sell or Dispose. Spoiled cards are blocked with a reason.
- **Receivable tracker:** dated rows with Pending / Collected and a total; collected rows link to the ledger entry.
- **Standing history:** welfare events, deliveries and clawbacks with signed deltas.
- **Low standing warning:** "The processor is offering a lower price at this standing." with Improve welfare.
- **Primary flow:** lot says "Ready for processing" -> Send -> pick processor -> read payout and pickup -> Confirm -> receivable appears -> finished goods arrive -> shelf warns as the clock runs down -> Sell before expiry.

## Data and server needs

- Add a `processor` projection: standing, band, welfare grade, price multiplier, intake window, queue position and negotiation state.
- Add `finishedGoods` (productId, quantity, valueCents, producedDay, expiryDay, status) and `receivables` (dueDay, amountCents, status, ledgerRef) to `TurnContext`/`SessionDetail`.
- Link herd welfare to the processor's price terms in the displayed explanation (the engine supplies the numbers).
- Extend `PreviewResult` with payout, pickup date, finished goods and shelf life.
- Surface expiring finished goods and missed pickups as actionable alerts with Dispose or Sell.
- Add `GET /api/sessions/:sessionId/processor` and `GET /api/sessions/:sessionId/receivables`; reuse `/preview`.

## Accessibility

- Expiry is a date, a countdown and a status word.
- Standing is a number plus a band.
- Shelf cards reflow to a list on narrow screens.
- Money and quantity formatting is consistent.
- Reduced motion removes shelf animation.
- Confirmation dialogs separate Sell from Dispose.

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

- Payout pricing, welfare standing effects, spoilage timers, pickup scheduling and clawbacks are engine rules. The UX presents them.
- The processor is a reputation key; a named staff identity would require catalog work.
- No home life is simulated for the processor.
