# Delivery enforcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/32-delivery-enforcement-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The engine enforces delivery through booking, hauling and settlement tools, but the dashboard never states whether a sale needs delivery, has no checklist, and only reports a missing step as a generic tool error.

## What the prompt asks for

- A policy chip on the Market and in the sale dialog: `Delivery required` or `Instant settlement`, with a tooltip explaining who set it.
- A two-column compare in the sale dialog (`This run: delivery required` versus `Direct spot: instant`) so the difference is teachable.
- A delivery checklist card with three rows - Booked, Hauled, Settled - each with its state and enabling action.
- A receipt that shows the path taken (`Delivered: booking #12, ticket #34`) and the posted amount.
- A rejection for a settlement without a booking that names the next action and links to it.
- Warnings: `This buyer requires delivery - nothing is paid at the offer`, `Your load is booked but not hauled`.
- Recovery: book pre-filled with the lot, haul now, or rebook an expired window with the standing consequence.
- An instant-settlement receipt that plainly says `Instant settlement - no delivery was required`.
- A comparison of instant versus delivered outcomes for the same lot.
- An AI cockpit that highlights an early settle attempt and what the model did next.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy chip with source | no | no | no | `SessionView` has no delivery-policy field (`src/_elysia/app/src/protocol.ts:551`); nothing in `src/_astro/src` renders one |
| Sale dialog instant-vs-delivered compare | no | no | no | `ActionDialog`/`SchemaForm` render tool fields only; no compare panel |
| Delivery checklist Booked/Hauled/Settled | no | no | no | Booking, haul and settlement are separate Manual tools; no linked checklist |
| Receipt with path taken | no | no | no | Inbox text blob only (`InboxEntryView.text`); journal shows the tool code |
| Rejection naming the next action | partial | partial | no | Tool errors surface as toast/inbox text (`GameScreen.act`, `manager.ts describeData`); no `Book now` link |
| Warnings and recovery | partial | partial | no | Alerts list may carry market notices (`evidence-lists.tsx`); no delivery-specific warning |
| Instant-settlement receipt copy | no | no | no | Not surfaced |
| Instant-vs-delivered comparison | no | no | no | Not computed anywhere |

## Gaps

- The delivery policy is a run-level setting that is not part of `SessionView` or `TurnContext`, so the UI cannot display it.
- No sale flow groups booking, hauling and settlement into one checklist; each is a separate tool form.
- Tool error codes are shown as prose, without the enabling action or a pre-filled retry.
- The receipt does not say which path was taken, and there is no comparison of instant versus delivered.

## Proposed UX

- **Policy chip** (Guided Farm, market strip and sale dialog header): `Delivery required` or `Instant settlement`, with a tooltip `Set by this benchmark run`.
- **Sale dialog**: a two-column compare: left `This run - delivery required: book, haul, settle`; right `Direct spot - instant: cash at the offer`. Each column lists the price shown for the same lot.
- **Delivery checklist card** (after starting a sale): rows `Booked - day 143, 1,000 bu` / `Hauled - ticket pending` / `Settled - $5,120 posted`; each row has its enabling button (`Book`, `Haul now`, `Settle`).
- **Receipt**: `Delivered - booking #12, ticket #34` or `Instant settlement - no delivery was required`, with the posted amount and a link to the ticket.
- **Rejection**: `This sale requires delivery. Book a haul first.` with `Book now` pre-filled with the lot.
- **Compare drawer**: instant net versus delivered net for the same lot, with the difference explained.
- **Primary flow**: sale -> read policy -> if delivery, checklist -> book -> haul -> settle -> receipt; if instant, confirm -> receipt.

## Data and server needs

- Add the delivery policy to `SessionView` or `TurnContext` (run-level setting) with a source label.
- Expose delivery bookings and their status (booked, hauled, settled) linked to the lot and ticket.
- Return structured rejection details from sale/settle tools: `code`, `reason`, `enablingAction` (`schedule_delivery`), prefill args.
- Include `pathTaken`, `bookingId`, `ticketId`, `postedCents` in `InboxEntryView.details`.
- Provide an instant-versus-delivered quote for the same lot, or the two net figures side by side.
- Redaction: keep freight and ticket math internal; show the resulting net.

## Accessibility

- Policy is text + icon, not colour alone; checklist states are words (`Not booked`).
- Money and quantities carry units.
- The compare panel is readable as a list as well as columns.
- Keyboard path: Market -> lot -> Sell -> checklist rows.
- Reduced motion disables the truck path animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The delivery policy is visible before the player starts a sale.
- [ ] A delivery-required sale cannot post cash until booking and haul are complete.
- [ ] The rejection for a missing booking names the enabling action and links to it.
- [ ] An instant-settlement run clearly says no delivery was required.
- [ ] The receipt shows which path was taken and links the booking and ticket.
- [ ] The player can compare instant versus delivered outcomes for the same lot.

## Core dependencies (out of scope)

- Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it.
- Freight, queue and ticket math belong to the elevator and logistics systems.
