# Home place 40 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-01-home-place-40.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - parcel, lease, easement, auction and deadline records reach the Land desk and a guided renewal wizard opens the engine form, but there is no parcel card, lease calendar, notice-day countdown, renegotiation status or purchase/sale quote, and the map card still cannot show tenure.

## What the prompt asks for

- Make the starting parcel feel like a place: acres, soil class, yard, shed, hopper and a lease with real terms.
- Teach tenure: rented versus owned changes what you pay and what counts in net worth.
- Put the lease calendar in front: notice day, installment days and the renegotiation window.
- Make soil, crop history, zones and drainage visible and improvable.
- Let the player decide to improve, buy, renegotiate or let it go.
- Guided Farm: a home parcel card on the map, a `Lease` card in Holdings, field drawer tabs for Soil, Water, History and Zones, Inbox lease notices, the auction board and a sale quote.
- Manual: `More tools` -> `Land` -> `Buy land` / `Sell land` / `Bid on auction` / `Request rent renegotiation`, plus lease and parcel forms.
- AI cockpit: a land agent view with the lease calendar, bids and the model's decisions with reasons.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with soil class, features, tenure, rent or value | partial | partial | no | Parcel table shows acres, tenure, rent/acre, owner and expiry (`land-desk.tsx:366-442`); map selection summary is crop/stage/acres only (`selected-entity.tsx:13-42`) |
| Lease panel with landlord, rent, installments, notice countdown, type | partial | partial | no | Lease files show acres, rent, term end and notice days (`land-desk.tsx:444-488`; `land-plan.ts:167-198`); obligations render as badges (`land-desk.tsx:351-359`); no installment schedule, countdown or lease type |
| Lease calendar | no | no | no | `CalendarStrip` exists (`game-ui.tsx:505-555`) but the Land desk never uses it |
| Notice-day decision flow | partial | partial | no | Land deadlines are listed (`land-desk.tsx:167-170, 626-644`) and the engine carries `noticeDay` (`leases.ts:229-249, 2035-2036`, constant at `2253`); `Guided renewal` starts at a lease picker with no notice context (`lease-renewal-wizard.tsx:119-155`) |
| Renegotiation request with deadline | no | no | no | Engine tools `request_rent_renegotiation` / `decide_rent_renegotiation` (`land-auctions.ts:683-863`); not in the curated catalog (`action-catalog.ts:829-841`) and no UI surface |
| Auction board with reserve, bids, closes, bid | partial | partial | no | Auction table shows lot, parcel, status, opening bid and reserve (`land-desk.tsx:563-624`; `land-plan.ts:230-254`); no closes day, current bid or gap |
| Purchase quote before buying | no | no | no | `buy_land` exists in the engine (`leases.ts:788`) but has no curated action (`action-catalog.ts:829-841`); the generic form is the only path (`action-dialog.tsx:133-211`) |
| Sale quote with lien, net cash and capital gain | partial | partial | no | `Sell land` is curated (`action-catalog.ts:829-834`); the preview is the generic dry-run envelope (`action-dialog.tsx:241-330`), with no capital-gain or tax line |
| Field drawer tabs Soil / Water / History / Zones | partial | partial | no | Split across `FieldDesk` agronomy hints (`field-desk.tsx:376-395`), `WaterDesk` zones and drainage (`water-desk.tsx:1017-1084, 1143-1214`) and `CropDesk` history (`crop-desk.tsx:987-1041`); no single drawer |
| Holdings table sortable by acres, soil, rent, value, tenure | partial | partial | no | Fixed-column parcel table (`land-desk.tsx:373-437`); no sort control |
| Season summary separating rent from improvements and NAV | partial | partial | no | Season recap lists settled and estimated money (`season-recap.tsx:86-120`); no rent-versus-improvement split |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The parcel is a record id, not a place: the map card summarises a field as crop, stage and acres (`selected-entity.tsx:13-42`), and the Land desk's only parcel identity is a table row (`land-desk.tsx:401-435`) with no soil-class chip, feature chips or soil bar.
- Tenure is a column, not a concept: `leased` / `owned` appear in the table (`land-desk.tsx:415-421`) but nothing explains that rent is a cost while owned land is an asset, and the glossary note is buried (`glossary.ts:356`).
- No lease calendar and no countdown: installments and the notice day exist in the lease record and deadline list (`land-desk.tsx:626-644`; `leases.ts:229-249`) but are never laid out on a year strip before they arrive.
- The notice-day decision has no home: `Guided renewal` opens on a lease picker and a 1/3/5-year term choice (`lease-renewal-wizard.tsx:156-195`), with no `renew`, `renegotiate` or `roll` framing and no consequence text for missing it.
- Renegotiation is unreachable: the engine records a pending request with a decision deadline (`land-auctions.ts:735-790`), but no card shows the request, the offered rent or the deadline, and the action is not in the catalog.
- The auction reads as a purchase: the table shows opening bid and reserve (`land-desk.tsx:583-617`) but not the current high bid, the day it closes or whether your bid is under the reserve.
- Purchase has no quote: `buy_land` is not curated (`action-catalog.ts:829-841`), so down payment, closing costs, mortgage, monthly cash effect and NAV change are not framed before the form.
- Sale has no settlement story: capital gain and tax are only whatever the generic result payload happens to contain (`action-dialog.tsx:241-330`).
- The field information is scattered across three desks instead of the four tabs the prompt describes (`field-desk.tsx`, `water-desk.tsx`, `crop-desk.tsx`), and there is no erosion or soil-quality bar on a parcel card.
- Deadlines are one-line `kind · in Nd · amount` entries (`land-desk.tsx:130-140`), not a calendar with a next step.
- NAV is a finance panel (`finance-desk.tsx:779-810`; `finance-plan.ts:367-474`) with no link from a parcel or a lease decision.

## Proposed UX

- **Parcel card** on the farm map and in Holdings: `Home place · 40 ac · B soil (good) · Yard · Shed · Hopper · Leased · $225.00/ac · notice day Day 185 (42 d)`, with a soil-quality bar and a `Buy` / `Sell` / `Renegotiate` row that is aware of the tenure.
- **Lease panel** in Holdings: landlord, lease type (`Cash rent`, `Flex`, `Crop share`), rent per acre, installment days, notice-day countdown, and a renegotiation status chip (`None` / `Pending - deadline Day 199` / `Accepted at $212/ac`).
- **Lease calendar**: a year strip with Day 1 and Day 215 installments, the Day 185 notice day and the renegotiation window marked; each marker is a labelled button that opens its record (`CalendarStrip`, `game-ui.tsx:505-555`).
- **Notice-day flow**: an Inbox item at 30, 7 and 1 days before Day 185 with three plain choices - `Renew`, `Request renegotiation`, `Let it roll` - each showing its consequence, and a post-decision journal line.
- **Renegotiation card**: current rent versus the offered rent, the 14-day deadline, `Accept offer` / `Refuse`, and what happens when it expires.
- **Auction row**: parcel, acres, soil class, reserve per acre, current high bid, closes on Day N, and a gap line `Your bid is $4,000 below the reserve`, with `Bid` prefilled.
- **Purchase quote**: price, closing costs, down payment, mortgage payment, monthly cash effect and NAV before → after, with `Buy` confirming once.
- **Sale quote**: market value, lien payoff, net cash, capital gain and the tax line, with the lien-release link when blocked.
- **Field drawer** with four tabs: Soil (pH, N, P, K, organic matter, compaction, stone), Water (available water, trafficability, tile, outlet), History (last four seasons with rotation notes), Zones (map and per-zone potential).
- **Holdings table** sortable by acres, soil class, rent, value and tenure, with the tenure filter as text.
- **Primary flow**: Day 1 parcel card -> read lease and calendar -> make one improvement -> Day 185 Inbox notice -> choose renew / renegotiate / roll -> if listed, bid or buy with the quote -> the journal settles rent, cash and NAV once.
- **AI cockpit**: land agent rows (`Day | Parcel | Decision | Numbers | Reason`) with the lease calendar beside them, no agent persona.

## Data and server needs

- Add a typed `land` slice to `DeskViews` (`protocol.ts:931-962`) with parcels (acres, soil class, features, tenure, rent/acre, value, mortgage, soil quality), leases (landlord, type, term, notice day, installments, renegotiation status/offer/deadline) and auctions (reserve, current bid, closes day).
- The engine already holds the lease terms and notice fields (`leases.ts:229-249, 2035-2036`) and the renegotiation requests (`land-auctions.ts:735-790`); they need a bounded projection in `observation.ts`.
- Project auction close day and current bid alongside the reserve (`land-plan.ts:230-254` currently reads only status, opening bid and reserve).
- Project purchase and sale quote fields - price, closing costs, down payment, mortgage, monthly payment, NAV before/after, lien, net cash, capital gain, tax - from the engine preview rather than the generic envelope.
- Add curated entries for `buy_land` and `request_rent_renegotiation` / `decide_rent_renegotiation` (`action-catalog.ts:829-841` has only sell and bid).
- Assemble the field drawer from the existing `crop.fieldHistory`, water zone factors and drainage records (`observation.ts:1203-1236`) instead of three separate desks.
- Feed the NAV breakdown (`finance-plan.ts:367-474`) into the parcel and sale quotes so tenure changes are visible in one number.

## Accessibility

- Soil class is a letter plus a word (`B - good`) and tenure is `Leased` / `Owned` in text, never a colour chip alone.
- Money always shows dollars with cents and rent as `$225.00/ac`; acreage shows `ac`.
- The lease calendar is keyboard-navigable with each date as a labelled button and a text list equivalent.
- Tables collapse to cards on narrow screens and keep row headers when they do not.
- Reduced motion keeps the map static; the notice alert is text with no flashing.
- The renegotiation deadline is text plus a date, not a red bar only.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be rented or owned, and that rent is a cost while owned land is an asset.
- **Likely misconception:** improving rented ground builds the player's net worth. The parcel card must show tenure clearly and the season summary must separate rent paid from improvements made.
- **First success:** read the lease, see the notice-day countdown, and make one field improvement that changes the drawer.
- **Teaching order:** read the parcel and lease -> read the calendar -> make one improvement -> handle notice day -> decide renew, renegotiate, buy or roll.
- **Safe practice:** the first year's lease offers a renewal decision before any purchase is required.

## Usability risks

- **Missing the Day 185 notice day** - prevention: the calendar marks it and an Inbox alert arrives at 30, 7 and 1 days; recovery: the rollover message explains the next chance and the rent that follows.
- **Requesting renegotiation with no deadline in view** - prevention: the request creates a 14-day deadline shown on the lease card; recovery: the expiry warning allows a new request.
- **Reading the auction as a sure purchase** - prevention: the board shows the reserve, the current bid and the gap; recovery: the same gap is shown with a chance to raise the bid or pass.
- **Trust risk: rent, value and NAV look like one number** - prevention: the card labels `Rent (cost)`, `Market value (estimate)` and `NAV contribution`, and marks estimates; recovery: the NAV breakdown panel shows the buckets (`finance-desk.tsx:779-810`).

## Emotional experience and pacing

- **Before:** arrival - a yard, a shed, a hopper and a landlord.
- **During:** rooted work - planting, improving, watching the field drawer change.
- **After:** the first season summary tells whether the place is paying.
- **Peak and ending:** the notice-day decision is the peak; the renewal or sale settlement in the journal is the ending. Remove the feeling that the lease is an invisible background rule.

## Juice and feedback moments

- **Field improvement posts** (level 2): the soil tab bar moves after the lag and a journal line appears; reduced motion: instant bar; sound: none.
- **Notice-day alert** (level 1): an Inbox item with the three choices, no shake or flash; reduced motion: same; sound: none.
- **Purchase closes** (level 3, milestone): the tenure badge flips from `Leased` to `Owned` and NAV updates once; reduced motion: instant badge and values; sound: none.

## Open questions

- Should the first lease be cash rent only, or is crop share worth teaching on day one?
- How much should the player be told about the auction before they can afford it?
- Is buying the starter parcel reachable in season one or a longer goal?
- Should the lease calendar live in Holdings, on the parcel card, or in both?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between leased and owned ground and where each appears in net worth.
- [ ] The lease calendar shows notice day and installments before they arrive.
- [ ] Missing the notice day has a visible consequence and a next step.
- [ ] A renegotiation request shows its deadline and outcome.
- [ ] Soil, history, zones and drainage are visible and change after field work.
- [ ] Buy and sell quotes show all costs and post exactly once.
- [ ] Rejections are specific and non-destructive.

## Core dependencies (out of scope)

- Parcel catalog values, lease settlement, auction reserve and neighbour bids, soil simulation, drainage and NAV formulas are engine-owned (`leases.ts`; `lease-engine.ts`; `land-auctions.ts`).
- Whether a parcel can be bought at all is catalog state; the UI must not offer a purchase the catalog does not allow.
- Crop-share and flex lease settlement rules are engine rules.
- The soil-quality NAV adjustment is engine scoring.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: certification/program matching, capacity ownership split, lien release card, typed readouts, position book, lender/tax cards.
- **Still open** (this report's own Gaps):
  - The parcel is a record id, not a place: the map card summarises a field as crop, stage and acres (`selected-entity.tsx:13-42`), and the Land desk's only parcel identity is a table row (`land-desk.tsx:401-435`) with no soil-class chip, feature chips or soil bar. - still open
  - Tenure is a column, not a concept: `leased` / `owned` appear in the table (`land-desk.tsx:415-421`) but nothing explains that rent is a cost while owned land is an asset, and the glossary note is buried (`glossary.ts:356`). - still open
  - No lease calendar and no countdown: installments and the notice day exist in the lease record and deadline list (`land-desk.tsx:626-644`; `leases.ts:229-249`) but are never laid out on a year strip before they arrive. - still open
  - The notice-day decision has no home: `Guided renewal` opens on a lease picker and a 1/3/5-year term choice (`lease-renewal-wizard.tsx:156-195`), with no `renew`, `renegotiate` or `roll` framing and no consequence text for missing it. - still open
  - Renegotiation is unreachable: the engine records a pending request with a decision deadline (`land-auctions.ts:735-790`), but no card shows the request, the offered rent or the deadline, and the action is not in the catalog. - still open
  - The auction reads as a purchase: the table shows opening bid and reserve (`land-desk.tsx:583-617`) but not the current high bid, the day it closes or whether your bid is under the reserve. - still open
  - Purchase has no quote: `buy_land` is not curated (`action-catalog.ts:829-841`), so down payment, closing costs, mortgage, monthly cash effect and NAV change are not framed before the form. - still open
  - Sale has no settlement story: capital gain and tax are only whatever the generic result payload happens to contain (`action-dialog.tsx:241-330`). - still open
  - The field information is scattered across three desks instead of the four tabs the prompt describes (`field-desk.tsx`, `water-desk.tsx`, `crop-desk.tsx`), and there is no erosion or soil-quality bar on a parcel card. - still open
  - Deadlines are one-line `kind · in Nd · amount` entries (`land-desk.tsx:130-140`), not a calendar with a next step. - still open
  - NAV is a finance panel (`finance-desk.tsx:779-810`; `finance-plan.ts:367-474`) with no link from a parcel or a lease decision. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
