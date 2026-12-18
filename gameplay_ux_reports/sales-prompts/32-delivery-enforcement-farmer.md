# Delivery enforcement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/32-delivery-enforcement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine enforces delivery on runs with hauling infrastructure and refuses an early settlement with `DELIVERY_REQUIRED` plus an enabling tool, and Book → Haul → Settle is modelled end to end with a real Delivery queue table; but the dashboard never states the policy before the sale, has no three-row checklist or path-bearing receipt, cannot compare the instant and delivered outcomes, and the `haul_load` the rejection points at still needs a `fieldId` the haul form does not ask for.

## What the prompt asks for

- The delivery policy made explicit: a run or buyer either requires delivery or settles spot directly, and the player always knows which.
- When delivery is required, an obvious Book → Haul → Settle path, with cash paid only at the delivered ticket.
- When delivery is not required, a plain statement that the sale was instant, so it is understood rather than suspicious.
- A settlement attempt without a booking rejected with an error that names the next action.
- The same policy shown consistently on the market screen, the sale preview, the receipt and the journal.
- Guided Farm: a policy chip in the market header, the sale dialog, a delivery checklist card and the receipt.
- Manual: the spot form with a delivery policy field, the booking form and the settlement ticket.
- AI cockpit: the model's sale attempt, the rejection if it skipped delivery, and the settlement after hauling.
- Two-column compare of "This run: delivery required" against "Direct spot: instant".
- A three-row checklist (Booked, Hauled, Settled) with states and the enabling action on each row, plus an in-dialog receipt linking booking and ticket.
- Warnings, a pre-filled "Book now" rejection, and "Rebook" for an expired window with the standing consequence.
- Accessibility: policy as text plus icon, checklist states as words, units on money, the compare readable as a list, reduced motion for the truck path, a complete keyboard path, 360 px stacking, and axe-clean surfaces.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Policy visible before the sale | no | no | no | No policy chip or copy exists in the client (no "Delivery required"/"Instant settlement" matches under `src/_astro/src`); the market header is a row of counts (`market-desk.tsx:955-962`, `:995-1006`), and the flag appears only inside a tool result (`markets-tool-sell-spot.ts:951`, `logistics.ts:2076-2079`). |
| No cash before booking and haul | partial | yes | partial | `sell_spot` enforces delivery when the run has infrastructure or the flag is set (`markets-tool-sell-spot.ts:288-293`, `:342-360`), `haul_load` requires a same-day booking covering the bushels (`logistics.ts:1069-1087`) and `settle_elevator` needs the lot at the elevator (`logistics.ts:1496-1533`); the UI cannot show that state before the attempt. |
| Rejection names the enabling action | partial | partial | partial | `DELIVERY_REQUIRED` carries `enablingTool: haul_load` and the lot id (`markets-tool-sell-spot.ts:342-360`) and plain copy exists (`language.ts:39`); the banner renders a raw "Open haul_load" button with no lot prefill and no "Book a window" step (`outcome-banner.tsx:552-562`). |
| Instant settlement clearly stated | no | no | no | No instant-path copy exists; a direct sale simply posts, and the receipt has no path line (`action-dialog.tsx:1043-1133`). |
| Receipt shows path and links booking and ticket | no | no | no | `SettlementReceiptView` carries ticket, lot, day, net and an optional work order only (`protocol.ts:1457-1464`), rendered as a flat list (`market-depth.tsx:856-924`). |
| Checklist reflects the real sale state | partial | partial | partial | The haul wizard derives the next link from status text and lists bookings with a next stage (`haul-plan.ts:7-25`, `haul-settle-wizard.tsx:219-250`); there is no Booked/Hauled/Settled row set and the wizard closes after opening the next action (`haul-settle-wizard.tsx:81-95`). |
| Compare instant versus delivered | no | no | no | The only buyer comparison scales a lot's net quote by standing (`market-depth.tsx:630-689`); neither freight nor delivery delay enters it. |
| Result visible in journal and inbox | yes | yes | partial | Tool results render in the receipt and outcome banner with their details (`action-dialog.tsx:1080-1109`, `outcome-banner.tsx:596-615`); nothing links a sale result to its booking or ticket. |
| No raw id or tool name on the checklist | partial | partial | no | Counterparty pickers label buyers with the id itself (`entity-options.ts:271-275`) and the banner prints the raw tool name and code (`outcome-banner.tsx:552-562`, `:611-615`). |
| Quantities bounded, windows open, freight and day stated | partial | partial | no | The sale wizard bounds quantity to the lot (`grain-sale-wizard.tsx:72-85`); the booking day is a 1-365 number (`action-fields.ts:713-718`) while the engine also enforces receiving hours (`logistics.ts:1309-1325`); freight and a settlement day are not restated in the dialog. |
| Policy, freight and both nets readable before choosing | no | partial | no | Fee bands and elevator rates are shown (`market-depth.tsx:692-749`), but no screen puts the instant net beside the delivered net for one lot. |
| In-dialog receipt and an enforcement test | partial | partial | no | The generic receipt stage exists and ends with "Do another" (`action-dialog.tsx:1043-1133`); the e2e spec now asserts the engine refusal and marks the player-surface expectations as expected failures (`ux_playwright/specs/sales-prompts/32-delivery-enforcement-farmer.e2e.ts:43-80`). |
| Axe, 360 px, keyboard | no | no | no | No axe or 360 px coverage exists for the sale dialog; the compare panel and checklist do not exist to test. |

## Gaps

- The delivery policy is a run-level fact the player only discovers by being refused: `deliveryEnforcementEnabled` is returned by `settle_elevator` (`logistics.ts:2076-2079`) and `sell_spot` (`markets-tool-sell-spot.ts:951`) but never projected into a desk view (`protocol.ts:1505-1529`).
- The sale surface offers no policy chip, no tooltip naming who set it, and no two-column compare; the market header is a row of counts (`market-desk.tsx:955-962`).
- The rejection is a generic outcome banner: the plain sentence is followed by the raw code and a raw tool-name button (`outcome-banner.tsx:552-562`, `:611-615`), and the lot is not carried into the booking.
- The rejection points at `haul_load`, but the flow's first missing step is a booking (`schedule_delivery`), and `haul_load` itself returns `UNKNOWN_FIELD` when no `fieldId` is supplied (`logistics.ts:954-958`) while the haul form never asks for one (`action-fields.ts:719-724`). The "next action" can therefore lead straight into a second refusal.
- There is no checklist; the wizard is two steps (Lot, Delivery) and then hands off to the generic action dialog (`haul-settle-wizard.tsx:97-147`), so Booked, Hauled and Settled are never shown together.
- The final row does not tick into a receipt: the wizard closes on confirm (`haul-settle-wizard.tsx:81-95`) and the persisted receipt has no booking reference (`protocol.ts:1457-1464`).
- An instant sale has no explanatory line, so a sale with no truck movement looks like a bug.
- A delivered amount pending settlement is never labelled "pending at ticket"; only the pre-sale estimate carries an estimate stamp (`game-flows.tsx:105-132`).
- The `enforceDelivery`, `scheduleHaul` and `truckId` arguments exist in the engine (`markets-tool-sell-spot.ts:288-293`, `:342-371`) but the `sell_spot` description never names them, so the generated schema drops them (`registry.ts:392-413`) and neither mode can inspect or use the policy before the sale.
- New: when enforcement is on, the sale picks its delivery destination from the top of the ranking (`markets-tool-sell-spot.ts:310-324`) without showing the player which buyer that is before the sale.

## Proposed UX

- **Policy chip** in the Market header and the sale dialog: a lock-truck icon with "Delivery required" or "Instant settlement", and a tooltip that names the authority ("Set by this run's market rules"). Text plus icon, never colour alone.
- **Sale dialog, first screen:** a two-column compare ("This run: delivery required - cash at the ticket" versus "Direct spot: instant - cash at the offer") that collapses to two stacked lists at 360 px; below it, the net at the offer and the delivered net estimate for the chosen lot, with the buyer the delivery would use.
- **Delivery checklist** when delivery is required: three rows - Booked, Hauled, Settled - each with a state word, the date/amount, and one labelled button ("Book a window", "Haul now", "Settle the ticket"). Disabled rows say why underneath ("No receiving today - next window day 214").
- **Rejection card** in place of the bare toast: "This sale requires delivery. Book a haul first." with a "Book now" button pre-filled with the lot and opening the booking form, not the haul form.
- **Receipt stage** inside the same dialog: path line ("Delivered: booking #12, ticket #34" or "Instant settlement - no delivery was required"), posted amount, cash or receivable, and "Sell another lot".
- Primary flow: read the policy → choose a lot → see both nets → book → haul → settle → read the path receipt.

## Data and server needs

- The delivery-enforcement flag and its source in the market desk projection (`protocol.ts:1505-1529`), not only in a tool result (`markets-tool-sell-spot.ts:951`).
- Booking id, ticket id and the sale path on the persisted settlement receipt (`protocol.ts:1457-1464`), so the receipt can link them.
- The booking, haul work order and settlement state as one typed checklist row set, replacing status-text matching (`haul-plan.ts:7-25`).
- Expected settlement day and freight for the chosen lot and destination, from the existing queue and freight model (`logistics.ts:1088-1106`).
- Whether a buyer or run requires delivery per buyer, which the prompt itself marks as a run-level engine setting.
- An instant-sale outcome flag so the receipt can state that no delivery was required.

## Accessibility

- The policy chip's accessible name is its full text plus the who-set-it explanation; the compare panel reads as a list as well as columns.
- Checklist rows are focusable in order, each state is a word ("Not booked", "Booked", "Settled"), and each row's action is a real button reachable with Enter.
- Money and quantities keep units and tabular figures; the path line is plain text.
- Reduced motion removes the truck path animation and keeps every state word.
- Escape closes the dialog and returns focus to the lot; a discard guard protects an entered quantity (`action-dialog.tsx:446-462`).
- At 360 px the compare stacks "This run" then "Direct spot", checklist rows wrap to one line per state, and there is no horizontal overflow.
- Axe-clean sale dialog and checklist.

## Player mental model and learnability

- **Prerequisites:** the student has sold once and knows a sale can post cash immediately.
- **Likely misconception:** every sale pays at the offer. Some runs require delivery - book, haul, settle - and cash posts only at the ticket.
- **First success:** read the policy chip, complete one delivery-required sale through the three rows, and collect cash at the ticket.
- **Teaching order:** policy chip, instant-versus-delivery compare, the checklist, the rejection and its "Book now" fix.
- **Safe practice:** the first sale is instant and labelled; the first delivery-required buyer arrives with the guided checklist and no time pressure.

## Usability risks

- **Expecting cash at the offer on a delivery run** - prevention: "This buyer requires delivery - nothing is paid at the offer" in the dialog; recovery: the rejection names the booking and offers it pre-filled.
- **Booking but not hauling** - prevention: the Hauled row stays "Not hauled" with its action; recovery: "Haul now" from the row.
- **Thinking an instant sale was a bug because no truck moved** - prevention: the receipt says "Instant settlement - no delivery was required"; recovery: the compare panel shows both paths.
- **Missing an expired window** - prevention: the window date on the booking row and a closing warning; recovery: "Rebook" with the standing consequence stated.
- **A row disabled with an invisible reason** - prevention: a blocked row says why under its action ("No truck free", "Window full"); recovery: the action links to the truck panel or alternative windows.
- **A pending amount read as settled** - prevention: the amount is labelled "pending at ticket" until Settle posts; recovery: the receipt shows the posted amount and where it landed.
- **A rejection shown as a bare toast** - prevention: an in-dialog card that names the enabling action; recovery: "Book now" is pre-filled with the lot.
- **The next action leading to a second refusal** - prevention: the rejection offers the booking step before the haul (`logistics.ts:954-958`); recovery: the haul form keeps the missing field visible with its reason.

## Emotional experience and pacing

- **Before:** mild uncertainty about the fine print.
- **During:** a clear three-step rhythm with visible progress.
- **After:** trust - the policy was stated and then honoured.
- **Peak and ending:** the Settle row ticking is the peak; the receipt showing the path taken is the ending. Remove surprise: the policy is never discovered after the fact.

## Juice and feedback moments

- **Policy chip** (level 1): the lock-truck chip toggles with its tooltip; reduced motion: same; sound: none.
- **Checklist rows tick** (level 2): Booked, then Hauled, then Settled each enable and tick with a one-line reason; reduced motion: instant ticks; sound: an opt-in soft check.
- **Receipt path line** (level 1): the receipt writes "Delivered: booking #12, ticket #34"; reduced motion: same; sound: none.
- **Rejection** (level 1): the error card appears beside the button that fixes it; reduced motion: same; sound: none.

## Open questions

- Do students understand the instant versus delivered price difference without a worked comparison?
- Should the first delivery-required buyer be optional or mandatory in the tutorial?
- Is a three-row checklist enough, or does the haul step need its own screen with the queue?

## Acceptance criteria

- [ ] The delivery policy is visible before the player starts a sale.
- [ ] A delivery-required sale cannot post cash until booking and haul are complete.
- [ ] The rejection for a missing booking names the enabling action and links to it.
- [ ] An instant-settlement run clearly says no delivery was required.
- [ ] The receipt shows which path was taken and links the booking and ticket.
- [ ] The checklist reflects the real state of the sale.
- [ ] The player can compare instant versus delivered outcomes for the same lot.
- [ ] The result appears in the journal and inbox and can be inspected.
- [ ] No raw booking id, ticket id or tool name appears on the checklist; references appear only in the receipt's path line.
- [ ] Quantities are bounded to the lot and windows are limited to open days; freight and settlement day are stated before commitment.
- [ ] The policy, the freight and the two nets are readable before the player chooses.
- [ ] Settling ends on an in-dialog receipt naming the path taken, and a test names the enforcement: a delivery-required sale posts no cash before booking and haul.
- [ ] The sale dialog is axe-clean, has no horizontal overflow at 360 px, and the checklist states are words, not colours.

## Core dependencies (out of scope)

- Whether a run or buyer requires delivery is a run-level engine setting; the UI can only display it.
- Freight, queue and ticket math belong to the elevator and logistics systems.
- Per-buyer delivery policies and buyer capacity are catalog and marketing-channel truth.
- The standing consequence of an expired window is a reputation-system rule.
