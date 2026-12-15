# Maintenance shop and fleet care - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/45-maintenance-shop-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk already carries a deep machine dossier (condition, fuel, service marker, calibration board, repair quote, resume plan, parts and attachments, booking calendar, shop quote comparison and an auction dependency check), a Workshop action group and a two-step Machine care wizard; but there is no parts shelf with stock and ETA, no evening service planner, no bay-based shop bench, no breakdown banner, no fleet value panel with resale and NAV, no preventive-versus-reactive season summary, and no repair receipt that reconciles the quote to the posting.

## What the prompt asks for

- Know every machine on one card: condition, engine hours, service countdown, open jobs, grounded state and the next due item.
- Buy parts ahead with on-hand stock, lead days and cost visible before a breakdown forces the decision.
- Service on time by scheduling maintenance for the evening so it completes without stealing a work window.
- Repair deliberately by comparing a shop job with a dealer or yard repair on quote, parts, bay hours, downtime and skill.
- Avoid breakdowns by understanding the wear inputs (fuel, terrain, cold starts) and which orders pause when a machine is grounded.
- Value the fleet honestly: repair versus replace versus sell, with resale and NAV shown from engine values.
- Learn the budget from a season summary separating preventive, reactive and no-maintenance outcomes.
- Screens: Equipment desk, machine card, shop bench with bays, parts shelf with ETAs, service planner, repair job card with paused orders, breakdown banner, fleet value panel, season summary and an empty state.
- Feedback: pre-commit previews naming parts cost, labour, downtime, paused orders and resale effect; after-commit condition, cash, resumed orders and a ticket; warnings for service due, backorder, full bay, grounding, cold start and a repair worth more than resale.
- Never hide the quote versus the posting, the orders a repair will pause, or that a resale figure is a quote rather than a settled sale.
- Accessibility: full keyboard path, icon-plus-word states, tabular units, a text summary for the fleet table, reduced motion, 8th-grade copy, 360 px stacking and axe-clean job dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Machine card: condition, hours, service, grounded, next due | partial | partial | no | Fleet rows with condition gauge and Down/Laid up/Repair badges (`equipment-desk.tsx:239-282`); dossier with fuel, repair days, service life estimate (`equipment-desk.tsx:1242-1466`) |
| Buy parts ahead: on hand, incoming, ETA, cost | no | partial | no | "Parts & attachments" lists linked assets with condition and value (`equipment-desk.tsx:1600-1667`, `partsTable` at `machine-dossier.ts:311`); ordering is a generic Workshop button |
| Service on time in an evening slot | partial | partial | no | Service marker with hours and life gauge (`equipment-desk.tsx:1423-1466`); no slot picker, due list or bay-conflict warning |
| Repair with quote, parts, labour, downtime, skill | partial | partial | no | Repair field list and resume rows (`equipment-desk.tsx:1565-1598`); `repairQuote` sums quote records (`machine-dossier.ts:277`) |
| Compare shop / dealer / yard | partial | partial | no | Shop compare table (vendor, total, days) (`equipment-desk.tsx:1717-1785`; `quoteComparison` at `machine-dossier.ts:376`) |
| Avoid breakdowns: wear inputs, paused orders | partial | partial | no | Fuel and field-condition warnings (`equipment-desk.tsx:1249-1277`, `:1356-1389`); paused orders live in the Work Orders desk rail (`work-orders-desk.tsx:268-270`; `pausedOrderRows` at `:26`) |
| Fleet value: resale, NAV, repair vs replace | no | no | no | Auction check lists dependent orders, fields and other capable machines (`equipment-desk.tsx:1805-1846`); no resale or NAV line |
| Season summary: preventive / reactive / none | no | no | no | No maintenance aggregation in `season-recap.ts` |
| Breakdown banner with recovery | no | partial | no | Down badge plus repair-days chip (`equipment-desk.tsx:265-269`); no component name, blocking order or recovery card |
| Guided machine-care flow | partial | partial | no | Two-step wizard, machine then operation (`machine-care-wizard.tsx:55-164`), confirm opens the generic form (`:44-53`) |
| In-dialog receipt reconciling quote to posting | no | no | no | Workshop opens generic actions (`equipment-desk.tsx:1792-1804`); no quote-versus-posted ticket |
| Empty state | no | no | no | Fleet shows "No fleet or equipment records match" (`equipment-desk.tsx:1126-1130`), a filter result rather than a teaching state |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No parts shelf. The "Parts & attachments" table is a list of linked assets (`equipment-desk.tsx:1600-1667`), not consumable stock with on-hand, incoming, ETA and the machines that need each part; no order preview exists.
- No service planner. The Service section shows engine hours and an estimated life gauge (`equipment-desk.tsx:1423-1466`), but there is no evening-slot picker, no list of machines due, no cost preview and no "two machines want this bay" warning.
- No shop bench. Bookings are work orders on the selected machine (`equipment-desk.tsx:1669-1715`), not bay rows showing the occupying job, its stage, downtime remaining and the paused work orders behind it.
- No breakdown banner. A grounded machine is a badge and a repair-days chip (`equipment-desk.tsx:265-269`); the failed component, the blocking order and the one-action recovery path are absent, and the paused rail is on another desk (`work-orders-desk.tsx:268-270`).
- No fleet value panel. `auctionImpact` (`machine-dossier.ts:691`) warns about dependent orders and fields, but full-condition value, resale, the last repair quote and the NAV contribution are never shown with their basis.
- No season maintenance summary: nothing separates preventive, reactive and no-maintenance spend, downtime or resale.
- No repair receipt: the Workshop's buttons (`equipment-desk.tsx:1792-1804`) open forms; no ticket keeps quote lines, posted cash, condition delta and resumed orders together.
- The Machine care wizard stops at "Open machine form" (`machine-care-wizard.tsx:70`); its preview shows plan lines but not downtime, parts ETA, paused orders or cash after.
- No machine-care suggestion: the suggestion engine has herd, market, crew and storage cards but nothing for a machine with an overdue service or a parts shortfall.

## Proposed UX

- **Fleet strip (top of the Equipment desk):** one tile per machine - name, condition bar with settled percentage, engine hours, service due ("in 3 d" or "overdue"), parts readiness dot, grounded badge and one enabling verb. Tiles stay compact; selecting one opens the machine page below, never a stack of open cards.
- **Machine page with three tabs - Care, Shop, Value:** the tabs keep the dossier from becoming a wall. Care is the daily loop, Shop is deliberate repair, Value is the long view.
- **Care tab:** service countdown and next due item; parts readiness (on hand / incoming / ETA); "Schedule service" with an evening-slot picker, the machines due and a bay compatibility list. The preview names cost, downtime days, the orders that will pause and cash after.
- **Shop tab:** bay rows (bay, job, stage, downtime left, paused orders behind it); the parts shelf as a table (part, on hand, incoming, ETA estimate with its order date, unit cost); a Repair builder that compares shop, dealer and yard with quote lines, bay hours, downtime, skill, paused orders and cash after in one block.
- **Breakdown banner:** the machine, the failed component in plain words, the blocking order, and recovery buttons - Repair, Use dealer, Sell, Reassign. The paused orders are listed on the banner, and a resume preview shows them returning in order.
- **Value tab:** per machine, full-condition value, current resale, last repair quote and the NAV line with its basis; below it, the season summary with preventive, reactive and no-maintenance columns for parts, service, repair, fuel, downtime and resale.
- **Receipt:** each parts order, service and repair ends on a ticket that keeps the quote lines, the posted cash, the condition delta and the orders resumed, with "Do another" and a link back to the machine.
- **Primary flow:** inspect -> order a part -> schedule an evening service -> repair a breakdown -> compare dealer -> read fleet value.
- **Empty state:** "No machines yet. Buy one in the Shop, then the Equipment desk tracks its condition, parts and service."

## Data and server needs

- Project a fleet-level view (machineId, condition, engine hours, service interval and due day, parts on hand/incoming/ETA, bay state, grounded flag, paused order ids) instead of letting the client reconstruct it from records (`machineDossier` at `machine-dossier.ts:221`).
- Expose parts inventory and a bounded order preview (partId, onHand, incoming, etaDays, unitCostCents, total, cashAfter); `partsTable` currently returns only linked asset rows (`machine-dossier.ts:311`).
- Publish one repair quote structure with explicit parts, labour and dealer-premium lines, bay hours, downtime days and paused orders; `repairQuote` can only sum what records already carry (`machine-dossier.ts:277`).
- Add resale, NAV contribution and its basis per machine to the equipment projection; when absent, the UI must show "not published" rather than estimate.
- Add a season aggregation of preventive, reactive and no-maintenance cost, downtime and resale to the recap.
- Emit a breakdown event carrying the failed component and blocking order so the banner and the Work Orders rail share one source.
- Booking capacity already derives from work orders and days (`capacityDays` at `machine-dossier.ts:956`); expose bay-level capacity rather than only machine-day occupancy.

## Accessibility

- Keyboard path: map -> Equipment desk -> machine tile -> tab -> dialog -> confirm; the fleet list already uses buttons with `aria-pressed` (`equipment-desk.tsx:256-261`) - extend the same roving pattern to tiles and tabs.
- Condition, urgency and grounded state carry an icon and a word ("Down", "Laid up", "due in 8 d" at `equipment-desk.tsx:265-269`, `:1517`), never colour alone.
- Units with tabular figures everywhere: engine hours, %, days, $ and $/hour; the service gauge already says "Service life (est.)" (`equipment-desk.tsx:1454`).
- The fleet, parts and shop tables get a text summary and sortable columns; every gauge has a table view.
- Reduced motion removes the condition-bar fill animation; the settled number is unchanged. Sound is opt-in.
- 8th-grade copy; "bay hours", "downtime" and "resale" are explained on first use (service hours exists at `glossary.ts:552`).
- Each machine row's accessible name carries its state as words ("Planter 4, grounded, service due in 3 days"), not only a badge.
- At 360 px the bench, shelf and preview stack with no horizontal overflow, rows keep 44 px targets, and axe reports no serious/critical violations with the job dialog open.

## Player mental model and learnability

- **Prerequisites:** machines have capacity, need fuel and maintenance, and can break down.
- **Likely misconception:** that a machine works until it breaks, and that the repair quote is the final bill. Wear, fuel, calibration and service are a slow budget, and the job ticket reconciles quote to posting.
- **First success:** ordering a part that arrives before the breakdown, then completing an evening service without losing a work window.
- **Teaching order:** inspect -> parts -> schedule service -> repair a breakdown -> compare dealer and shop -> read fleet value.
- **Safe practice:** practice mode with one machine; repairs are previewed with quotes; nothing is irreversible except an auction sale, which names its dependent orders first.

## Usability risks

- **A repair quote is trusted but the posting differs** - prevention: the quote is shown before and reconciled line by line after; recovery: open the receipt from the journal.
- **A machine is sold while it is needed** - prevention: the sale preview lists every order and field that depends on it (`equipment-desk.tsx:1805-1846`); recovery: cancel before confirm.
- **A capacity is believed that the machine cannot do** - prevention: the machine card names the governing limit; recovery: the refusal names it (power check at `equipment-desk.tsx:1299-1338`).
- **A part ETA is read as a promise** - prevention: label the ETA an estimate with its order date; recovery: the shelf shows the actual arrival when it posts.
- **A bay is offered that the job cannot use** - prevention: incompatible bays stay listed with the reason written out; recovery: the job card suggests a compatible bay or the dealer.
- **A grounded machine's blocked orders vanish from the queue** - prevention: paused orders on the banner and job card; recovery: the resume preview shows them returning in order.
- **The service-life estimate is read as a due date** - prevention: the "est." label plus engine hours beside it; recovery: the catalog interval appears when published.

## Emotional experience and pacing

- **Before:** ownership and a touch of worry about the fleet.
- **During:** satisfaction in matching the right machine, part and bay to the job.
- **After:** relief when a repair posts and the paused order moves again.
- **Peak and ending:** the peak is a machine resuming the work order it was blocking; the ending is the fleet value panel at season close. Remove the feeling of spreadsheet drudgery - the bench should read like a shop, not a ledger.

## Juice and feedback moments

- **Repair completes** (level 2): the condition bar fills to the settled value and the paused order chip flips to queued; reduced motion: final values only; sound: one warm mechanical click, opt-in.
- **Machine breaks down** (level 2): the machine tile shows a down badge and the blocking order; reduced motion: static badge; sound: one low note, opt-in.
- **Service runs overnight** (level 1): the planner row ticks to done in the morning journal; reduced motion: static row; sound: none.
- **Auction settlement** (level 3): the sale ticket counts to the net and the depreciation line dims; reduced motion: final ticket; sound: a quiet gavel, opt-in.

## Open questions

- How much fleet detail is fun before it becomes spreadsheet management?
- Should the player be able to lease instead of buy at the start?
- Is a dealer repair a real choice, or always a trap for the impatient?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every machine card shows condition, engine hours, service countdown and grounded state.
- [ ] Parts show on-hand stock, incoming quantity and an ETA labelled estimate before an order is placed.
- [ ] A repair preview lists the work orders that will pause and the downtime in days.
- [ ] The job ticket reconciles the quote against the posted cash line by line.
- [ ] The fleet value panel shows resale and NAV from engine values with their basis.
- [ ] A sale preview names every order that depends on the machine.
- [ ] Any value the engine does not publish - a future quote, a post-repair resale - shows an honest unavailable state.
- [ ] Every machine and part is a picker with a human label and its context (condition, hours, on hand, ETA); no raw id or tool name appears in the order, service or repair dialog.
- [ ] Parts quantity is a bounded whole number defaulted to the shortfall, with unit cost, total and cash after shown before confirm.
- [ ] A grounded machine says why in words, and the resume path is one action from the banner.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names the quote-versus-posting reconciliation.

## Core dependencies (out of scope)

- Wear rates, breakdown rolls, cold-start risk, repair downtime and quote arithmetic are engine models; the UI displays their results.
- Parts catalog, lead times, bay capacity and dealer economics are engine and catalog truth.
- Service completion in the Night pass, cash settlement, resale and NAV are engine authority.
- If the engine cannot publish a post-repair resale or a future quote, the UI says so plainly instead of estimating one.
