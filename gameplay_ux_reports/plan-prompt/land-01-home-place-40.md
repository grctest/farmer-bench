# Home place 40 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-01-home-place-40.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Land desk renders parcels with tenure, rent and expiry, lease files with notice-days badges, an auction table, land obligations and a three-step renewal wizard with a negotiation room, and the catalog exposes buy, sell, bid and renegotiate tools; but the home parcel never reaches the farm map, there is no lease calendar or notice-day countdown, the renegotiation request and its deadline are invisible, and the engine's purchase and sale quotes are unread.

## What the prompt asks for

- Make the starting parcel feel like a place: 40 ac, B soil, yard, shed, hopper and a lease with real terms.
- Teach tenure: rented vs owned changes what you pay and what counts in net worth.
- Put the lease calendar in front of the player: notice day, installment days and the renegotiation window.
- Make soil, crop history, zones and drainage visible and improvable.
- Let the player decide to improve, buy, renegotiate or let the parcel go.
- Guided Farm: home parcel card on the map, a `Lease` card in Holdings, field drawer tabs for Soil, Water, History and Zones, Inbox lease notices, the auction board and a sale quote panel.
- Manual: `More tools` -> `Land` for buy, sell, bid and request renegotiation, plus lease and parcel forms.
- AI cockpit: a land agent view with the lease calendar, bids and the model's decisions with reasons.
- Feedback before buying and before renegotiating; warnings for notice day, expiry, below-reserve bids and lien holds; a season-end parcel summary.
- Failure states that are specific and non-destructive: missed notice, bid below reserve, insufficient down payment, lien not released, no pending renegotiation.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card with acres, soil class, features, tenure and rent | partial | partial | no | Parcel table with parcel, acres, tenure, soil, rent/acre, owner, expiry (`land-desk.tsx:368-450`, rows from `land-plan.ts:142-168`); the farm map shows fields, herds and buildings only (`farm-board.tsx:481-523`, field tile `:127-196`), with no parcel or tenure layer |
| Lease card with terms, installments and notice countdown | partial | partial | no | Lease files with acres, rent, term end and notice-days badges (`land-desk.tsx:454-495`); renewal preview warns only when a deadline is near (`lease-plan.ts:217-273`); no installment calendar or countdown |
| Lease calendar (notice day, installment days, renegotiation window) | no | no | no | Notice day is the engine constant 185 (`lease-shared.ts:14`) and installments are the two canonical days (`lease-engine.ts:40-45`); they appear only as unsorted deadline rows (`land-desk.tsx:636-656`) |
| Field drawer tabs Soil / Water / History / Zones | partial | partial | no | Zones on the Field desk (`field-desk.tsx:721-800`), water board (`field-desk.tsx:1192-1250`), pH and a lime verdict (`lime-card.tsx:128-145`), history only in the crop desk (`crop-desk.tsx:1583`, `crop-plan.ts:1018-1090`); no single field drawer |
| Auction board with reserve, bids, close day and a bid action | partial | partial | no | Lot, parcel, status, opening bid and reserve (`land-desk.tsx:573-632`, `land-plan.ts:235-258`); no close day, no per-acre figure, no bid button on the row - the tool exists in the catalog (`action-catalog.ts:1237-1241`) |
| Purchase quote before buying | no | partial | no | `buy_land` is a catalog action (`action-catalog.ts:1245-1249`) with a parcel picker; the engine returns closing costs and total (`land-auctions.ts:575-576`, `:640-660`) but no card previews them |
| Sale quote with lien, net cash and capital gain | no | partial | no | `sell_land` (`action-catalog.ts:1229-1233`); `settlement-preview.ts:66-97` already labels closing costs, mortgage payoff, net sale and capital gain (memo) when the details arrive |
| Renegotiation request with a deadline and outcome | no | partial | no | `request_rent_renegotiation` with lease, manager and proposed rent (`action-catalog.ts:1454-1461`, registry description `community.ts:1668`); no component renders the pending request, its deadline or the decision |
| Renewal branches renew / renegotiate / buy / roll | partial | partial | no | The wizard picks a lease and a 1/3/5-year term (`lease-renewal-wizard.tsx:196-215`) and offers negotiation verbs (`:230-360`); there is no roll-over or let-go branch and no buy branch |
| Tenure explained in net worth | no | no | no | The office Land KPIs count pasture acres, grazing leases and easements only (`office-dialog.tsx:405-439`) |
| Specific, non-destructive rejections | partial | partial | no | Plain copy for insufficient funds (`language.ts:8`) and unknown lease (`language.ts:170`); buy refusals return enabling tools from the registry |
| AI trace of land decisions and bids | no | no | partial | `decision-trace.ts:60-110` maps tools to domains with no land ledger; `enroll_land_enterprise` maps to market (`:104`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The Land desk is organised around records, not the parcel: the left board groups by record kind and the right card prints whatever fields survived the record projection (`land-desk.tsx:262-365`).
- Records lose fields before the desk sees them: `collectEntityRecords` caps each record at 14 fields in object key order (`records.ts:165`, `:222`), so a lease with many terms can silently drop notice, structure or landlord detail.
- There is no lease calendar: notice day and the two installments are engine constants (`lease-shared.ts:14`, `lease-engine.ts:40-45`) shown nowhere as dates.
- The renegotiation loop is dead-ended: the request, proposed rent and decision deadline are persisted, but no card shows them and the decision tool has no player entry point.
- The auction table omits the close day, the per-acre reserve, the neighbour increment and the player's own bid state, so `Bid on a land auction` opens without context.
- The home parcel is not readable as a place: no yard/shed/hopper chips, no soil class letter with a word, no tenure badge on the map (`farm-board.tsx:481-523`).
- Buy and sell have no quote panel even though the engine publishes closing costs, total and a market-value cap (`land-auctions.ts:575-597`).
- The office Land KPI reports easements and pasture acres but not parcels, leased/owned acres or rent, so holdings cannot teach tenure (`office-dialog.tsx:405-439`).
- The renewal wizard offers a term but not the prompt's real choice set: renew, renegotiate, buy or let it roll (`lease-renewal-wizard.tsx:196-215`).
- No Inbox card explains a posted rent installment or a renewal; the journal stays generic.

## Proposed UX

- **Home parcel card (farm map, selected parcel):** header `Home place · 40 ac`; chips `B · good`, `Yard`, `Shed`, `Hopper`; tenure badge `Leased` or `Owned`; `$225.00/ac · $9,000.00/yr · installments day 1 and 215`; `Notice day 185 · 62 days left`; verbs `Lease`, `Improve`, `Buy`, `Bid`.
- **Lease panel (Holdings -> Land -> Lease):** a year strip from day 1 to 365 with three labelled markers (`Rent`, `Notice`, `Rent`) and a today cursor, the lease structure (`Fixed`, `Flex`, `Crop share`, `Grazing`), landlord, annual rent and each installment amount, and a renegotiation row (`Pending · offered $X/ac · decision due day N`) with `Accept` and `Refuse` verbs that open the real tools.
- **Field drawer:** four tabs on a selected field - `Soil` (pH, N, P, K, organic matter, compaction, stone, from the lime card's reads and the field record), `Water` (the water board and drainage facts), `History` (the last seasons from the crop-history row), `Zones` (the zone board).
- **Auction row:** parcel name, acres, soil class, `Reserve $280.00/ac · closes day 265`, current high bid and bidder, and a `Bid` button that opens the tool with the lot prefilled; a hint reads `Your bid is $12.00/ac below the reserve` before submission.
- **Purchase quote dialog:** price, closing costs, total, down payment, mortgage payment, monthly cash effect and NAV change (`est.` where projected), from the engine figures; the same dialog in reverse for `sell_land` with lien payoff, net cash, capital gain and tax line.
- **Renewal wizard branches:** after picking a lease, choose `Renew`, `Renegotiate`, `Buy` or `Let it roll`; `Let it roll` states plainly `The lease renews automatically if you give no notice by day 185`.
- **Inbox cards:** `Lease installment $4,500.00 paid · day 215`, `Notice day in 5 days - renew, renegotiate or roll`, `Renegotiation expires in 3 days`.
- **Primary flow:** open the home parcel from the map -> read tenure, rent and notice day -> inspect the field tabs -> make one improvement -> handle the notice-day card -> renew, renegotiate, buy or roll -> read the settlement line in the journal.

## Data and server needs

- Publish held parcels as a typed slice instead of generic records: `state.land.parcels` carries tenure, rent, market value and mortgage; the engine already shapes a quote/basis/net-cash row per parcel.
- Promote the asset-sale quote from `unknown` to a typed `ParcelSaleQuoteView` and render it in the buy/sell dialogs (`settlement-preview.ts:66-97` already has the labels).
- Add a lease desk slice beside `landEnterprise`: lease id, parcel id, acres, annual rent, structure, installments with amounts, notice day, renewal day, notice filed day, settlements and status.
- Project `landAuctions.renegotiations` (id, lease, current and proposed rent, status, decision due day) into the turn context.
- Carry auction close day, per-acre reserve, neighbour increment and my bid into an auction row view.
- Raise the field cap or add a dedicated lease projection so `noticeDay`, `structure` and `landlordId` are not truncated (`records.ts:165`).
- Add `language.ts` copy for buy/sell refusals (`ALREADY_HELD`, `NOT_FOR_SALE`, `INSUFFICIENT_FUNDS`, `UNAUTHORIZED_BINDING`) and a renegotiation refusal, each with a next step.
- Feed a `land` group into the decision trace so the cockpit can show bids, renewals and purchases as rows with reasons (`decision-trace.ts:60-110`).

## Accessibility

- The lease calendar is a list of labelled buttons (`Rent day 1`, `Notice day 185`, `Rent day 215`) with `aria-current` on today, arrow-key operable, and a text summary above it.
- Tenure and soil class are words plus a letter (`Leased`, `B - good`), never colour alone; the map card keeps the text when the badge colour is removed.
- Money is tabular with cents and a unit (`$225.00/ac`); acres always carry `ac`; rent and purchase amounts use distinct labels.
- Parcel, lease and auction tables keep captions and `scope` headers (`land-desk.tsx:373-402`) and collapse to labelled cards under 640 px.
- Reduced motion keeps the map static and drops any tenure-flip animation; the value change remains.
- Focus moves to `Cancel` on a failed buy and Escape closes every dialog without posting.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be rented or owned, that rent is a recurring cost and that owned land is an asset with a mortgage.
- **Likely misconception:** improving rented ground raises my net worth. The parcel card must pair `Leased` with the improvement spend, and the season summary must separate rent paid from improvements made.
- **First success:** read the lease, see the notice-day countdown, and make one field improvement that visibly changes the Soil or Water tab.
- **Teaching order:** parcel and tenure -> lease terms and calendar -> one improvement -> notice-day decision -> renew, renegotiate, buy or roll -> settlement line.
- **Safe practice:** the first renewal is a decision before any purchase is required, the quote dialogs are cancellable, and a rejected action leaves cash, lease and ownership untouched.

## Usability risks

- **Missing the day-185 notice day** - prevention: the lease calendar marks it and an Inbox card warns at 30, 7 and 1 days; recovery: the roll-over message explains the new term and the next chance.
- **Requesting renegotiation with no deadline in view** - prevention: the request card shows the proposed rent and decision deadline immediately; recovery: an expiry warning lets the player request again.
- **Reading the auction as a sure purchase** - prevention: the row shows the reserve, current high bid and a below-reserve hint before submission; recovery: the gap is shown with `Raise bid` or `Pass`.
- **Trust risk: treating the quoted rent or price as settled** - prevention: quotes are labelled `estimate from catalog` and the journal line `settled`; recovery: the lease panel reconciles quoted vs actual rent.

## Emotional experience and pacing

- **Before:** arrival - a yard, a shed, a hopper and a landlord who expects the rent.
- **During:** rooted work - planting, improving, watching the field tabs change.
- **After:** the first season summary says whether the place is paying.
- **Peak and ending:** the notice-day decision is the peak; the renewal or sale settlement in the journal is the ending.
- **Feeling to remove:** the sense that the lease is a trap, by always showing the next chance.

## Juice and feedback moments

- **Field improvement posts** (level 2): the Soil tab bar moves after the lag and a journal line rises; reduced motion: instant bar and value; sound: none.
- **Notice-day alert** (level 1): an Inbox card enters with the three choices and a day countdown; reduced motion: same static card; sound: none.
- **Purchase closes** (level 3): the tenure badge flips `Leased` -> `Owned` once and NAV counts to the settled value; reduced motion: instant badge and values; sound: none.
- **Installment paid** (level 1): the rent line ticks to the next installment date and cash settles; reduced motion: same; sound: none.

## Open questions

- Should the first lease be cash rent only, or is crop share worth teaching on day one?
- How much auction information should a player see before they can afford to bid?
- Is buying the starter parcel meant to be reachable in season one, or a longer multi-season goal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the difference between leased and owned ground and where each appears in net worth.
- [ ] The lease calendar shows notice day and installments before they arrive.
- [ ] Missing the notice day has a visible consequence and a next step.
- [ ] A renegotiation request shows its deadline and outcome.
- [ ] Soil, history, zones and drainage are visible and change after field work.
- [ ] Buy and sell quotes show all costs and post exactly once, with projected NAV labelled `est.`.
- [ ] Rejections are specific and non-destructive.
- [ ] The lease, purchase and sale dialogs share one shell, and no parcel id, tool name or JSON appears where a parcel name works.
- [ ] At 360 px the parcel card, lease calendar and holdings table collapse to single-column cards with no horizontal overflow, and axe is clean for serious/critical.

## Core dependencies (out of scope)

- Parcel catalog values, lease settlement, auction reserve and neighbour bids, soil simulation, drainage and NAV formulas are engine-owned (`lease-engine.ts`, `land-auctions.ts`).
- Whether a parcel can be bought at all is catalog state; the UI must not offer a purchase the catalog does not allow.
- Crop-share and flex lease settlement rules are engine rules (`lease-engine.ts`).
- The soil-quality NAV adjustment is engine scoring.
