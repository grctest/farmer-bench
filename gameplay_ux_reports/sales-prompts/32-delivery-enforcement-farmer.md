# Delivery enforcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/32-delivery-enforcement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine enforces delivery on standard runs, refuses early settlement with a named next step, and the haul-and-settle wizard already chains Book -> Haul -> Settle; but the policy is never stated in the UI, there is no policy chip, no delivery checklist, no instant-versus-delivered comparison, no receipt path line, and the rejection is shown as a red failure rather than a guided next step.

## What the prompt asks for

- The delivery policy made explicit: a run or buyer either requires delivery or settles a spot sale directly, and the player always knows which.
- When delivery is required, an obvious path: book, haul, settle; pay only at the delivered ticket.
- When delivery is not required, say so plainly so an instant sale is understood, not suspicious.
- A settlement attempt without a booking rejected with an error that names the next action.
- The policy consistent across the market screen, sale preview, receipt and journal.
- A Market header policy chip ("Delivery required" / "Instant settlement") with a tooltip on who set it.
- A sale dialog with a two-column compare ("This run: delivery required" versus "Direct spot: instant").
- A three-row delivery checklist - Booked, Hauled, Settled - with states and the enabling action on each row.
- A receipt showing the path taken ("Delivered: booking #12, ticket #34") and the posted amount.
- An expired window rebooked with the standing consequence stated.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy visible before a sale | no | no | no | policy is engine state `market-system.ts:273-306`; no chip in `market-desk.tsx` or `grain-sale-wizard.tsx` |
| Delivery-required sale cannot post cash early | yes | yes | n/a | `markets-tool-sell-spot.ts:342-362`; cap on booking `logistics.ts:1370-1405` |
| Rejection names the enabling action | partial | partial | no | reason names `haul_load/settle_elevator` but no `enablingTool` `markets-tool-sell-spot.ts:346-360`; banner reads only the tool field `outcome-banner.tsx:91-98` |
| Rejection shown as a guided step, not failure | no | no | no | `DELIVERY_REQUIRED` is not in `HELD_CODES` `outcome-banner.tsx:20-38`, so it renders red "did not go through" `outcome-banner.tsx:69-83` |
| Three-row checklist (Booked/Hauled/Settled) | partial | partial | no | next-step text only `haul-settle-wizard.tsx:113-126`; stage mapping `haul-plan.ts:5-23` |
| Receipt path line ("Delivered: booking, ticket") | no | no | no | journal receipt shows code and message only `journal-panel.tsx:166-187` |
| Instant-settlement receipt says no delivery was required | no | no | no | no such copy in `language.ts` or the receipt |
| Compare instant versus delivered for one lot | no | no | no | no side-by-side component |
| Policy consistent on market, preview, receipt, journal | no | no | no | none of the four surfaces states the policy |
| Rebook an expired window with consequence | no | no | no | miss is applied in `market-system.ts:1020-1085`; no UI notice or rebook |
| Cockpit highlights an early settle attempt | no | no | no | transcript lists tool names only `protocol.ts:270-277` |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The policy is invisible: `deliveryEnforcementEnabled` is derived from run state and is always on for the standard config (`market-system.ts:273-306`), yet no screen says "Delivery required". A player discovers it only by being refused.
- The refusal is misclassified: `DELIVERY_REQUIRED` is absent from `HELD_CODES` and `HELD_PREFIXES` (`outcome-banner.tsx:20-32`), so `classifyOutcome` returns `failed` and the banner reads "That did not go through" in destructive tones (`outcome-banner.tsx:34-44`, `69-83`) for a lawful, expected next step.
- The refusal has no button: the data carries `reason` and destination but no `enablingTool` (`markets-tool-sell-spot.ts:346-360`), and `enablingToolOf` reads only `enablingTool`/`nextEnablingTool` fields (`outcome-banner.tsx:91-98`), so no "Book now" appears even though the reason names hauling.
- The second refusal is worse: `scheduleHaulBooking` returns `DELIVERY_REQUIRED` with `{ lotId, reason }` when no `fieldId` exists (`logistics.ts:651-657`), giving the player no destination, no day and no link.
- No checklist state: the wizard prints one "Next step" sentence (`haul-settle-wizard.tsx:113-126`) from `deliveryStage` (`haul-plan.ts:5-23`), but there is no Booked / Hauled / Settled row with done/not-done and an action per row.
- No receipt path: the journal receipt itemizes tool names and codes (`journal-panel.tsx:166-187`); nothing records "Delivered via booking #12, ticket #34" or links them.
- No instant-versus-delivered teaching: the sale wizard has one channel list (`grain-sale-wizard.tsx:35-38`) and no compare panel, so an instant settlement looks identical to a delivered one except for the absence of a truck.
- The policy is not echoed after an instant sale: there is no "Instant settlement - no delivery was required" copy anywhere, so silence is ambiguous.
- `scheduleHaul` and `truckId` are schema arguments of `sell_spot` (`input-schema-fallbacks.ts`), so the form can render them as unexplained controls; a player can trigger a booking without knowing what it does.
- The AI cockpit cannot show an early settle attempt or its recovery: `TranscriptEntryView` carries only tool names and an error code (`protocol.ts:270-277`).

## Proposed UX

- **Policy chip** in the Market header and on every sale dialog: a lock-truck icon with text - `Delivery required` or `Instant settlement` - and a tooltip "Set by this run's market rules; you cannot change it here."
- **Sale dialog compare**: two columns for the selected lot - "This run: delivery required - book, haul, settle; paid at the ticket" versus "Direct spot: instant - paid at the offer". The active column is marked `This sale`, the other is greyed but readable. A one-line verdict: "You will be paid at the elevator ticket, not now."
- **Delivery checklist** replacing the "Next step" sentence: three rows - `Booked` (window, destination), `Hauled` (truck, load), `Settled` (ticket) - each with a state word (`Not booked`, `In progress`, `Done`) and its enabling button. The next row is highlighted; later rows are locked with a reason.
- **Rejection card**: an amber "paper" card, not a red failure - "This sale requires delivery. Nothing is paid at the offer." with a primary `Book now` button prefilled with the lot, and a secondary `See instant channels`.
- **Receipt path line**: "Delivered: booking #12, ticket #34 - $1,842 posted" or "Instant settlement - no delivery was required - $1,790 posted", with the booking and ticket as links.
- **Expired window**: a notice on the checklist - "Window expired day 143. Standing -6, $32 penalty. Rebook" - with the consequence in numbers and a pre-filled rebook.
- **Primary flow**: Market -> lot -> Sell -> policy chip -> (delivery) checklist -> Book -> Haul -> Settle -> receipt path; (instant) preview -> Sell -> receipt saying no delivery was required.

## Data and server needs

- Include the delivery policy and its source in `TurnContext` (from `deliveryEnforcementEnabled`, `market-system.ts:273-306`) and in the run summary so the chip is state-derived, not a client guess.
- Add `enablingTool` (and a prefill payload) to `DELIVERY_REQUIRED` data in both `sell_spot` (`markets-tool-sell-spot.ts:346-360`) and `scheduleHaulBooking` (`logistics.ts:651-657`).
- Project the booking id, status, due day and ticket id onto the sale result so the checklist and receipt path can render them; the booking is currently not a client record (`records.ts:20-32`).
- Return `settlementPath: 'delivered' | 'instant'` and `bookingId`/`ticketId` in `InboxEntryView.details` (`protocol.ts:1179-1189`).
- Map `DELIVERY_WINDOW_MISSED` notices into an alert or typed journal event with days late, standing delta and penalty cents (`market-system.ts:1060-1085`).
- Hide or explain the `scheduleHaul`/`truckId` schema arguments in the guided form until the checklist asks for them (`action-catalog.ts:1180-1234`).

## Accessibility

- Policy is text plus icon, never colour alone; the checklist states are words (`Not booked`, `Hauled`, `Settled`).
- Money and quantities carry units; the checklist is a semantic ordered list with `aria-current="step"` on the next row.
- Keyboard path: Market -> lot -> Sell -> checklist rows; the `Book now` button receives focus when the rejection card appears.
- The compare panel is readable as a list as well as two columns.
- Reduced motion disables the truck path animation; the state words carry the meaning.
- Mode labels stay visible: `Guided Farm` on the market, `Manual` + `Human` on the form, `AI` on the cockpit.

## Player mental model and learnability

- **Prerequisites:** the student has sold once and knows a sale can post cash immediately.
- **Likely misconception:** every sale pays at the offer. Some runs require delivery: book, haul, settle, and cash posts only at the ticket.
- **First success:** read the policy chip, complete a delivery-required sale through the three-row checklist, and collect cash at the ticket.
- **Teaching order:** policy chip -> instant versus delivery compare -> checklist -> rejection copy and the `Book now` fix -> receipt path line.
- **Safe practice:** the first sale is instant; the first delivery-required buyer arrives with the guided checklist, and a refused sale changes nothing.

## Usability risks

- **Expecting cash at the offer on a delivery run** - prevention: "nothing is paid at the offer" sits in the dialog before the button; recovery: the rejection names the next step and offers `Book now`.
- **Booking but not hauling** - prevention: the checklist shows `Hauled` as not done with its enabling action; recovery: `Haul now` from that row.
- **Assuming an instant sale was a bug because no truck moved** - prevention: the receipt says "Instant settlement - no delivery was required"; recovery: the compare panel shows both paths side by side.
- **Missing an expired window** - prevention: the window date on the booking row and a closing warning; recovery: `Rebook` with the standing consequence stated.

## Emotional experience and pacing

- **Before:** mild uncertainty about the fine print.
- **During:** a clear three-step rhythm with visible progress.
- **After:** trust - the policy was stated and honoured.
- **Peak and ending:** the final `Settled` row ticking is the peak; the receipt showing the path taken is the ending. Remove surprise: the policy is never discovered after the fact.

## Juice and feedback moments

- **Policy chip** (level 1): the lock-truck chip toggles between delivery and instant with its tooltip; reduced motion: same; sound: none.
- **Checklist row ticks** (level 2): Booked, then Hauled, then Settled each enable and tick; reduced motion: instant ticks; sound: a soft check, opt-in.
- **Receipt path line** (level 1): the receipt lists "Delivered: booking #12, ticket #34"; reduced motion: same; sound: none.
- **Rejection card** (level 1): the card appears with the enabling button, not a bare toast; reduced motion: same; sound: none.

## Open questions

- Do students understand the difference between instant and delivered prices without a worked comparison?
- Should the first delivery-required buyer be optional or mandatory in the tutorial?
- Is the three-row checklist enough, or does the haul step need its own screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The delivery policy is visible before the player starts a sale.
- [ ] A delivery-required sale cannot post cash until booking and haul are complete.
- [ ] The rejection for a missing booking names the enabling action and links to it.
- [ ] An instant-settlement run clearly says no delivery was required.
- [ ] The receipt shows which path was taken and links the booking and ticket.
- [ ] The delivery checklist reflects the real state of the sale.
- [ ] The player can compare instant versus delivered outcomes for the same lot.

## Core dependencies (out of scope)

- Whether a run or buyer requires delivery is a run-level engine setting (`market-system.ts:273-306`); the UI can only display it.
- Freight, queue and ticket math belong to the elevator and logistics systems (`elevator.ts:563-700`).
- Window-miss standing deltas and penalties are marketing-channel rules (`direct-channels.ts:199-207`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The policy is invisible: `deliveryEnforcementEnabled` is derived from run state and is always on for the standard config (`market-system.ts:273-306`), yet no screen says "Delivery required". A player discovers it only by being refused.
  - The refusal is misclassified: `DELIVERY_REQUIRED` is absent from `HELD_CODES` and `HELD_PREFIXES` (`outcome-banner.tsx:20-32`), so `classifyOutcome` returns `failed` and the banner reads "That did not go through" in destructive tones (`outcome-banner.tsx:34-44`, `69-83`) for a lawful, expected next step.
  - The refusal has no button: the data carries `reason` and destination but no `enablingTool` (`markets-tool-sell-spot.ts:346-360`), and `enablingToolOf` reads only `enablingTool`/`nextEnablingTool` fields (`outcome-banner.tsx:91-98`), so no "Book now" appears even though the reason names hauling.
  - The second refusal is worse: `scheduleHaulBooking` returns `DELIVERY_REQUIRED` with `{ lotId, reason }` when no `fieldId` exists (`logistics.ts:651-657`), giving the player no destination, no day and no link.
  - No checklist state: the wizard prints one "Next step" sentence (`haul-settle-wizard.tsx:113-126`) from `deliveryStage` (`haul-plan.ts:5-23`), but there is no Booked / Hauled / Settled row with done/not-done and an action per row.
  - No receipt path: the journal receipt itemizes tool names and codes (`journal-panel.tsx:166-187`); nothing records "Delivered via booking #12, ticket #34" or links them.
  - No instant-versus-delivered teaching: the sale wizard has one channel list (`grain-sale-wizard.tsx:35-38`) and no compare panel, so an instant settlement looks identical to a delivered one except for the absence of a truck.
  - The policy is not echoed after an instant sale: there is no "Instant settlement - no delivery was required" copy anywhere, so silence is ambiguous.
  - `scheduleHaul` and `truckId` are schema arguments of `sell_spot` (`input-schema-fallbacks.ts`), so the form can render them as unexplained controls; a player can trigger a booking without knowing what it does.
  - The AI cockpit cannot show an early settle attempt or its recovery: `TranscriptEntryView` carries only tool names and an error code (`protocol.ts:270-277`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
