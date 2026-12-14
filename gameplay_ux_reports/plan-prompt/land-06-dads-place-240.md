# Dad's place 240 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-06-dads-place-240.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the parcel is in the catalog at 240 acres, B+ soil and $7,900/ac, and `buy_land`, `bid_on_land_auction`, `sell_land` and lease tools are reachable with real previews, but there is no listing card, deal sheet, rent-vs-own comparison, auction sheet, max bid or year-end portfolio review.

## What the prompt asks for

- Make the largest purchase in the game legible at a glance: $1,896,000 total, 2% closing costs, down payment, loan and monthly payment.
- Teach own versus lease: owned land adds market value to NAV; leased land books contracted rent.
- Show why B+ soil earns a premium and which improvements pay.
- Let the player run the deal before committing and walk away without shame.
- Make the auction a real contest with a reserve, neighbour bidders and a personal maximum.
- Keep failure honest: not enough cash, loan limits, an active lien, a missed payment.
- Guided surfaces: a large parcel card, a deal sheet, an auction sheet, a Holdings card and a year-end portfolio review.
- Manual surfaces: Land tools (offer, bid, close, mortgage, improve, lease, sell) with parcel and lender pickers.
- An AI trace of the bid, financing and improvement decisions with the resulting cash, debt and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice the listing | no | partial | no | No parcel tile on the map (`farm-board.tsx:153-313`); parcels appear only when held, in the Land desk table (`land-desk.tsx:366-442`) |
| See total price, closing and financing | no | partial | no | `buy_land` computes price, closing costs, down payment, LTV floor and mortgage (`leases.ts:829-940`); the Review ticket can show those dry-run details (`action-dialog.tsx:249-330`) but there is no deal sheet or slider |
| Compare rent vs own | no | no | no | No comparison surface; the lease renewal wizard only renews an existing lease (`lease-renewal-wizard.tsx:29-209`) |
| Choose a parcel to buy | no | partial | no | `buy_land` is a specialist action with no catalog chore (`action-catalog.ts:1250-1264`); no parcel options exist for unheld catalog parcels in `entity-options.ts:46-140` |
| Bid at auction with reserve and rivals | no | partial | no | Land desk auction table shows lot/parcel/status/opening bid/reserve (`land-desk.tsx:563-624`); `bid_on_land_auction` settles neighbour bids (`land-auctions.ts:306-470`) but no max bid or win-at price |
| Set and honour a max bid | no | no | no | No max-bid field or warning; the bid is a single call argument (`land-auctions.ts:400-430`) |
| Close and post cash, mortgage, NAV once | no | partial | no | `buy_land` posts the ledger and mortgage (`leases.ts:940-1035`); NAV is one HUD figure (`view-model.ts:248-291`) |
| Sell or refinance with lien awareness | no | partial | no | `sell_land` blocks on lien (`leases.ts:1199-1215`); no refinance surface |
| Inspect soil, drainage, zones, history on one card | no | partial | no | Field desk hints cover soil/moisture (`field-desk.tsx:80-229`); zones and history live in separate desks (`crop-desk.tsx:975-1065`) |
| Year-end portfolio review | no | partial | no | Finance desk shows NAV buckets from records (`finance-desk.tsx:240-320`); no land portfolio card |
| AI trace of bid, finance, improvements | no | no | partial | Trace groups tool names and error codes per round only (`decision-trace-panel.tsx:60-120`) |

Legend: yes = supported end to end; partial = reachable but unshaped; no = not represented.

## Gaps

- Dad's place is invisible until bought: no listing card, no "largest parcel on the market" ribbon, no price tag on the map. The catalog entry (240 ac, B+, $7,900/ac) never reaches a Guided surface.
- There is no deal sheet. The down-payment math lives inside `buy_land` (`leases.ts:860-940`) and only leaks out as unlabeled detail rows after the player has already filled a raw form.
- No rent-vs-own table, no five-year cash/equity comparison, no break-even crop margin, no verdict sentence.
- The auction is a table, not a contest: no auction sheet, no rival feed, no "You'd win at $X", no walk-away button, and no max bid. Reserve is displayed (`land-desk.tsx:588-616`) but a below-reserve refusal returns a code and suggested bid (`land-auctions.ts:430-455`).
- No cash-cushion warning before the purchase; the confirm dialog does not show the all-in cash in large type or the first payment date.
- No Land section in Holdings and no portfolio review; a mortgage appears only as a generic finance record.
- Parcel and lender pickers are missing for unheld parcels: `entity-options.ts:73-90` only seeds kinds that already exist in `context.records`.
- The four improvement actions (drainage, lime, lease out, refinance) are scattered across Field, Crop and Land desks with no parcel-scoped home.

## Proposed UX

- **Listing card** on the map edge and in a Land section of Holdings: "Dad's place · 240 ac · B+ soil · $7,900/ac · $1,896,000" with a warm "largest parcel on the market" ribbon and a "Run the deal" primary.
- **Deal sheet** as a two-column dialog: left the numbers (price, closing costs, down-payment slider paired with a numeric input, term, rate, monthly payment, cash left, NAV after, break-even crop margin), right the story (soil premium explanation, improvement chips), all updating together.
- **Rent vs own tab**: a five-year table (rent paid, equity built, appreciation, flexibility) plus a one-sentence verdict written from the player's own numbers and the assumptions labelled.
- **Auction sheet**: reserve line, a polite rival-bid feed, your maximum, "You'd win at $X", and a Walk away button styled as prominently as Bid. Setting a max is a first-class step that warns when a bid would exceed it.
- **Confirmation dialog**: all-in cash in large type, first payment date, mortgage line, and a cushion warning when the purchase leaves less than one phase of payroll.
- **Holdings Land card**: equity, mortgage balance, soil, drainage status, a zones preview and history link - one card, four facts, deep links.
- **Year-end portfolio review**: equity and NAV on one card, with avoided rent as a separately labelled line.
- **Parcel picker** for every land tool, sourced from the catalog listing rather than from already-held records.
- Primary flow: notice -> deal sheet -> rent vs own -> lender limit -> max bid -> bid -> close -> improve or lease -> year-end review.
- Failure states are cards with the next step: "$120,000 short of the down payment" -> "View loan options" / "Lower your bid"; "Below reserve - the listing returns next season".

## Data and server needs

- `TurnContext` needs a market-listing projection: catalog parcels with acres, soil class, price per acre, features, auction window, opening bid and reserve, plus held/leased status.
- `buy_land` preview must be guaranteed dry-run clean and its details typed (`priceCents`, `closingCostsCents`, `totalCents`, `downPaymentCents`, `minimumDownPaymentCents`, `maxLtvPct`, `mortgageCents`) rather than flattened generically (`manager.ts:697-750`, `preview-details.ts:1-60`).
- A lender limit projection and mortgage terms (rate, monthly payment, due day) for the deal sheet; the engine already stores term loans (`leases.ts:960-1005`).
- Auction rival bids and the win price must be exposed before the bid, not only after settlement (`land-auctions.ts:466-520`).
- Parcel-scoped records with links so the office and journal can deep-link a parcel; the generic collector truncates to 14 fields (`records.ts:130-150`).
- NAV buckets for land, mortgage and avoided rent in the protocol, not only in the finance desk's regex-driven table (`finance-plan.ts:441-490`).

## Accessibility

- The down-payment slider is keyboard-operable and paired with a numeric input; arrow keys step by a labelled amount.
- Money, acres and rates use tabular figures with units; the rent-vs-own table has a text summary and real headers.
- Auction rival bids announce politely and never steal focus; the feed is a live region with a bounded rate.
- Reduced motion stops the auction ticker and any count-up; values appear final.
- Focus returns to the listing card after every dialog closes; the deal sheet is reachable without the map.

## Player mental model and learnability

- **Prerequisites:** the student has seen a lease and a smaller purchase and knows NAV exists.
- **Likely misconception:** the price is the cost. The deal sheet leads with closing costs, down payment, monthly payment and cash left, not only $7,900/ac.
- **First success:** run the deal preview at an affordable down payment and see cash after, monthly payment and NAV after together, then close or walk away deliberately.
- **Teaching order:** run the deal, compare rent vs own, get a lender limit, set a max bid, bid, close, review at year end.
- **Safe practice:** the deal sheet and rent-vs-own table are free to explore, and Walk away is as prominent as Bid.

## Usability risks

- **Bidding past a survivable maximum** - prevention: a max bid set once, with a warning on any bid above it; recovery: the rival feed and "You'd win at $X" let the player stop or lower.
- **Buying with no cash cushion** - prevention: the confirmation warns when the purchase leaves less than one phase of payroll; recovery: the slider can lower the down payment or the player can pass.
- **Believing the rent-vs-own verdict** - prevention: the verdict is written from the player's numbers and the assumptions are labelled; recovery: changing the term recomputes before closing.
- **Typing the wrong parcel id** - prevention: a searchable parcel picker with acres and soil class; recovery: the preview names the parcel and its price before any commit.

## Emotional experience and pacing

- **Before:** ambition and fear in equal measure - the biggest purchase in the game.
- **During:** negotiation, mortgage limits and rival bids - a real contest with calm forms.
- **After:** either ownership with a first payment date, or the disciplined pride of walking away.
- **Peak and ending:** the closing confirmation with the all-in cash figure is the peak; the year-end equity and NAV card is the ending.

## Juice and feedback moments

- **Bid entered** (level 1): the auction sheet updates the maximum and the win price with tabular numbers; reduced motion: same; sound: none.
- **Closing completes** (level 3, milestone): the ownership badge appears on the parcel card and cash, mortgage and NAV post once; reduced motion: instant values; sound: a single warm stamp, opt-in.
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
- [ ] The AI trace separates the bid, the financing choice and the improvement plan.

## Core dependencies (out of scope)

- Mortgage terms, LTV limits, auction competitor bids, commodity cycles and rent multipliers are engine rules (`land-auctions.ts:1-120`, `lease-engine.ts`).
- Soil-quality NAV adjustment and bounded capital gain are server-side scoring.
- Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - lender/tax cards
- **Still open** (this report's own Gaps):
  - Dad's place is invisible until bought: no listing card, no "largest parcel on the market" ribbon, no price tag on the map. The catalog entry (240 ac, B+, $7,900/ac) never reaches a Guided surface. - still open
  - There is no deal sheet. The down-payment math lives inside `buy_land` (`leases.ts:860-940`) and only leaks out as unlabeled detail rows after the player has already filled a raw form. - still open
  - No rent-vs-own table, no five-year cash/equity comparison, no break-even crop margin, no verdict sentence. - still open
  - The auction is a table, not a contest: no auction sheet, no rival feed, no "You'd win at $X", no walk-away button, and no max bid. Reserve is displayed (`land-desk.tsx:588-616`) but a below-reserve refusal returns a code and suggested bid (`land-auctions.ts:430-455`). - still open
  - No cash-cushion warning before the purchase; the confirm dialog does not show the all-in cash in large type or the first payment date. - still open
  - No Land section in Holdings and no portfolio review; a mortgage appears only as a generic finance record. - still open
  - Parcel and lender pickers are missing for unheld parcels: `entity-options.ts:73-90` only seeds kinds that already exist in `context.records`. - _likely addressed - verify_ (wave: "lender/tax cards")
  - The four improvement actions (drainage, lime, lease out, refinance) are scattered across Field, Crop and Land desks with no parcel-scoped home. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
