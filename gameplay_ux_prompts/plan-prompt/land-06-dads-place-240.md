# Dad's place 240 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-06-dads-place-240.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The biggest spread on the market is in front of you: 240 acres of B+ ground at $7,900 an acre. It would stretch you - a down payment, a mortgage, a season that has to pay - but it would be yours. This is the moment the farm stops being a side project and becomes a place with your name on it.

## Goals

- Make the largest purchase in the game understandable at a glance: $1,896,000 total, 2% closing costs, down payment, loan and monthly payment.
- Teach own versus lease: owned land adds market value to NAV; leased land books only contracted rent.
- Show why B+ soil earns a premium and which improvements are worth the money.
- Let the player run the deal before committing - and walk away without shame.
- Make the auction a real contest with a reserve, neighbour bidders and a personal maximum.
- Keep failure honest: not enough cash, loan limits, an active lien, a missed payment.

## Where it appears

- **Guided Farm:** a large parcel card on the farm map labelled "Dad's place"; a deal sheet; an auction sheet; a Holdings card; a year-end portfolio review.
- **Manual:** More Tools index > Land (offer, bid, close, mortgage, improve, lease, sell); Records directory > Parcels; entity pickers for parcel and lender.
- **AI cockpit:** the model's bid, financing and improvement decisions with the resulting cash, debt and NAV.

## Core loop

1. **Notice** the listing and its price tag - it dwarfs everything else on the board.
2. **Run** the deal preview and the rent-versus-own comparison.
3. **Arrange** cash or a mortgage and set a maximum bid you can live with.
4. **Bid** or negotiate; confirm the final number.
5. **Close:** cash, mortgage and NAV post once.
6. **Improve and crop** - or lease it out - and review the portfolio at year end.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View listing | Map parcel card | - | Acres, soil class, price, total, financing options |
| Run deal preview | Listing > Deal sheet | Down payment, term | Cash after, monthly payment, NAV after |
| Compare rent vs own | Deal sheet tab | Term | Five-year table of rent, equity and flexibility |
| Apply for mortgage | Deal sheet > Finance | Down payment | Approval with limit and rate |
| Make an offer | Listing > Offer | Price, terms | Seller response |
| Bid at auction | Auction sheet | Max bid | Competing bids against a reserve |
| Set max bid | Auction sheet | Amount | Hard ceiling for auto-bids |
| Close purchase | Offer accepted | Cash or loan | Ownership; ledger and NAV post |
| Install drainage | Parcel detail > Improvements | Acres, quote | Waterlogged days reduced |
| Lime / amend | Parcel detail > Improvements | Rate | Soil quality and yield potential |
| Lease it out | Parcel detail > Tenure | Term, rent | Fixed rent income |
| Sell or refinance | Parcel detail > Tenure | Buyer or lender | Proceeds after lien; NAV changes |

- **Down payment:** a bounded `$` field paired with a slider (the existing slider keeps a numeric twin), min the lender requirement, max the player's cash, and the deal sheet's monthly payment, cash left and NAV after update together.
- **Loan term:** a select of the terms the lender offers, each with its rate, never free text; the rate itself is engine-owned and shown read-only.
- **Max bid:** a bounded `$` field with the reserve and the player's ceiling context beside it; `Bid` is disabled with the reason when the bid is below the reserve or above the max.
- **Pickers over ids:** the parcel, lender, buyer and improvement product are pickers with names and context; the mortgage is opened from the parcel card, never by id.

## Screens and panels

- **Listing card:** "Dad's place - 240 ac - B+ soil - $7,900/ac - $1,896,000" with a "largest parcel on the market" ribbon.
- **Deal sheet:** price, closing costs, a down-payment slider, loan term, rate, monthly payment, cash left, NAV after and break-even crop margin - all updating together.
- **Rent vs own:** a five-year table with rent paid, equity built, land appreciation and flexibility, plus a plain text verdict written from the player's numbers.
- **Auction sheet:** reserve, a polite rival-bid feed, your maximum, "You'd win at $X", and a "Walk away" button as prominent as "Bid".
- **Holdings card:** equity, mortgage balance, soil quality, drainage status, a zones preview and the field history.
- **Confirmation dialog:** the all-in cash figure in large type and the first payment date.

## Feedback and consequences

- **Before commitment:** all-in cash, monthly obligation, NAV delta, break-even yield and a cash-cushion warning if the purchase leaves less than one phase of payroll.
- **After commitment:** ledger lines for down payment and closing costs, a scheduled mortgage, a NAV update and an inbox note: "Dad's place is yours."
- **Warnings:** cash below cushion, bid over your maximum, payment due, lien recorded, insurance or tax due.
- **Year-end:** equity and NAV on one card, with the rent you avoided as a separate, clearly labelled line.

- **In-dialog receipt:** closing ends in a receipt with the all-in cash, the first payment date and the ledger lines (down payment, closing costs), then a NAV update; a bid ends in a receipt with the max and the win price or the reserve gap.
- **Deal before commitment:** the confirmation shows the all-in cash in large type, the monthly obligation, NAV delta and break-even yield, and every projected figure (NAV after, appreciation) is labelled `est.` while the price and closing costs are settled.
- **Auction honesty:** `You'd win at $X` is labelled as the current picture with the rival feed's time, never a promise, and `Walk away` is as prominent as `Bid`.

## Progression and unlocks

- Appears when the player can plausibly reach it - through a first lease, a profitable season or a co-signer - and is framed as the graduate purchase.
- Tutorial chain: run the deal -> talk to the lender -> set a max -> bid -> close.
- Later: refinance, a second parcel, or a conservation stack on part of the acres.

## Failure and recovery

- "You are $120,000 short of the down payment." -> "View loan options" or "Lower your bid".
- "Your bid was below the reserve; the auction closed without a sale." -> the listing returns next season.
- "A lien is recorded on this parcel; it must be released before a sale."
- "You missed a mortgage payment; a late fee posted and the lender sent a notice." -> "Pay now" with the amount.
- A failed closing charges nothing and leaves the listing unchanged.

## Workers and automation

- Closing tasks appear in the plan queue: lender, realtor, inspector, tile crew.
- The foreman can manage improvements once the parcel is owned; the crew panel shows the tile and lime jobs.
- AI mode: the cockpit replays the bid, the financing choice and the improvement plan next to the actual cash and NAV.

## Accessibility and comfort

- The down-payment slider is keyboard-operable and paired with a numeric input.
- Money, acres and rates use tabular figures with units.
- The auction feed announces rival bids politely and never steals focus.
- The rent-vs-own table has a text summary.
- Reduced motion stops the auction ticker animation.
- Focus returns to the listing card after any dialog closes.

- Keyboard path: listing card -> deal sheet -> down-payment slider or its numeric twin -> finance tab -> auction sheet -> confirmation -> receipt, with focus returned to the listing card.
- At 360 px the deal sheet, rent-vs-own table and auction sheet stack without horizontal overflow, sliders and bid buttons keep 44 px targets, axe is clean for serious/critical, and the slider's accessible value reads `$240,000 down payment` to match the visible figure.

## Player mental model and learnability

- **Prerequisites:** the student has seen a lease and a smaller purchase and knows NAV exists.
- **Likely misconception:** the price is the cost. The deal sheet must lead with closing costs, down payment, monthly payment and cash left, not only $7,900/ac.
- **First success:** run the deal preview at a down payment the player can afford and see cash after, monthly payment and NAV after together.
- **Teaching order:** run the deal, compare rent vs own, get a lender limit, set a max bid, bid, close, review at year end.
- **Safe practice:** the deal sheet and rent-vs-own table are free to explore, and `Walk away` is as prominent as `Bid`.

## Usability risks

- **Bidding past a survivable maximum** - prevention: a max bid is set once and the auction warns when a bid exceeds it; recovery: the rival feed and "You'd win at $X" let the player stop or lower.
- **Buying with no cash cushion** - prevention: the confirmation warns when the purchase leaves less than one phase of payroll; recovery: the deal sheet slider can lower the down payment or the player can pass.
- **Believing the rent-vs-own table** - prevention: its verdict is written from the player's own numbers and the assumptions are labelled; recovery: changing the term updates the table before closing.
- **A projected NAV read as settled** - prevention: `NAV after` and appreciation are labelled `est.` while price and closing costs are exact; recovery: the year-end card shows the settled equity and NAV.
- **A bid disabled with an invisible reason** - prevention: below the reserve or above the max, the field says which and by how much; recovery: the auction sheet offers a valid bid or `Walk away`.
- **A mortgage dialog that traps on a missed payment** - prevention: the payment notice dialog has Escape and a `Remind me later` path; recovery: focus returns to the Holdings card and `Pay now` stays in the Inbox.

## Emotional experience and pacing

- **Before:** ambition and fear in equal measure - the biggest purchase in the game.
- **During:** negotiation, mortgage limits and rival bids - a real contest.
- **After:** either ownership with a first payment date, or the disciplined pride of walking away.
- **Peak and ending:** the closing confirmation with the all-in cash figure is the peak; the year-end equity and NAV card is the ending.

## Juice and feedback moments

- **Bid entered** (level 1): the auction sheet updates the maximum and the win price; reduced motion: same; sound: none.
- **Closing completes** (level 3): the ownership badge appears and cash, mortgage and NAV post once; reduced motion: instant values; sound: none.
- **Rival bid arrives** (level 1): the polite feed announces it without stealing focus; reduced motion: same; sound: none.

## Open questions

- Is $1,896,000 motivating or discouraging as a first sight of the listing?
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
- [ ] The down payment and max bid are bounded and unit-labelled, and the slider has a numeric twin.
- [ ] Closing and bidding end in receipts, and `NAV after` is labelled `est.` beside the exact price and closing costs.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a bid above the max is warned before it is submitted".

## Core dependencies (out of scope)

- Mortgage terms, LTV limits, auction competitor bids, commodity cycles and rent multipliers are engine rules.
- Soil-quality NAV adjustment and bounded capital gain are server-side scoring.
- Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them.
