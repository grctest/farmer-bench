# Dairy cull and replacement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/72-dairy-cull-replacement-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page shows an ordered sale gate and a cull-quote record block, the Animals and Market desks expose buy, sell, auction and cull verbs plus a raw Culls slice, and housing occupancy is a gauge; but there is no roster with cull score and empty stalls, no outlet comparison, arrival checklist or replacement market, and the cull verb has no head stepper or outlet picker.

## What the prompt asks for

- **See the roster:** age, production, condition, SCC, cull class and value, empty stalls, replacement due and processing-slot capacity.
- **Read cull signals honestly:** a state-derived class and value where a player label can only worsen the quote.
- **Source replacements well:** buy or rear heifers with honest age, weight and performance baselines, within housing caps and cash.
- **Respect arrival discipline:** purchase movements, the six-day standstill, quarantine, withdrawal and certificate prerequisites before resale or processing.
- **Choose the best outlet:** live sale, auction or processor delivery with commission, bid spread, slot capacity and receivable visible.
- **Balance turnover against production:** replacement rate and target as real decisions.
- **Compare:** disciplined, overholding, overpaying and gate-blocked turnover by milk, cull receipts, replacement cost, receivables, cash and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roster table with cull score, value, production and stalls | partial | partial | no | Herd board cards (`animals-desk.tsx:2941-3068`) and Dairy milk room (`dairy-desk.tsx:371-380`); the raw Culls slice is on the Market desk (`market-desk.tsx:1129-1133`); no cull score per row |
| Cull quote with class, weight, $/head and deductions | partial | partial | no | Culls slice (`observe-views.ts:1546-1574`); Sell tab `Cull quote` block (`animals-desk.tsx:2008-2021`, `herd-plan.ts:693-698`); `get_cull_quote` exists (`registry/quotes.ts:430-480`) but is not in the catalog |
| Cull or sell with head and outlet | partial | partial | no | Cull verb with no inputs (`action-catalog.ts:1213-1220`); poultry retire has head (`:980-989`); auction head (`:1195-1204`); sell head (`:509-518`) |
| Buy a replacement with age, weight, lactation and price basis | partial | partial | no | Buy animals (`action-catalog.ts:381-386`) with species/head/housing (`action-fields.ts:586-601`); the dairy facade prices a replacement from persisted state (`registry-livestock.ts:3422-3483`) but the form shows none of it |
| Arrival checklist: standstill, quarantine, withdrawal, certificate | partial | partial | no | Sale gate rows (`herd-plan.ts:853-914`) and sale block (`:784-803`); dairy standstill (`dairy-plan.ts:398-419`); six-day standstill is engine-side (`livestock-husbandry.ts:1377`, `:1427-1440`); certificate and traceability are "not published" (`herd-plan.ts:890-903`) |
| Outlets comparison: auction, processor, live sale | no | no | no | No livestock outlet comparison anywhere; the Auctions slice covers machines and land only (`observe-views.ts:1489-1540`) |
| Processor slots and receivables visible and finite | no | partial | no | Receivables in the contract book (`contract-book.tsx:254-278`); `processor_queue` is not a curated verb; capacity is engine-side (`livestock-processing.ts:143-165`) |
| Empty stalls and days empty | partial | partial | no | Housing capacity gauges (`animals-desk.tsx:3070-3105`); no days-empty history |
| Replacement rate and turnover budget | no | no | no | No UI or projection |
| Season summary of turnover | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The cull quote is a raw Market slice with engine keys (`readQuoteCentsPerHead`, `cullClass`, `monthsLate`) rendered by the generic `EngineSlice` (`observe-views.ts:1546-1574`, `market-desk.tsx:1129-1133`), while the herd Sell tab only reads sale records and often shows "No sale quote references this herd" (`animals-desk.tsx:2016-2020`, `herd-plan.ts:693-698`).
- No bounded cull head stepper: the cull verb carries no inputs (`action-catalog.ts:1213-1220`), unlike poultry retire (`:980-989`).
- No outlet picker: auction, processing and live sale are separate verbs with no side-by-side net, commission, spread or slots.
- No replacement sheet: Buy animals is a species/head/housing form (`action-fields.ts:586-601`); it does not list heifers with age, weight, price or a "what you get" line, and it cannot show the lactation premium the dairy facade books after purchase (`registry-livestock.ts:3463-3499`).
- Arrival discipline is scattered: standstill and quarantine are sale-gate rows (`herd-plan.ts:853-914`), the certificate is "not published" (`:890-896`), and there is no checklist with release days for quarantine, withdrawal and certificate.
- Processor slots and pickups are invisible: the queue exists in the engine (`livestock-processing.ts:143-165`) but has no card.
- Housing shows assigned/capacity but not empty stalls over time, so the cost of an empty stall is invisible (`animals-desk.tsx:3070-3105`).
- No replacement-rate advice, no turnover budget and no season comparison of culls, replacements and receivables.

## Proposed UX

- **Roster table (Dairy desk and Animals):** one row per herd with head, milk, condition, SCC, cull-class chip, $/head, empty stalls and days empty, days to dry-off, and a primary action; sortable by value or lateness.
- **Cull card:** the quote with class, weight, $/head, base and deductions, the quote day, and a plain note that the caller cannot raise it; a head stepper (1 to herd head, default the flagged head) with the total updating.
- **Outlet comparison:** auction, processor and live sale as columns with commission, bid spread, yardage, slots left and net; a blocked outlet is disabled with its gate named.
- **Replacement sheet:** available heifers and cows with age, weight, lactation day, price, housing requirement and a "what you get" line; a warning when a stall is empty and cash is short.
- **Arrival checklist:** standstill days left, quarantine, withdrawal and certificate, each with a status, a release day and a link to the herd.
- **Roster summary:** empty stalls, days empty this season, replacement rate against a target, and the milk value of a filled stall.
- **In-dialog receipt:** seal, head, outlet, gross, each deduction, net or price, and the stall count after.
- **Empty state:** "The roster is full. When a cow is culled, replace her here to keep the barn milking."
- **Primary flow:** roster -> cull -> outlet -> review -> receipt -> replacement -> arrival checklist.

## Data and server needs

- Type and project the Culls slice into a cull card (`protocol.ts:1441-1452`, `observe-views.ts:1546-1574`): herd, species, head, class, months late, reason and $/head.
- Curate `get_cull_quote` and `get_auction_quote` (`registry/quotes.ts:430-610`) so the quote can refresh on the card.
- Add `head` and `outlet` inputs to the cull verb and a processor queue readout (`livestock-processing.ts:143-165`).
- Return the replacement price basis (base, lactation premium, total) in the buy preview (`registry-livestock.ts:3422-3500`).
- Project a movement certificate and quarantine release day per herd instead of "not published" (`herd-plan.ts:890-903`).
- Project empty stalls and days empty from housing occupancy, and processor slots and receivables from the processing ledger.
- Keep cull curves, auction fees, bid spread, processor capacity, housing caps, standstill rules and sale gates engine-owned; the UI displays their results.

## Accessibility

- Keyboard: roster cells focusable, sort and filter by keyboard, dialogs trap focus and restore it (`action-dialog.tsx:137`, `:225-228`).
- No colour-only status: cull class, standstill and withdrawal each carry an icon and a word.
- Money in tabular figures with cents; head as integers; units on every price ($/head, $/cwt).
- The quote and outlet comparison have a text summary and a table view.
- Reduced motion removes row transitions; sound is opt-in.
- 8th-grade copy: standstill, receivable, commission and bid spread explained on first use.
- At 360 px the roster becomes one card per cow with 44 px sort controls, outlet rows and steppers, and no horizontal overflow.
- Axe serious/critical clean; each column header and row's accessible name agrees with the visible value.

## Player mental model and learnability

- **Prerequisites:** a cow has a productive life and a cull value; a stall can stand empty; a replacement costs money and needs housing.
- **Likely misconception:** "A cull is just selling a cow." It is a value decision with an outlet choice, a gate and a pairing with the replacement; the card shows quote, outlet net and stall impact together.
- **First success:** culling one low-value cow and filling her stall with a healthy replacement.
- **Teaching order:** the roster and the quote, then the outlets, then the purchase, then the standstill, then the rate decision.
- **Safe practice:** practice herd; a cull quote is free to read; the purchase is confirmed after a preview; nothing irreversible happens without a confirm.

## Usability risks

- **The cull is made on a stale quote** - prevention: the quote shows its day and refreshes before confirm; recovery: the confirm re-reads the price.
- **The outlet net is read as the quote** - prevention: quote and net per outlet are separate columns; recovery: the comparison explains commissions.
- **A lactating purchase is priced invisibly** - prevention: the sheet shows age, lactation and the price basis; recovery: the purchase line flags it and the journal records it.
- **Trust risk: a gate blocks one outlet but not another** - prevention: the comparison shows standstill, quarantine, withdrawal and certificate flags on every outlet; recovery: the blocked column links to the release day.
- **A missing cull quote reads as $0** - prevention: "quote not published", never $0.00; recovery: the roster marks the cow as not currently quotable and the card says why.
- **Buy is disabled with no visible reason** - prevention: the row names the failing limit (housing full, cash short); recovery: the empty-stall count and cash line link to the fix.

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
- How visible should the heifer-versus-milker pricing basis be before the engine settles it?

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
- [ ] At 360 px the roster has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape returns focus to the roster row.

## Core dependencies (out of scope)

- Cull value curves, default cull weight and price, auction fees and bid spread, processor capacity, housing caps, arrival standstill rules and sale-gate authority are engine-owned (`livestock-processing.ts:44-165`, `livestock-husbandry.ts:1377-1440`); the UI displays their results.
- The `buyLivestock` path's lactation pricing is engine settlement (`registry-livestock.ts:3422-3500`); the UI must show the basis it actually charged, not a guess.
- Movement certificate and quarantine authority are engine rules; the UI shows a release day only when one is published.
