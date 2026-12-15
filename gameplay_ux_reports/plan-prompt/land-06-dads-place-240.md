# Dad's place 240 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-06-dads-place-240.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has the whole deal (catalog price, 2% closing costs, an 80% LTV mortgage with a due date, an auction with a reserve and deterministic neighbour bids, a sale quote net of costs and payoff), but the UI exposes only a parcel-id text field for buying and an auction action with no inputs at all, so the biggest purchase in the game cannot be previewed, financed or bid on from the dashboard.

## What the prompt asks for

- Make the largest purchase understandable at a glance: $1,896,000 price, 2% closing costs, down payment, loan and monthly payment.
- Teach own versus lease: owned land adds market value to NAV; leased land books contracted rent.
- Show why B+ soil earns a premium and which improvements pay.
- Let the player run the deal before committing - and walk away without shame.
- Make the auction a real contest with a reserve, neighbour bidders and a personal maximum.
- Keep failure honest: not enough cash, loan limits, an active lien, a missed payment.
- Guided Farm: a `Dad's place` parcel card, a deal sheet, an auction sheet, a Holdings card and a year-end portfolio review.
- Manual: More Tools > Land (offer, bid, close, mortgage, improve, lease, sell), Records > Parcels, parcel and lender pickers.
- AI cockpit: the model's bid, financing and improvement decisions with the resulting cash, debt and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Listing with acres, soil, price, financing options | no | partial | no | The parcel table shows acres, tenure, soil, rent and owner (`land-desk.tsx:366-450`) from `ParcelRow` (`land-plan.ts:142-168`), but price and features are never read; the auction table shows opening bid and reserve (`land-desk.tsx:571-632`) |
| Deal preview with down payment, monthly, cash after, NAV after | no | no | no | `buy_land` accepts `financed` and `amountCents` and computes LTV, down payment, mortgage and due date (`leases.ts:776-1040`), but the catalog action exposes only `parcelId` (`action-catalog.ts:1243-1248`), so the fields never render |
| Down-payment slider with a numeric twin | no | no | no | The action number input renders a range slider only when `max - min <= 1000` (`action-inputs.tsx:599-615`); a six-figure down payment gets a stepper and text field only |
| Rent versus own comparison | no | no | no | No five-year rent/equity/flexibility table exists; the lease desk shows rent facts only (`land-desk.tsx:452-496`) |
| Mortgage application and limit | no | partial | no | After purchase, the mortgage appears in the finance desk loans table (`finance-desk.tsx:1795-1875`) from `loanRows` (`finance-plan.ts:175-226`); there is no pre-purchase lender limit view |
| Offer, bid, close | no | partial | no | `bid_on_land_auction` declares no input schema (`land-auctions.ts:295-310`), so the `Bid on a land auction` form has no auction id or bid field (`action-catalog.ts:1236-1241`; `registry.ts:1077-1082`); `buy_land` is reachable by parcel id only |
| Auction reserve, rival feed, max bid, walk away | no | no | no | The engine quotes the reserve and settles deterministic neighbour bids (`land-auctions.ts:365-480`), but the desk prints only opening bid and reserve (`land-desk.tsx:571-632`) |
| Holdings card: equity, mortgage, soil, drainage, zones, history | no | partial | no | Loan and collateral rows live in the finance desk (`finance-desk.tsx:1795-1930`); field zones are on the field desk (`field-desk.tsx:725-1031`); there is no single parcel card |
| Year-end portfolio review | no | partial | no | NAV is one settled row in the season recap (`season-recap.ts:171`) and the NAV breakdown panel lists generic buckets (`finance-desk.tsx:1436-1468`) |
| Failure honesty: cash, lien, missed payment | partial | partial | no | `INSUFFICIENT_FUNDS` returns `enablingTool: borrow_operating_line` (`leases.ts:895-905`), and `language.ts` has the lien copy (`language.ts:127-130`); the dialog shows the server reason but no next step |
| AI trace of bid, financing and improvements | no | no | partial | Round trace groups tool calls with rejected codes explained (`decision-trace-panel.tsx:107-160, 240-366`) but has no deal-level grouping |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The catalog action is thinner than the tool.** `buy_land` supports financing and a down payment (`leases.ts:776-790`), but `buy-land` exposes only `parcelId` (`action-catalog.ts:1243-1248`), so the largest purchase in the game has no deal sheet.
- **The bid action is unusable from the UI.** `bid_on_land_auction` has no declared schema (`land-auctions.ts:295-310`), and the dialog derives inputs only from schema properties (`action-catalog.ts:2606-2705`), so `Bid` opens an empty form.
- **No parcel identity on the map.** The farm board draws fields, herds and buildings (`farm-board.tsx:481-578`); a 240-acre listing has no card, no ribbon and no "largest parcel" framing.
- **The auction is a table row.** Reserve and opening bid show, but the window (days 120-135 in `catalog/data/land-auctions/auctions.json`), the neighbour increment, the max bid and `You'd win at $X` are not read even though the engine returns them (`land-auctions.ts:440-480`).
- **The sale side is a generic readout.** `assetSales` renders through `EngineSlice` (`market-desk.tsx:1145-1149`; `market-depth.tsx:1090-1106`) with no per-parcel framing, no net proceeds, no lien line and no payoff.
- **The rent-versus-own trade-off is never taught.** Nothing on screen contrasts an owned parcel's NAV with a lease's contracted rent, although `navBreakdown` can separate the buckets (`finance-plan.ts:441-490`).
- **Failure recovery dead-ends.** The engine names `borrow_operating_line` when cash is short (`leases.ts:895-905`), but the dialog prints a reason string and no `View loan options` or `Lower your bid` path.
- **The confirmation has no deal language.** The irreversible acknowledgement exists (`action-catalog.ts:2492-2511`; `action-dialog.tsx:732-790`), but there is no all-in cash figure in large type or first payment date before confirming.

## Proposed UX

- **Listing card** on the farm board's land layer: `Dad's place · 240 ac · B+ soil · $7,900/ac · $1,896,000` with a `Largest parcel on the market` ribbon, auction window `day 120-135`, and `Run the deal` / `Bid` buttons. Owned and leased parcels get the same card shape with their tenure chip.
- **Deal sheet** (shared shell): a header with the price and `+2% closing costs`, then a two-column body.
  - Left: `Down payment` as a bounded `$` field with a slider (min = the lender's 20% LTV floor, max = cash), `Loan term` as a select of the terms the lender offers with the rate read-only, and `Monthly payment`, `Cash left`, `NAV after (est.)`, `Break-even crop margin` updating together.
  - Right: a five-year `Rent vs own` table (rent paid, equity built, land appreciation, flexibility) with a plain verdict written from those numbers and the assumptions labelled.
- **Auction sheet:** `Reserve $1,896,000 · opening $1,895,000`, a polite rival-bid feed with timestamps, `Your maximum`, `You'd win at $X (current picture, not a promise)` and a `Walk away` button as prominent as `Bid`.
- **Confirmation:** the all-in cash figure in large type, the first payment date, the NAV delta and the break-even yield; `Buy Dad's place` as the explicit confirm, `Walk away` as the default. Every projected figure is labelled `est.` while price and closing costs are exact.
- **Receipt:** all-in cash, down payment, closing costs and the ledger lines, then a NAV update and the mortgage record with its due day.
- **Holdings card** (from the listing after purchase): equity, mortgage balance, next payment, soil, drainage, a zones preview and the field history, each linking to its desk.
- **Year-end review:** equity and NAV on one card, with the rent avoided as a separate labelled line.
- **Failure paths:** `You are $120,000 short of the down payment` with `View loan options` and `Lower your bid`; `A lien is recorded - it must be released before a sale` with `Release lien`; a missed payment notice with `Pay now` and `Remind me later`.
- **Primary flow:** notice the listing -> run the deal -> compare rent vs own -> get a lender limit -> set a max -> bid -> close -> receipt -> holdings -> year-end review.

## Data and server needs

- Expose `financed` and `amountCents` on `buy-land` with min/max from the engine (`parcelMinimumDownPaymentCents`, `PARCEL_MAX_LTV_PCT`, `leases.ts:854-890`; `parcel-transfers.ts:17, 63-84`).
- Declare an input schema for `bid_on_land_auction` (`auctionId`, `bidCents`/`bidCentsPerAcre`) or add curated extra inputs (`land-auctions.ts:295-310`).
- Project the auction window, reserve, opening bid, neighbour increment and current top bid into the desk slice so the sheet can show `You'd win at $X` (`land-auctions.ts:440-480`).
- Project parcel `name`, `features`, `purchase_price_cents_per_acre`, `annual_rent_cents_per_acre` and any mortgage balance into `ParcelRow` (`land-plan.ts:8-16`; `catalog/data/parcels.json`).
- Type the auction and asset-sale readouts (`protocol.ts:1444-1449`) so the sale card can show net proceeds, payoff and lien instead of raw fields.
- Carry the lender quote (rate, term, max LTV) into the deal sheet before purchase (`CALIBRATED_LENDERS.fsaDirectOwnership`, `leases.ts:93-113`).
- Surface the mortgage as a first-class holding with equity, balance and next payment beside the parcel (`finance-plan.ts:175-226`).

## Accessibility

- The down payment is a bounded number field with a numeric twin slider, keyboard operable, with `$` and tabular figures; the deal sheet's totals are announced as they change.
- Money, acres and rates use tabular figures with units; `est.` is a word, not a colour.
- The auction feed announces rival bids politely (`aria-live="polite"`) without stealing focus.
- The rent-vs-own table has a text summary, and the deal sheet stacks at 360 px without horizontal overflow.
- Focus returns to the listing card after every dialog closes (`action-dialog.tsx:217-230`).
- Reduced motion stops the auction ticker; the values remain.

## Player mental model and learnability

- **Prerequisites:** the student has seen a lease and a smaller purchase and knows NAV exists.
- **Likely misconception:** the price is the cost. The deal sheet must lead with closing costs, down payment, monthly payment and cash left, not only the per-acre price.
- **First success:** run the deal at an affordable down payment and see cash after, monthly payment and NAV after together.
- **Teaching order:** run the deal, compare rent vs own, get a lender limit, set a max, bid, close, review at year end.
- **Safe practice:** the deal sheet and comparison are free to explore, and `Walk away` is as prominent as `Bid`.

## Usability risks

- **Bidding past a survivable maximum** - prevention: the max is set once and the sheet warns when a bid exceeds it; recovery: the rival feed and `You'd win at $X` let the player stop or lower.
- **Buying with no cash cushion** - prevention: the confirmation warns when the purchase leaves less than one phase of payroll; recovery: lower the down payment or walk away.
- **Trusting the rent-vs-own table** - prevention: its verdict is written from the player's own numbers and its assumptions are labelled; recovery: changing the term updates the table before closing.
- **A projected NAV read as settled** - prevention: `NAV after` and appreciation are labelled `est.` beside exact price and closing costs; recovery: the year-end card shows settled equity and NAV.
- **A bid disabled with an invisible reason** - prevention: below the reserve or above the max, the field says which and by how much; recovery: the sheet offers a valid bid or `Walk away`.
- **A payment dialog that traps** - prevention: Escape, `Remind me later` and focus return to the holdings card (`action-dialog.tsx:217-230`).

## Emotional experience and pacing

- **Before:** ambition and fear in equal measure - the biggest purchase in the game.
- **During:** negotiation, mortgage limits and rival bids - a real contest.
- **After:** either ownership with a first payment date, or the disciplined pride of walking away.
- **Peak and ending:** the close with the all-in cash figure is the peak; the year-end equity and NAV card is the ending.

## Juice and feedback moments

- **Bid entered** (level 1): the sheet updates the maximum and the win price; reduced motion: same; sound: none.
- **Closing completes** (level 3): the ownership badge appears and cash, mortgage and NAV post once; reduced motion: instant values; sound: none.
- **Rival bid arrives** (level 1): the polite feed announces it without stealing focus; reduced motion: same; sound: none.

## Open questions

- Is $1,896,000 motivating or discouraging as the first sight of the listing?
- Should the max-bid tool auto-bid, or only warn?
- Which rent-vs-own assumptions deserve to be player-editable?

## Acceptance criteria

- [ ] A student can compare, finance and buy Dad's place without reading JSON or a tool name.
- [ ] Total price, closing costs, down payment and monthly payment are visible before any commitment.
- [ ] The rent-versus-own comparison is understandable without doing math.
- [ ] The auction shows the reserve and rival bids, and walking away is a first-class choice.
- [ ] A purchase posts cash, mortgage and NAV once and appears in the journal.
- [ ] A lien-blocked sale and an under-reserve bid each have a clear next step.
- [ ] The parcel's soil, drainage, zones and history are inspectable from the same card.
- [ ] The deal sheet, auction sheet and confirmation share one shell, and no lender id, commodity code or tool name appears on a player surface.
- [ ] The down payment and max bid are bounded and unit-labelled, and the down-payment slider has a numeric twin.
- [ ] Closing and bidding end in receipts, and `NAV after` is labelled `est.` beside the exact price and closing costs.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a bid above the max is warned before it is submitted".

## Core dependencies (out of scope)

- Mortgage terms, LTV limits, neighbour auction bids, commodity cycles and rent multipliers are engine rules (`parcel-transfers.ts`, `land-auctions.ts`).
- Soil-quality NAV adjustment and bounded capital gain are server-side scoring.
- Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them.
