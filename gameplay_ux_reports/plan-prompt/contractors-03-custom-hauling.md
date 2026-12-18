# Custom grain hauling - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/contractors-03-custom-hauling.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported, with no material movement since the previous audit: the Haul & settle wizard is still a real delivery flow with a lot picker, a bounded unit label, a settlement estimate, a destination board with elevator fill and queue, and the booking chain in `haul-plan.ts`; the contractor desk still warns "Records the hire - move the grain yourself after booking" only when a sniffed regex matches the action description. The warning remains a sentence rather than a durable recorded-only banner, the hauling service blurb still says grain is moved to storage, the My Bookings list still has no "Recorded only" chip, the projected `recordedOnly` field is still never rendered, and there is still no reconciliation of crew cost against delivery revenue. New this run: the bookings list is fed from generic entity records rather than the rich `ContractorBookingView` the server already projects, so crew-days, locked cost, penalty and recorded-only can never appear there even as data.

## What the prompt asks for

- Be radically honest: the hauling hire records crew-days and posts an expense; it does not move grain, change bin stock or create a receivable. Actual delivery happens through the elevator delivery path.
- Let the player discover the service, read the quote (700¢/acre base, peak week 31, capped at 1,750¢/acre), scan nine weeks and book a field in phase M/A/E.
- Prevent the most damaging misunderstanding in the contractor set: paying for a haul crew and believing the grain was delivered.
- Show capacity, reputation, locked cost and the 25% cancellation penalty without pretending the hire is a delivery.
- Guide the player from "I need grain moved" to the real delivery flow first, and present the crew hire as an optional capacity decision.
- Guided Farm: a "Grain to move" card that leads with Elevator Delivery, a secondary "Hire a haul crew" explainer with the recorded-only badge, and a post-booking note pointing to delivery.
- Manual: Market -> Contractors -> Custom haul, Elevator -> Deliver grain, My Bookings with a "Recorded only" chip, and More Tools entries.
- Screens: a persistent recorded-only banner on the haul service card and every booking screen, the grain delivery form, the haul market card with the badge, quote chart and capacity calendar with week 31 marked, the booking dialog with the recorded-only reminder next to confirm, My Bookings with the chip and no delivery status, and a settlement/reconciliation card with crew cost, actual grain delivered, freight and net.
- Forms are visibly different: delivery takes elevator, commodity, quantity bounded by bin stock with the grain's unit, truck and receiving window; the hire takes field, acres, week and an offer at or above the quote in ¢/acre; the hire confirm reads "Book crew (records cost only)".
- Feedback: before booking, total, penalty, capacity and the recorded-only sentence in the confirm area; after booking, a journal line "Hired haul crew: cost. No grain moved." and a chip, with bin stock explicitly unchanged; after delivery, bin stock falls, freight/receivable posts and the delivery receipt names tonnes and buyer, never crediting the haul booking.
- In-dialog receipts: the hire receipt's first line reads "Cost posted, no grain moved" with week, crew-days, locked cost and penalty; the delivery receipt is separate and names tonnes, elevator, freight and receivable - the two never share a title or status.
- Failure and recovery: no grain (delivery disabled with "Nothing to deliver", hire still possible with a warning), peak exhaustion, below quote, wrong phase, external labour disallowed, cancellation previewed and confirmed, and a cancelled recorded-only hire that never creates a receivable or inventory change ("no delivery was created").
- Accessibility: the badge is text plus icon and repeats at confirm, delivery and hire screens have distinct headings and task names, charts have data tables, prices have units and tabular figures, dialogs manage focus and inline errors, reduced motion, a 360 px stack with distinct 44 px accessible names ("Book haul crew - records cost only" versus "Deliver grain to elevator"), axe-clean with each dialog open, and the chip announced as "Records a cost; does not move grain".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Delivery flow that actually moves grain | yes | yes | no | Haul & settle wizard `haul-settle-wizard.tsx:97-267`; lot step `:150-194`; delivery step `:195-266`; chain `haul-plan.ts:7-25` |
| Delivery quantity bounded by bin stock | partial | partial | no | quantity input `min={0}` and lot unit but no max or clamp to `lot.quantity` (`haul-settle-wizard.tsx:41-44`, `:201-214`) |
| Elevator capacity and queue visible | yes | yes | no | destination board `destination-board.tsx:89-196`; fill rows `:38-51`; queue badge `:124-126`; used in the wizard `haul-settle-wizard.tsx:188-193` |
| Recorded-only warning on the service card | partial | partial | no | sniffed from the action description `contractor-desk.tsx:419-423`; service blurb still says "Field grain moved to storage." `:48` |
| Recorded-only warning at the confirm button | no | no | no | the wizard confirm is the generic action label (`contractor-booking-wizard.tsx:96-147`) |
| `recordedOnly` flag rendered | no | no | no | projected `protocol.ts:1713`, `observation.ts:1500`; never read in `_astro` |
| My Bookings "Recorded only" chip | no | no | no | bookings list is built from `context.records` `contractor-desk.tsx:331`, rows `:461-503`, `metaFor :119-127` |
| Journal line "No grain moved" | no | no | no | generic journal/receipt text; no recorded-only copy in `_astro` |
| Bin stock unchanged stated after booking | no | no | no | no bin comparison in the contractor receipt |
| Reconciliation card (crew cost vs delivery revenue) | no | no | no | no component joins a haul booking to a delivery |
| Guided "Grain to move" card leading with delivery | no | no | no | the only grain suggestion is the bin-heating storage action `suggestions.ts:203-228` |
| Cancelled hire leaves no phantom delivery | partial | partial | no | no explicit check or message; the generic receipt reports the tool result |
| Quote, total and penalty previewed | yes | yes | no | quote table `contractor-desk.tsx:505-620`; ticket and 25% note `contractor-booking-wizard.tsx:114-146` |
| Two forms visibly distinct | partial | partial | no | the hire wizard is shared across all nine services, keyed only by the selected service (`contractor-booking-wizard.tsx:18-28`, `:44-55`); delivery has its own wizard |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- None of the previous report's eight gaps is fixed; each is re-verified below with current evidence.
- The recorded-only nature is not a durable UI fact: it is inferred from `/recorded[- ]only/i` on the action description (`contractor-desk.tsx:419-423`), while the projected `recordedOnly` boolean (`protocol.ts:1713`) is never read; for the catalog's generic "Reserve custom crew capacity" description the warning never renders at all (`action-catalog.ts:757-758`).
- The Hauling service blurb says "Field grain moved to storage." (`contractor-desk.tsx:48`), directly contradicting the recorded-only hire - the exact misunderstanding the prompt calls the most damaging.
- No recorded-only reminder in the booking dialog or at the confirm button; the wizard's preview never mentions that grain stays in the bin (`contractor-booking-wizard.tsx:114-146`).
- The bookings list cannot distinguish a recorded-only hire from any other booking: no chip, no "no delivery status" column, no link to the delivery flow (`contractor-desk.tsx:461-503`).
- There is no reconciliation between the hire cost and the actual delivery (freight, receivable, tonnes).
- The delivery quantity input is not clamped to the lot quantity, so a student can request more bushels than the bin holds (`haul-settle-wizard.tsx:41-44`, `:201-214`).
- No Guided card separates the two paths; a student with grain to move is only nudged to store it when a bin is heating (`suggestions.ts:203-228`).
- No explicit phantom-delivery check after cancelling a hire.
- (new) The bookings panel reads generic `context.records` (`contractor-desk.tsx:331`) instead of the contractor desk's own `bookings` (`desk-views.ts:105-109`), so `crewDays`, `lockedCostCents`, `cancellationPenaltyCents`, `recordedOnly` and `nextEnablingTool` - all projected (`protocol.ts:1689-1714`) - never reach the row even as data.
- (new) The hauling service row's Book button opens the shared hire form without prefilling the service: `prefillFor` only carries a record id (`contractor-desk.tsx:86-93`, `:425-434`), so the player re-picks Hauling by hand.
- (new) The delivery step's `canNext` only checks that the next action exists; a zero or over-stock quantity still advances (`haul-settle-wizard.tsx:41-44`, `:64`).

## Proposed UX

- **Recorded-only badge** as a shared component: text plus icon (`Records cost, no grain moved`), on the Hauling service row, in the booking dialog beside the confirm, in the receipt title, and in the My Bookings chip - one string from one constant.
- **Fix the service blurb** to `Books crew capacity. Moves no grain - use Deliver grain.` and let the badge carry the rest.
- **Grain task card** leading with the real path: `Grain to move` -> primary `Deliver grain` (elevator, quantity, truck, window), secondary `Hire a haul crew` with the badge and an explainer `This books capacity and records a cost. The grain stays in the bin.`
- **My Bookings row**: the chip plus `next: Deliver grain` for a recorded-only booking, and no delivery status column.
- **Reconciliation card** after a delivery: crew cost booked, tonnes delivered, freight, receivable and net, with the line `The crew cost did not deliver this grain; the delivery did.`
- **Hire receipt**: first line `Cost posted, no grain moved`, then week, crew-days, locked cost, penalty; the delivery receipt is a separate component with its own title and names tonnes, elevator, freight and receivable.
- **Cancel receipt**: `No delivery was created` plus `Bin stock unchanged: 4,200 bu`.
- **Primary flow:** harvest -> `Grain to move` -> deliver -> (optional) hire a crew for capacity -> reconcile the two costs in the season freight table.

## Data and server needs

- The recorded-only flag already exists (`recordedOnly`, `protocol.ts:1713`); the UI needs it on the booking row and the service row, not only on an action description.
- A bin-stock before/after snapshot in the booking result so the receipt can state the unchanged quantity.
- A delivery-to-booking reconciliation projection: crew cost, freight, receivable and net per delivered load.
- A cancellation result field saying whether a delivery exists.

## Accessibility

- The recorded-only badge is text plus icon, never colour alone, and repeats at the confirm button.
- Delivery and hire screens have distinct headings and task names so screen-reader navigation cannot confuse them.
- Charts have data tables; prices carry units and tabular figures; dialogs trap focus and return it.
- At 360 px the banner, hire form and delivery form stack without horizontal overflow; the two confirms keep 44 px targets and distinct accessible names.
- Reduced motion removes transitions; axe must be clean with each dialog open.
- The chip is announced as `Records a cost; does not move grain`, matching the banner.

## Player mental model and learnability

- **Prerequisites:** the student has harvested grain into a bin and knows an elevator can take a delivery.
- **Likely misconception:** "hiring a haul crew moves my grain." The recorded-only banner must say the opposite in plain words on the same screen as the hire.
- **First success:** run a delivery first - choose elevator, quantity and truck - and watch bin stock fall while the receivable posts.
- **Teaching order:** the delivery path -> the crew hire as an optional capacity tool -> reconciliation of the two costs.
- **Safe practice:** the hire dialog is clearly optional and the delivery form is non-destructive until confirmed, so the student can compare both paths before spending.

## Usability risks

- **Paying a haul crew and assuming the grain left the bin** - prevention: the recorded-only sentence sits at the confirm button, not in a help link; recovery: the journal line reads `Hired haul crew: cost. No grain moved.` and the delivery task stays open.
- **Trying to sell grain through the crew booking** - prevention: the sale flow always routes through delivery; recovery: the UI explains the crew cannot carry grain and links to delivery.
- **Reading the chip as a delivery status** - prevention: My Bookings shows the chip and no delivery column; recovery: the reconciliation card matches crew cost to real freight.
- **Cancelling a crew and expecting a phantom delivery** - prevention: the cancel receipt states that no delivery exists; recovery: the UI reports `no delivery was created`.
- **The hire cost reads as freight already paid** - prevention: the receipt says `No grain moved` and the delivery preview shows freight separately; recovery: reconciliation matches crew cost against actual freight and revenue.
- **A missing bin quantity reads as zero and delivery disables silently** - prevention: `Nothing to deliver` with the bin's actual stock, and the hire form warns it creates no grain; recovery: links to bin inventory or the crew market.

## Emotional experience and pacing

- **Before:** pressure - the bin is filling and trucking is missing.
- **During:** clarity while the split between capacity and delivery stays visible at every step.
- **After:** understanding when the freight reconciliation shows crew cost beside actual freight and revenue.
- **Peak and ending:** the truck leaving the bin with the log line is the peak; the season freight table is the ending. Remove the false comfort of "I paid, so it moved."

## Juice and feedback moments

- **Recorded-only badge** (level 1): the badge repeats at the confirm button and the chip appears in My Bookings; reduced motion: same; sound: none.
- **Delivery** (level 2, Guided Farm; level 1 Manual): the bin level drops and the load log lines appear with freight and receivable posted; reduced motion: text log only; sound: tailgate clunk, opt-in.
- **Crew booking confirmed** (level 1): the contract card shows week, crew-days and `Grain not moved yet`; reduced motion: static card; sound: none.
- **Freight reconciliation** (level 1): the net line settles beside hire cost and revenue; reduced motion: same; sound: none.

## Open questions

- Do students need the recorded-only banner on every screen, or does the confirm-button copy carry it?
- Is the hauling crew worth hiring at all if it only costs money and standing, and should the card say what capacity it actually adds?
- Should the delivery form pre-fill from the most recent crew booking to reduce double entry?

## Acceptance criteria

- [ ] A student can explain the difference between hiring a haul crew and delivering grain.
- [ ] The recorded-only warning appears on the service card and at confirmation, from the same source string.
- [ ] A haul booking posts cost and crew-days but changes no bin stock, inventory or receivable, and the receipt says so.
- [ ] Delivery is a separate, complete flow that moves grain and posts freight.
- [ ] The reconciliation shows crew cost beside real delivery revenue.
- [ ] Quote, total and cancellation penalty are previewed.
- [ ] No UI copy or badge implies a haul booking delivered grain - including the service blurb.
- [ ] A cancelled booking leaves no phantom delivery, and the receipt says no delivery exists.
- [ ] Delivery and hire are separate forms with distinct pickers; hire acres and offer are bounded, and delivery quantity is bounded by bin stock with units.
- [ ] Each ends in its own receipt, with distinct titles: the hire says "no grain moved", the delivery itemises tonnes, freight and receivable.
- [ ] The recorded-only warning repeats at the hire confirm and in the chip's accessible name.
- [ ] At 360 px both dialogs do not overflow, and axe is clean with each open.

## Core dependencies (out of scope)

- Whether a haul crew hire has any gameplay effect beyond cost and standing is a core design question; the UI must not invent an effect.
- The real elevator delivery, freight and receivable settlement are core-owned; the UI presents them as the separate path they are.
- A reconciliation projection needs the core to join a crew booking to a delivered load.
