# Dad's place 240 - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/land-06-dads-place-240.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine still owns the whole deal (Dad's place is 240 ac of B+ at $7,900/ac = $1,896,000 in `catalog/data/parcels.json`, the auction carries a $1,896,000 reserve, a $1,895,000 opening bid, a day 120-135 window and a 5% neighbour increment, `buy_land` computes 2% closing costs, an 80% LTV floor and a scheduled mortgage, and `sell_land` nets closing costs and mortgage payoff behind a lien guard), and this run shows two real moves: `get_land_auctions` now publishes reserve per acre, the engine quote, the top neighbour bid, the window code and days-to-close, and `bid_on_land_auction` now declares `auctionId`/`bidCents` aliases the handler reads. None of that reaches a player surface: the curated `Bid on a land auction` dialog still renders zero inputs (a one-click button that will call the tool with no auction id), the `Buy a parcel` dialog still shows only a free-text `parcelId`, there is no deal sheet, no down-payment slider, no rent-versus-own table, no auction sheet with max bid or `Walk away`, and no single parcel/holdings card - the land desk remains parcel, lease, easement and auction tables plus a quick-action strip.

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
| Listing with acres, soil, price, financing options | no | partial | no | The parcel table shows id, acres, tenure, soil, rent/acre, owner and expiry (`land-desk.tsx:368-452`) from `ParcelRow` (`land-plan.ts:10-18, 144-170`); price, name and features are never projected. The auction table shows parcel, status, opening bid and reserve only (`land-desk.tsx:573-634`; `land-plan.ts:41-47, 236-260`) even though `get_land_auctions` publishes reserve/acre, top neighbour bid, window and days-to-close (`land-auctions.ts:229-271`) and the catalog has `name`/`features`/`purchase_price_cents_per_acre` (`parcels.json:62-72`) |
| Deal preview with down payment, monthly, cash after, NAV after | no | no | no | `buy_land`'s schema accepts `financed` and `amountCents` (`registry/leases.ts:776-800`) and the handler computes closing costs, the LTV floor, down payment, mortgage, due date and a full quote payload (`registry/leases.ts:848-880, 1013-1036`), but the curated action lists only `parcelId` (`action-catalog.ts:1246-1253`), so those fields never render |
| Down-payment slider with a numeric twin | no | no | no | The number control renders a range slider only when `max - min <= 1000` (`action-inputs.tsx:785-798`); a six-figure down payment gets a text field, stepper and optional quick values only |
| Rent versus own comparison | no | no | no | No five-year rent/equity/appreciation table exists; the lease files card shows rent, term end and obligations only (`land-desk.tsx:454-498`) |
| Mortgage application and limit | no | partial | no | After purchase the loan appears in the finance desk `Loans` table (`finance-desk.tsx:1791-1871`) built by `loanRows` (`finance-plan.ts:178`); there is no pre-purchase lender limit or monthly payment view |
| Offer, bid, close | no | partial | no | `bid_on_land_auction` now has registered aliases `auctionId` + `bidCents` (`registry.ts:535-538`) and the handler reads them (`land-auctions.ts:386-395`), but the curated action declares no inputs (`action-catalog.ts:1239-1245`) and the dialog falls back to "One click. The farm runs this with its own defaults." (`action-dialog.tsx:799-805`); `buy_land` is reachable by typed parcel id only |
| Auction reserve, rival feed, max bid, walk away | no | no | no | The engine computes the reserve, bids neighbours deterministically and returns win/loss with suggested bids (`land-auctions.ts:359-422, 423-484`), but the desk prints two numbers in a table (`land-desk.tsx:573-634`) and no max bid or walk-away exists |
| Holdings card: equity, mortgage, soil, drainage, zones, history | no | partial | no | Loans and collateral are separate finance panels (`finance-desk.tsx:1791-1871, 1874+`), zones live on the field desk (`field-desk.tsx:726-1032`), and there is no single parcel card |
| Year-end portfolio review | no | partial | no | NAV is one settled season-recap row (`season-recap.ts:210`) and the Land tab lists pasture and land-enterprise lines (`season-recap.ts:1102-1156`); the NAV breakdown panel lists generic buckets (`finance-desk.tsx:1432-1465`) with no parcel or rent-avoided line |
| Failure honesty: cash, lien, missed payment | partial | partial | no | `INSUFFICIENT_FUNDS` returns `enablingTool: borrow_operating_line` (`registry/leases.ts:882-891`), the sale has a lien guard with an enabling tool (`registry/leases.ts:1059-1073`), and `language.ts` has the lien copy (`language.ts:132-136`); the dialog shows the server reason but no `View loan options` / `Lower your bid` path |
| AI trace of bid, financing and improvements | no | no | partial | Round trace groups tool calls by domain with rejected codes explained (`decision-trace-panel.tsx:195-270, 348-400`), but there is no deal-level grouping |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The catalog action is thinner than the tool.** `buy_land` supports `financed`, a down payment and `dry_run` (`registry/leases.ts:776-800`), but `buy-land` exposes only `parcelId` (`action-catalog.ts:1246-1253`), so the largest purchase in the game has no deal sheet, no down-payment field and no lender limit. (still open)
- **The bid action is unusable from the UI.** The handler now reads `auctionId` and `bidCents`/`bidCentsPerAcre` (`land-auctions.ts:386-395`; aliases `registry.ts:535-538`), but the generated schema declares no required keys and the curated action adds no extras, so the form is empty and the button invokes the tool with defaults (`action-catalog.ts:1239-1245, 2657-2665`; `action-dialog.tsx:799-805`). (still open - the schema surface was added, the dialog was not)
- **No parcel identity on the map.** The farm board draws fields, herds and buildings (`farm-board.tsx:481-578`); Dad's place has no card, no ribbon and no "largest parcel" framing.
- **The auction is a table row.** Reserve and opening bid show, but the window (catalog `auctions.json:64-75`, day 120-135), the neighbour increment, the reserve per acre, the top neighbour bid and `You'd win at $X` are not read even though `get_land_auctions` returns them (`land-auctions.ts:229-271`).
- **The sale side is a generic readout.** `assetSales` renders through `EngineSlice` (`market-desk.tsx:1349-1353`; `market-depth.tsx:1398-1414`) with no per-parcel framing, no net proceeds, no lien line and no payoff, although `sell_land` settles all of them (`registry/leases.ts:1154-1220`).
- **The rent-versus-own trade-off is never taught.** Nothing contrasts an owned parcel's NAV with a lease's contracted rent, although `navBreakdown` can separate the buckets (`finance-plan.ts:443`).
- **Failure recovery dead-ends.** The engine names `borrow_operating_line` when cash is short (`registry/leases.ts:882-891`), but the dialog prints a reason string and no `View loan options` or `Lower your bid` path.
- **The confirmation has no deal language.** The irreversible acknowledgement exists (`action-dialog.tsx:787-797`; `buy_land` is in the irreversible set, `action-catalog.ts:2497-2518`), but there is no all-in cash figure in large type or first payment date before confirming.
- **The auction readout is richer than its consumer.** (new) `AuctionRow` keeps only parcel/status/opening/reserve (`land-plan.ts:41-47`), dropping `isOpen`, `windowCode`, `daysUntilClose`, `reserveCentsPerAcre` and `topNeighbourBidCentsPerAcre` (`land-auctions.ts:229-271`), so a closed lot looks the same as an open one.

## Proposed UX

- **Listing card** on the farm board's land layer: `Dad's place · 240 ac · B+ soil · $7,900/ac · $1,896,000` with a `Largest parcel on the market` ribbon, the auction window `day 120-135`, and `Run the deal` / `Bid` buttons. Owned and leased parcels get the same card shape with their tenure chip.
- **Deal sheet** (shared shell): a header with the price and `+2% closing costs`, then a two-column body.
  - Left: `Down payment` as a bounded `$` field with a slider (min = the lender's 20% LTV floor, max = cash), `Loan term` as a select of the terms the lender offers with the rate read-only, and `Monthly payment`, `Cash left`, `NAV after (est.)`, `Break-even crop margin` updating together.
  - Right: a five-year `Rent vs own` table (rent paid, equity built, land appreciation, flexibility) with a plain verdict written from those numbers and the assumptions labelled.
- **Auction sheet:** `Reserve $1,896,000 · opening $1,895,000 · reserve/acre $7,900`, a polite rival-bid feed with timestamps, `Your maximum`, `You'd win at $X (current picture, not a promise)` and a `Walk away` button as prominent as `Bid`.
- **Confirmation:** the all-in cash figure in large type, the first payment date, the NAV delta and the break-even yield; `Buy Dad's place` as the explicit confirm, `Walk away` as the default. Every projected figure is labelled `est.` while price and closing costs are exact.
- **Receipt:** all-in cash, down payment, closing costs and the ledger lines, then a NAV update and the mortgage record with its due day.
- **Holdings card** (from the listing after purchase): equity, mortgage balance, next payment, soil, drainage, a zones preview and the field history, each linking to its desk.
- **Year-end review:** equity and NAV on one card, with the rent avoided as a separate labelled line.
- **Failure paths:** `You are $120,000 short of the down payment` with `View loan options` and `Lower your bid`; `A lien is recorded - it must be released before a sale` with `Release lien`; a missed payment notice with `Pay now` and `Remind me later`.
- **Primary flow:** notice the listing -> run the deal -> compare rent vs own -> get a lender limit -> set a max -> bid -> close -> receipt -> holdings -> year-end review.

## Data and server needs

- Expose `financed`, `amountCents` and `dry_run` on `buy-land` with min/max from the engine (`parcelMinimumDownPaymentCents`, `PARCEL_MAX_LTV_PCT`, `registry/leases.ts:848-880`; `parcel-transfers.ts:15, 61-84`).
- Give the curated bid action `auctionId` and `bidCents` as bounded inputs (or an auction picker) so the existing handler path (`land-auctions.ts:386-422`) is reachable.
- Project the auction window, reserve, opening bid, neighbour increment, top neighbour bid and current top bid into the desk slice so the sheet can show `You'd win at $X` (`land-auctions.ts:229-271`).
- Project parcel `name`, `features`, `purchase_price_cents_per_acre`, `annual_rent_cents_per_acre` and any mortgage balance into `ParcelRow` (`land-plan.ts:10-18`; `parcels.json:62-72`).
- Type the auction and asset-sale readouts so the sale card can show net proceeds, payoff and lien instead of raw fields (`market-depth.tsx:1398-1414`).
- Carry the lender quote (rate, term, max LTV) into the deal sheet before purchase (`registry/leases.ts:89-113`).
- Surface the mortgage as a first-class holding with equity, balance and next payment beside the parcel (`finance-plan.ts:178`; `finance-desk.tsx:1791-1871`).

## Accessibility

- The down payment is a bounded number field with a numeric twin slider, keyboard operable, with `$` and tabular figures; the deal sheet's totals are announced as they change.
- Money, acres and rates use tabular figures with units; `est.` is a word, not a colour.
- The auction feed announces rival bids politely (`aria-live="polite"`) without stealing focus.
- The rent-vs-own table has a text summary, and the deal sheet stacks at 360 px without horizontal overflow.
- Focus returns to the listing card after every dialog closes (`hooks/use-focus-trap.ts:12-14, 56`).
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
- **A payment dialog that traps** - prevention: Escape (`action-dialog.tsx:262-271`), `Remind me later` and focus return to the holdings card (`hooks/use-focus-trap.ts:12-14, 56`).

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
