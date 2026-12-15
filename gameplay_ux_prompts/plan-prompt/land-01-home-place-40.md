# Home place 40 - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-01-home-place-40.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

This is where you start: forty rented acres, a yard, a shed and a hopper, and a landlord who expects the rent on time. Every improvement is a bet on ground you do not own yet - unless you can buy it first.

## Goals

- Make the starting parcel feel like a place: acres, soil class, yard, shed, hopper and a lease with real terms.
- Teach tenure: rented vs owned changes what you pay and what counts in your net worth.
- Put the lease calendar in front of the player: notice day, installment days and the renegotiation window.
- Make soil, crop history, zones and drainage visible and improvable.
- Let the player decide to improve, buy, renegotiate or let it go.

## Where it appears

- **Guided Farm:** the home parcel card on the farm map; `Lease` card in the Holdings panel; field drawer tabs for Soil, Water, History and Zones; Inbox lease notices; the auction board; a sale quote panel.
- **Manual:** `More tools` -> `Land` -> `Buy land` / `Sell land` / `Bid on auction` / `Request rent renegotiation`; lease and parcel forms.
- **AI cockpit:** a land agent view with the lease calendar, bids, and the model's decisions with reasons.

## Core loop

1. **Start** - on Day 1 the home parcel card reads `40 ac - B soil - Yard, Shed, Hopper - Leased at $225/ac`, with installments on Day 1 and Day 215.
2. **Work** - plant, improve soil, maybe tile the field, and watch the field drawer change.
3. **Notice Day** - on Day 185 an alert appears: `Lease notice due - renew, renegotiate or roll over`.
4. **Choose** - renew, request a renegotiation (a 14-day window), or let it roll.
5. **Own or move on** - if the parcel is listed, the auction board shows the reserve; the player bids or passes.
6. **Settle** - the journal reconciles rent, cash, mortgage and net worth at renewal or sale.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View parcel | Farm map / Holdings | - | Acres, soil class, features, tenure, rent or value |
| View lease | Holdings -> Lease | - | Terms, installments, notice countdown |
| Request renegotiation | Lease card | Offered rent | Creates a pending request with a 14-day deadline |
| Accept renewal | Lease notice | Confirm | Renews for the next term |
| Bid at auction | Auction board | Bid per acre | Submits a bid against the reserve and neighbours |
| Buy parcel | Parcel card -> Buy | Down payment | Posts closing costs, mortgage and ownership |
| Sell parcel | Parcel card -> Sell | Confirm | Releases the lien and posts the net cash |
| Install tile | Field -> Water | Acres, confirm | Improves drainage on the field |
| Set zones | Field -> Zones | 1-6 zones | Splits the field for per-zone management |

- **Down payment:** a `$` field with cents, bounded between the lender minimum and the player's cash, paired with a stepper; the monthly payment and NAV change update as it changes.
- **Bid per acre:** whole dollars, bounded, with the reserve and the player's cash shown beside it and no default above either; the auction row is opened from the board, never by typing a parcel id.
- **Zone count and acres:** a 1-6 stepper with a live acre counter against the field total; `Save` stays disabled with the gap named until they match.

## Screens and panels

- **Parcel card:** name, acres, soil class chip (`B`), feature chips (`Yard`, `Shed`, `Hopper`), tenure badge, rent or market value, mortgage balance and a soil-quality bar.
- **Lease panel:** landlord, rent per acre, installment days, notice-day countdown, lease type (cash, flex or crop share), and the renegotiation status with its deadline.
- **Field drawer tabs:** Soil (pH, N, P, K, organic matter, compaction, stone), Water (available water, trafficability, tile, outlet), History (last 4 seasons with rotation notes), Zones (map and per-zone yield potential).
- **Auction board row:** parcel, acres, soil class, reserve per acre, current bids, closes on Day N, `Bid`.
- **Purchase quote:** price, closing costs, down payment, mortgage payment, monthly cash effect and net-worth change.
- **Sale quote:** market value, lien payoff, net cash, capital gain and tax line.
- **Holdings table:** all parcels sortable by acres, soil class, rent, value and tenure.
- **Lease calendar:** a year strip with notice day and installment days marked.

## Feedback and consequences

- **Before buying:** down payment, closing costs, mortgage, monthly payment and NAV change.
- **Before renegotiating:** current rent vs the offered rent, the deadline and what happens if it expires.
- **After each action:** one journal line with the cash effect, and the parcel card updates.
- **Warnings:** `Notice day in 5 days`, `Renegotiation expires in 3 days`, `Your bid is below the reserve`, `Lien release required before sale`.
- **Season end:** a parcel summary with rent paid, improvements made, revenue and the change in net worth.

- **In-dialog receipt:** every lease, purchase and sale action ends in a receipt with the cash effect, the new tenure badge and the journal line it posted; `Buy` and `Sell` never close straight to the map.
- **Deal before commitment:** the purchase quote shows price, closing costs, down payment, mortgage payment and NAV change before `Close`; the renegotiation request shows the offered rent against the current rent and its deadline before it is sent.
- **Tenure honesty:** the parcel card always pairs the rent or market value with `Leased` or `Owned` in words, so an improvement on rented ground is never read as equity.

## Progression and unlocks

- The player starts here.
- Tutorial 1: read the lease and the calendar. Tutorial 2: do one field improvement. Tutorial 3: handle the notice day.
- Later layers: zones, tile drainage, buying the parcel, and a neighbouring parcel at auction.

## Failure and recovery

- `You did not give notice by Day 185 - the lease rolls over.` Explains the next chance.
- `Your bid is below the reserve price.` Shows the reserve and the gap.
- `Not enough cash for the down payment.` Shows the gap and the minimum required.
- `Release the lien before selling.` Links to the mortgage panel.
- `No renegotiation request is pending.` Offers to create one.
- A rejected action changes no cash, no lease and no ownership.

## Workers and automation

- Tile and amenity work run as work orders with a crew; the crew panel shows the duty and the machine.
- Automation can remind the player of the notice day and the installments; decisions stay with the player.
- In AI mode the cockpit shows the model's bid, renewal or improvement decision and the numbers behind it.

## Accessibility and comfort

- Soil class is a letter plus a word (`B - good`); tenure is `Leased` / `Owned` in text.
- Money shows as dollars with cents; rent as `$225.00/ac`.
- The lease calendar is keyboard-navigable with each date as a labelled button.
- Tables collapse to cards on narrow screens.
- Reduced motion keeps the map static.

- Keyboard path: parcel card -> field drawer tabs -> lease card -> renegotiation form or auction row -> review -> receipt, with focus returned to the originating card; each drawer tab is reachable with arrow keys.
- At 360 px the parcel card, the lease calendar and the Holdings table collapse to single-column cards with no horizontal overflow, bid and down-payment controls keep 44 px targets, axe is clean for serious/critical, and the tenure badge's accessible name says `Leased` or `Owned` exactly as shown.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be rented or owned and that rent is a cost while owned land is an asset.
- **Likely misconception:** improving rented ground builds the player's net worth. The parcel card must show tenure clearly and the season summary must separate rent paid from improvements made.
- **First success:** read the lease, see the notice-day countdown, and make one field improvement that changes the drawer.
- **Teaching order:** read the parcel and lease, read the calendar, make one improvement, handle notice day, decide renew, renegotiate, buy or roll.
- **Safe practice:** the first year's lease offers a renewal decision before any purchase is required.

## Usability risks

- **Missing the Day 185 notice day** - prevention: the lease calendar marks it and an alert appears in advance; recovery: the rollover message explains the next chance.
- **Requesting renegotiation with no deadline in view** - prevention: the request creates a 14-day deadline shown on the lease card; recovery: the expiry warning allows a new request.
- **Reading the auction as a sure purchase** - prevention: the board shows the reserve and whether the bid is below it; recovery: the gap is shown with a chance to raise the bid or pass.
- **A bid button disabled with no reason** - prevention: when cash or the mortgage limit blocks a bid, the reason is written under the field with the gap in dollars; recovery: the board links to finance options or a lower bid.
- **A purchase quote read as final** - prevention: closing costs and the mortgage payment are itemized and the NAV change is labelled `est.` where the engine only projects it; recovery: the receipt shows the settled cash and NAV after closing.
- **A lease dialog that traps on notice day** - prevention: the renewal dialog has Escape with a discard guard and a `Decide later` path that keeps the countdown visible; recovery: focus returns to the lease card and the notice stays in the Inbox.

## Emotional experience and pacing

- **Before:** arrival - a yard, a shed, a hopper and a landlord.
- **During:** rooted work - planting, improving, watching the field drawer change.
- **After:** the first season summary tells whether the place is paying.
- **Peak and ending:** the notice-day decision is the peak; the renewal or sale settlement in the journal is the ending.

## Juice and feedback moments

- **Field improvement posts** (level 2): the soil tab bar moves after the lag and a journal line appears; reduced motion: instant bar; sound: none.
- **Notice-day alert** (level 1): an Inbox item with the three choices; reduced motion: same; sound: none.
- **Purchase closes** (level 3): the tenure badge flips from `Leased` to `Owned` and NAV updates once; reduced motion: instant badge and values; sound: none.

## Open questions

- Should the first lease be cash rent only, or is crop share worth teaching on day one?
- How much should the player be told about the auction before they can afford it?
- Is buying the starter parcel meant to be reachable in season one or a longer goal?

## Acceptance criteria

- [ ] A student can explain the difference between leased and owned ground and where each appears in net worth.
- [ ] The lease calendar shows notice day and installments before they arrive.
- [ ] Missing the notice day has a visible consequence and a next step.
- [ ] A renegotiation request shows its deadline and outcome.
- [ ] Soil, history, zones and drainage are visible and change after field work.
- [ ] Buy and sell quotes show all costs and post exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] The lease, purchase and sale dialogs share one shell, and no parcel id, tool name or JSON appears where a parcel name works.
- [ ] The down payment is bounded and unit-labelled, the bid field shows the reserve beside it, and `Buy`/`Bid` are disabled only with the reason and gap written out.
- [ ] Every lease, buy and sell action ends in a receipt with the cash effect and the tenure badge, and the quote labels projected NAV as `est.`.
- [ ] The lease calendar is keyboard-navigable, 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "missing notice day rolls the lease over with an explained next step".

## Core dependencies (out of scope)

- Parcel catalog values, lease settlement, auction reserve and neighbour bids, soil simulation, drainage and NAV formulas are engine-owned.
- Whether a parcel can be bought at all is catalog state; the UI must not offer a purchase the catalog does not allow.
- Crop-share and flex lease settlement rules are engine rules.
- The soil-quality NAV adjustment is engine scoring.
