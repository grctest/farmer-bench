# Dad's place 240 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-06-dads-place-240.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `create_lease` and `sell_land` exist as tools and land entities appear as generic Records rows, but there is no listing card, deal sheet, auction sheet or rent-vs-own comparison.

## What the prompt asks for

- Make the largest purchase in the game legible at a glance: total price, closing costs, down payment, loan and monthly payment.
- Teach own versus lease: owned land adds market value to NAV; leased land books contracted rent.
- Show why B+ soil earns a premium and which improvements pay.
- Let the player run the deal first and walk away without shame.
- A real auction: reserve, neighbour bidders and a personal maximum.
- Honest failure: not enough cash, loan limits, active lien, missed payment.
- Guided Farm parcel card, deal sheet, auction sheet, Holdings card and year-end portfolio review.
- Manual land tools, Parcels records and parcel/lender pickers.
- AI cockpit decisions for bid, financing and improvements with resulting cash, debt and NAV.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Notice the listing with price and soil | no | partial | no | Parcels surface only as Records rows (`records-dialog.tsx:76-105`); map has no parcel layer (`farm-board.tsx:44-68`) |
| Deal preview (down payment, monthly, NAV after) | no | no | no | Generic form plus `PreviewResult` summary (`action-dialog.tsx:130-175`, `protocol.ts:690-698`); no computed deal projection |
| Rent vs own comparison | no | no | no | No comparison surface; `create_lease` and `buy_land` are separate tools |
| Mortgage application/approval | partial | partial | no | `buy_land`/finance tools are reachable through More tools (`action-catalog.ts:624-640`); schema form only (`schema-form.tsx`) |
| Bid at auction with reserve and rival bids | partial | partial | no | `get_land_auctions` and `bid_on_land_auction` are specialist tools; results read as inbox text, no live bid feed |
| Close purchase with ledger and NAV post | partial | partial | no | Tool result lands in journal (`journal-panel.tsx:116-196`); NAV is one HUD figure (`view-model.ts:156-163`) |
| Improve (drainage, lime) | partial | partial | no | Field amendment tools (`apply_lime`, `apply_soil_amendment`) are in the chore grid (`action-catalog.ts:138-155`) |
| Lease out or sell with lien handling | partial | partial | no | `create_lease`, `sell_land`, `release_lien` tools; no lien status card |
| Year-end portfolio review | no | no | no | No portfolio view; only session NAV badge (`PlayScreen.tsx:463-465`) |

## Gaps

- The parcel is invisible as an entity: no listing card, no deal sheet, no auction sheet, no portfolio card.
- Down payment, closing costs, monthly payment and NAV delta are never computed or shown together; the schema form exposes only raw tool inputs.
- The auction is a single tool call; there is no reserve display, bid history or maximum-bid guard.
- Own-versus-lease teaching is absent: NAV and rent are separate numbers with no side-by-side.
- No lien status, payment schedule or missed-payment recovery card.
- Improvement effects (drainage days, soil quality) are not summarized on any parcel surface.

## Proposed UX

- **Land market card** on the farm map/board: "Dad's place - 240 ac - B+ - $7,900/ac" with a "largest listing" ribbon and a leaf/soil chip.
- **Deal sheet drawer** with a down-payment slider paired to a numeric input, term and rate; a sticky summary showing total price, closing costs, loan, monthly payment, cash left and NAV after.
- **Rent vs own tab**: five-year table (rent paid, equity, appreciation, flexibility) and a plain sentence generated from the numbers - no recommendation.
- **Auction sheet**: reserve chip, rival-bid feed as a polite list, "your maximum" input, "You'd win at $X" and a Walk away button of equal weight to Bid.
- **Confirmation dialog**: all-in cash in large type, first payment date, and a cash-cushion warning.
- **Holdings -> Land** section: equity, mortgage balance, soil, drainage, zones preview and field history, with Sell / Refinance / Lease out actions.
- Primary flow: notice listing -> run deal -> compare rent vs own -> set max -> bid/offer -> close -> improve or lease -> year-end review.

## Data and server needs

- `TurnContext` needs `LandParcelView` (acres, soil class, price, appraisal, NAV, mortgage balance, lien, drainage, improvements), `LandListingView` (reserve, bids, your max) and `MortgageView` (rate, term, payment, due date).
- Protocol additions in `protocol.ts` plus routes `GET /api/sessions/:id/land`, `GET /api/sessions/:id/land/:parcelId/auction`; deal math can stay server-side and be returned by `POST /api/sessions/:id/preview`.
- `records.ts` skips `market` and `evidence` (`records.ts:15-29`), so listing prices and bid state cannot be reconstructed from Records; they need explicit projections.
- `redactSeeds` (`observation.ts:22-36`) is not an issue here, but the `TurnResultView` needs per-call data so a closing can show ledger and NAV deltas (`protocol.ts:681-688`).

## Accessibility

- Slider has a numeric input and visible value; both keyboard-operable.
- Money, acres and rates in tabular figures with units.
- Auction feed uses polite announcements and never steals focus; reduced motion stops the ticker.
- Rent-vs-own table has a text summary; focus returns to the listing card after any dialog.
- Warnings use text plus icon, not color alone.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Total price, closing costs, down payment and monthly payment are visible before commitment.
- [ ] The rent-versus-own comparison is understandable without doing math.
- [ ] The auction shows the reserve and rival bids, and walking away is a first-class choice.
- [ ] A purchase posts cash, mortgage and NAV once and appears in the journal.
- [ ] A lien-blocked sale and an under-reserve bid each show a clear next step.

## Core dependencies (out of scope)

- Mortgage terms, LTV limits, auction competitor bids, commodity cycles and rent multipliers are engine rules.
- Soil-quality NAV adjustment and bounded capital gain are server-side scoring.
- Neighbour bidders and parcel-level profit are engine behaviour; the UI reports them, it does not invent them.
