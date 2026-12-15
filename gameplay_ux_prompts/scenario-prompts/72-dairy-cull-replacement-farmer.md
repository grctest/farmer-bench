# Dairy-cull and replacement farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md`. Focus: the Guided Farm experience of herd turnover - culling on value, sourcing replacements, and keeping every stall full.

## Player fantasy

You run a dairy like a manager of a roster. Every cow is a slot with a value and a trajectory, every empty stall is lost milk, and every replacement is a bet on the next lactation. You want to feel the herd turn over cleanly: the right cow leaves, the right heifer arrives, and the barn stays full and productive.

## Goals

- **See the roster**: age, production, condition, SCC, cull class and value, empty stalls, replacement due, and processing-slot capacity.
- **Read cull signals honestly**: state-derived class and value from weight and condition, dry-off timing, SCC and lateness - where a player label can only worsen the quote, never improve it.
- **Source replacements well**: buy or rear heifers with honest age, weight and performance baselines, within housing caps and cash.
- **Respect arrival discipline**: purchase movements, the six-day arrival standstill, quarantine, withdrawal and movement-certificate prerequisites before resale or processing.
- **Choose the best outlet**: live sale, auction or processor delivery, with the commission, bid spread, slot capacity and receivable visible.
- **Balance turnover against production**: replacement rate and target as real decisions, weighing turnover cost against lost milk and empty-stall days.
- **Compare**: disciplined, overholding, overpaying and gate-blocked turnover by milk, cull receipts, replacement cost, receivables, cash and NAV.

## Where it appears

- **Guided Farm:** the Dairy desk with a roster table; the Cull card; the Replacement market sheet; the Arrival checklist; the Outlets comparison; the season summary.
- **Manual:** livestock, animal-care, markets and livestock-depth tool groups - brief here: `buy_livestock`, `cull_livestock`, `manage_livestock action=sell|auction|processor_delivery`, `send_to_processing`, `process_livestock`, `sell_product`.
- **AI cockpit:** the buy-cull-replace calls, settlement deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the roster: a cow flagged for cull, an empty stall, a heifer due to arrive.
2. **Choose**: cull one cow, buy a replacement, send to processing, or wait a day.
3. **Confirm** after a preview of the quote, the replacement price, the stall change and the milk impact.
4. **See** the receipt or the purchase, the stall fill, and the journal line.
5. **Plan** the next replacement so the roster never drops a milker without a reason.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the roster | Dairy desk | - | Cow rows with value, class, production, stalls |
| Get a cull quote | Cull card | Herd or head | Quote from state, with line items |
| Cull or sell | Cull card | Herd, head, outlet | Removes head, posts cash or receivable |
| Buy a replacement | Market sheet | Species, head, housing | Debits cash, assigns housing |
| Send to processing | Outlets | Herd, slots | Books processor capacity and a pickup receivable |
| Read arrival status | Arrival checklist | Herd | Standstill, quarantine, certificate state |
| Compare outlets | Outlets | Herd | Net per outlet side by side |
| Set the cull head | Cull card | Herd, head | A bounded whole-number stepper (1 to the herd head, default the flagged head) with the per-head quote and the total updating beside it |
| Pick the outlet | Cull card > Outlet | Head, outlet | Auction, processor and live sale rows, each with commission, spread, slots and net; a blocked outlet is disabled with its gate named |

## Screens and panels

- **Roster table:** one row per herd or group with a cull-score chip, empty stalls, days-to-dry-off and a primary action; sortable by value or by lateness.
- **Cull card:** the quote with class, weight, price per head, base and deductions, plus a plain note that the caller cannot raise it.
- **Replacement sheet:** available heifers with age, weight, price, housing requirement, and a "what you get" line; a warning when a stall is empty and cash is short.
- **Arrival checklist:** standstill days left, quarantine, withdrawal, certificate - each with a status and the release day.
- **Outlets comparison:** auction, processor and live sale columns with commission, spread, slots left and expected net.
- **Empty state:** "The roster is full. When a cow is culled, replace her here to keep the barn milking."

## Feedback and consequences

- **Before commitment:** cull quote and its basis, replacement price, stall change, expected milk change, arrival standstill, outlet net.
- **After commitment:** a receipt or purchase line, the stall count, the head and value change, and a journal entry.
- **Warnings:** empty stall for many days, replacement at a fixed catalog price that undercharges a lactating animal (DC-01), arrival standstill active, processor slots nearly full, withdrawal.
- **Never hide:** the commission or bid spread, the standstill, or the fact that a purchased milker was priced as a heifer. The UI must display the catalog price as charged and flag the mismatch plainly.
- **In-dialog receipt:** a cull, sale or purchase keeps its receipt in the dialog - seal, head, outlet, gross, each deduction, net or price, and the stall count after - until the player dismisses it.
- **Deal before commitment:** the review repeats the quote, the chosen outlet's net, the replacement price and the stall change together with the standstill and certificate gates, and Back keeps the herd and outlet.

## Progression and unlocks

- **New player:** one herd, the roster, and a first cull-and-replace.
- **Mid game:** processor and auction outlets, arrival discipline, and replacement-rate advice.
- **Later:** multi-herd turnover planning and a full-year replacement budget.

## Failure and recovery

- "Housing is full. Assign a stall or cull before buying." -> the roster shows empty stalls across barns.
- "This animal cannot be resold during the six-day arrival standstill (4 days left)." -> the checklist links to the release.
- "Processor slots are full today." -> the outlets tab shows the next day and the auction alternative.
- "The replacement you bought is lactating but was charged the heifer price." -> the purchase line flags the price basis and the journal records it.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Trucking and processing are work orders with drivers and slots; the outlets tab shows who is booked.
- Automatic replacement recommendations are advisory only and are labelled as advice, not decisions.
- The roster never hides an animal because a crew moved it - movement rows link to the herd.

## Accessibility and comfort

- Keyboard: roster table cells focusable, sort and filter by keyboard, dialogs trap focus.
- No colour-only status: cull class, standstill and withdrawal each carry an icon and a word.
- Money in tabular figures with cents; head counts as integers.
- The quote and the outlet comparison have a text summary.
- Reduced motion removes row transitions; sound is opt-in.
- 8th-grade copy; standstill, receivable, commission and bid spread explained on first use.
- At 360 px the roster becomes one card per cow with no horizontal overflow, and sort controls, outlet rows and steppers keep 44 px targets.
- Axe reports no serious or critical violations with the cull card and replacement sheet open; each column header and row's accessible name agrees with the visible value.

## Player mental model and learnability

- **Prerequisites:** a cow has a productive life and a cull value; a stall can stand empty; a replacement costs money and needs housing.
- **Likely misconception:** "A cull is just selling a cow." It is a value decision with an outlet choice, a gate, and a stalemate with the replacement. The card must show quote, outlet net and stall impact together.
- **First success:** culling one low-value cow and filling her stall with a healthy replacement.
- **Teaching order:** the roster and the quote, then the outlets, then the purchase, then the standstill, then the rate decision.
- **Safe practice:** practice herd; a cull quote is free to read; the purchase is confirmed after a preview; nothing is irreversible without a confirm.

## Usability risks

- **The cull is made on a stale quote** - prevention: the quote shows its day and refreshes before confirm; recovery: the confirm re-reads the price.
- **The outlet net is read as the quote** - prevention: quote and net per outlet are separate columns; recovery: the comparison explains commissions.
- **A lactating purchase is priced as a heifer** - prevention: the sheet shows age and lactation and the price basis; recovery: the purchase line flags it and the journal records it.
- **Trust risk: a gate blocks one outlet but not another** - prevention: the comparison shows the same standstill, quarantine, withdrawal and certificate flags on every outlet; recovery: the blocked column links to the release day.
- **A missing cull quote reads as $0** - prevention: an unavailable quote shows "quote not published", never $0.00; recovery: the roster marks the cow as not currently quotable and the cull card says why.
- **Buy is disabled with no visible reason** - prevention: the replacement row names the failing limit (housing full, cash short) on its face; recovery: the empty-stall count and the cash line link to the fix.

## Emotional experience and pacing

- **Before:** managerial calm, a roster to optimize.
- **During:** a small pang at the cull, a purposeful choice at the market, a check at the gate.
- **After:** satisfaction when the barn is full again; frustration when a gate blocks the sale.
- **Peak and ending:** the first clean cull-and-replace with no empty-stall days is the peak; the year-end roster value is the ending. Remove the feeling that a cull is a pure loss: show the stall refilled and the milk restored.

## Juice and feedback moments

- **Cull receipt posts** (level 2): the roster row retires and the stall counter drops once; reduced motion: static change; sound: a soft truck door, opt-in.
- **Replacement arrives** (level 2): the new row slides in and the stall counter rises; reduced motion: static row; sound: none.
- **Processor pickup receivable** (level 1): the receivable line appears on the finance strip; reduced motion: static; sound: none.
- **Standstill release** (level 3): the checklist item clears and the sale action re-enables; reduced motion: static clear; sound: one warm tone, opt-in.

## Open questions

- Should the roster be per-cow or per-group at standard detail?
- Is the replacement market better as a shop list or as an advisor's recommendation?
- How visible should the heifer-versus-milker pricing mismatch be before it is fixed in the engine?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The cull quote is state-derived and the player cannot raise it with a label.
- [ ] Every outlet shows the same standstill, quarantine, withdrawal and certificate flags.
- [ ] Empty stalls and days empty are visible before a purchase decision.
- [ ] A replacement's age, weight, lactation and price basis are shown before purchase.
- [ ] Auction commission and bid spread are itemized on the net.
- [ ] Processor slots and pickup receivables are visible and finite.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or animal id appears on the roster, cull card or market sheet; herds and outlets are labelled choices.
- [ ] Cull head is a bounded whole number with its unit and default, and the quote total updates from it.
- [ ] A blocked outlet is disabled with its gate named, and a missing quote reads "not published", never $0.
- [ ] The review shows the quote, outlet net, replacement price and stall change before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the roster has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the roster row.

## Core dependencies (out of scope)

- Cull value curves, default cull weight and price, auction fees and bid spread, processor capacity, housing caps, arrival standstill rules and sale-gate authority are engine-owned; the UI displays their results.
- The `buyLivestock` path accepting caller `lactating:true`/`lactationDay` at the fixed heifer price (DC-01) is an engine issue; the UI shows the price actually charged and flags the basis instead of hiding it.
