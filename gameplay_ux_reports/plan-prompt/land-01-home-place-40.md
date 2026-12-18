# Home place 40 - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-01-home-place-40.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current Land desk gives the starting parcel a credible inspect surface: a `Parcels` table with acres, soil class, tenure and per-acre rent, a `Lease files` list with rent, term end, `Notice Nd` and obligations, a `Land auctions` table with opening bid and reserve, a lease-obligation deadline list and a `LeaseRenewalWizard` with a preview, term choices and a negotiation room (`src/_astro/src/components/game/land-desk.tsx:370-652`; `src/_astro/src/components/game/lease-renewal-wizard.tsx:46-425`). Buy, sell and bid actions exist in the catalog (`src/_astro/src/game/action-catalog.ts:1236-1253`) and are reachable from a `Quick actions` row with a disabled reason (`land-desk.tsx:656-679`). Missing: no lease calendar with notice-day and installment countdowns, no purchase/sale quote (down payment, closing costs, mortgage, NAV, lien, capital gain), no bid-per-acre field beside the reserve, no zone editor or tile work order on the parcel, and raw record ids are printed everywhere (`land-desk.tsx:323`, `:471`, `:612`; `lease-renewal-wizard.tsx:191`, `:226`).

## What the prompt asks for

- Make the starting parcel feel like a place: acres, soil class, yard, shed, hopper and a lease with real terms.
- Teach tenure: rented vs owned changes what you pay and what counts in net worth.
- Put the lease calendar in front of the player: notice day, installment days and the renegotiation window.
- Make soil, crop history, zones and drainage visible and improvable.
- Let the player decide to improve, buy, renegotiate or let it go.
- Guided Farm: parcel card on the farm map; `Lease` card in Holdings; field drawer tabs for Soil/Water/History/Zones; Inbox lease notices; auction board; sale quote.
- Manual: `More tools` -> `Land` -> `Buy land` / `Sell land` / `Bid on auction` / `Request rent renegotiation`.
- AI cockpit: a land agent view with lease calendar, bids and decisions with reasons.
- Down payment field bounded between lender minimum and cash; bid per acre with reserve and cash shown; zone count 1-6 with live acres and a disabled Save naming the gap.
- Parcel card; lease panel; field drawer tabs; auction row; purchase and sale quotes; holdings table; lease calendar.
- Before-buy/sell/renegotiate costs and terms; after-action journal line; season-end parcel summary; warnings.
- In-dialog receipt with cash effect and tenure badge; deal before commitment; tenure honesty with `Leased` / `Owned` in words.
- Tutorials, later layers (zones, tile, buying, neighbouring auction), specific failures, crew/automation and AI reasoning.
- Accessibility: soil class letter plus word, tenure text, calendar keyboard navigation, 360 px cards, 44 px targets and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Parcel card: acres, soil, tenure, rent/value | partial | partial | no | `parcelRows` publishes acres, tenure, soilClass, rentCentsPerAcre (`land-plan.ts:9-20`, `:143-164`); table renders them (`land-desk.tsx:406-445`) |
| Yard / shed / hopper features | no | no | no | No feature chips in the parcel table (`land-desk.tsx:406-445`) |
| Tenure in words | partial | partial | no | `tenureOf` derives `owned`/`leased` (`land-plan.ts:117-128`) but desk prints raw value, not a word chip |
| Lease terms / installments | partial | partial | no | Lease file shows rent, term end, notice days and obligations (`land-desk.tsx:461-494`); no installment-day calendar |
| Notice-day countdown | partial | partial | no | `Notice Nd` badge and deadline list (`land-desk.tsx:486-488`, `:638-652`); no countdown to Day 185 |
| Renegotiation request / deadline | partial | partial | no | Wizard negotiation room with offers, rounds, expires day and Offer/Settle actions (`lease-renewal-wizard.tsx:208-368`); no 14-day request clock |
| Lease renewal / accept | yes | yes | no | `LeaseRenewalWizard` 3 steps with preview and `Open renewal form` (`lease-renewal-wizard.tsx:126-169`, `:371-423`) |
| Auction board with reserve | yes | yes | no | Auction table with opening bid and reserve (`land-desk.tsx:573-632`); `auctionRows` (`land-plan.ts:237-250`) |
| Bid on auction | partial | partial | no | `bid-land` action (`action-catalog.ts:1239-1245`) via Quick actions (`land-desk.tsx:660-673`); no per-acre bid field beside reserve |
| Buy / sell parcel | partial | partial | no | `buy_land` / `sell_land` actions (`action-catalog.ts:1234-1253`); no purchase/sale quote |
| Down payment / mortgage / NAV | no | no | no | No buy form inputs (`action-catalog.ts:1247-1253`; `action-fields.ts:930-936`) |
| Zones 1-6 | no | no | no | `zoneFactors` exists in the Water desk (`water-desk.tsx:464`, `:1646-1702`), no zone editor |
| Tile / drainage improvement | partial | partial | no | Drainage table with tile and effective mm/day (`water-desk.tsx:1774-1910`); no install-tile action surfaced |
| Soil / history drawer tabs | partial | partial | no | Crop desk soil pH and nutrient sections (`crop-desk.tsx:858-1005`); no parcel-history tab |
| Disabled actions with reason | yes | partial | no | Quick action buttons use `disabled={!available}` and `title={reason}` (`land-desk.tsx:664-667`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) |
| No ids on surfaces | no | no | no | Raw ids in detail panel, lease files, auction rows and wizard (`land-desk.tsx:323`, `:471`, `:612`; `lease-renewal-wizard.tsx:191`) |

## Gaps

- **No lease calendar or notice countdown.** The desk shows a `Notice Nd` badge and a deadline list (`land-desk.tsx:486-488`, `:638-652`) but no year strip with notice day and installment days, and no `Notice day in 5 days` alert. The `CalendarStrip` primitive exists (`game-ui.tsx:1016`) but is unused here.
- **No purchase or sale quote.** `buy_land` exposes only `parcelId` (`action-catalog.ts:1247-1253`) and `sell_land` has no fields (`action-fields.ts:930-936`); down payment, closing costs, mortgage, monthly payment, NAV change, lien and capital gain are nowhere in the surface.
- **Bid field is generic.** `bid-land` has no per-acre input (`action-catalog.ts:1239-1245`); the reserve is visible (`land-desk.tsx:622-626`) but not paired with a bounded bid field and cash limit.
- **Renegotiation is a negotiation room, not a 14-day request.** The wizard shows offered/latest/agreed prices and an expires day (`lease-renewal-wizard.tsx:240-266`) but no `Request renegotiation` action with a published deadline, and it prints `tradeBlockCode` raw (`:263-267`).
- **No zone editor or tile work order.** `zoneFactors` is read-only (`water-desk.tsx:1646-1702`); there is no 1-6 stepper, acre counter or tile confirm with capacity preview.
- **No yard / shed / hopper features or crop-history tab** on any parcel surface.
- **Raw ids everywhere.** Detail panel offers `Copy id` (`land-desk.tsx:324-330`), lease button is the id (`:471`), auction `Lot` is the id (`:612`), wizard lease and negotiation rows are ids (`lease-renewal-wizard.tsx:191`, `:226`).
- **"Holdings" is not land.** `HoldingsCard` is a value-added processing-lines card (`holdings-card.tsx:257-331`), so the prompt's Holdings-panel lease card has no home today.

## Proposed UX

- **Parcel card on the farm map (reuse `farm-map.tsx` + parcel table):** show name, acres, `B - good` soil class, feature chips (`Yard`, `Shed`, `Hopper`) where published, a tenure badge `Leased` / `Owned` in words, rent or market value, mortgage balance and a soil-quality bar (`MetricGauge`, `game-ui.tsx:138`). If features are not published, use `NotPublished` (`game-ui.tsx:213`) rather than inventing them.
- **Lease calendar:** a `CalendarStrip` (`game-ui.tsx:1016`) with notice day and installment days as labelled buttons, keyboard navigable; an Inbox notice (`inbox-card.tsx:36`) fires in advance with `Renew`, `Renegotiate` and `Roll over`.
- **Lease panel / wizard:** keep `LeaseRenewalWizard` but replace ids with lease names, translate `tradeBlockCode` to plain text, and surface the 14-day request deadline and what happens on expiry (`lease-renewal-wizard.tsx:263-267`).
- **Auction board with bid:** keep the table (`land-desk.tsx:573-632`) but open a row from its parcel name, and add a bounded bid-per-acres field beside the reserve and cash, with `Bid` disabled only when a written gap is shown (`land-desk.tsx:664-667` for the disabled-reason pattern).
- **Purchase / sale quotes (one shell, `ActionDialog`, `action-dialog.tsx:115`):** a deal block with price, closing costs, down payment, mortgage payment, monthly cash effect and NAV change (`est.` where projected) before `Close`; a sale quote with market value, lien payoff, net cash, capital gain and tax line before `Sell`.
- **Zones and tile:** add a 1-6 zone stepper with a live acre counter against the field total and a disabled `Save` naming the gap; route tile work through the Water desk's drainage panel (`water-desk.tsx:1774-1910`) with a capacity preview in `mm/day`.
- **Field drawer tabs:** reuse Crop desk Soil (`crop-desk.tsx:858-1005`) and Water (`water-desk.tsx:1774-1910`) sections plus a History tab from records (`records-dialog.tsx`), so the field changes visibly after work.
- **Receipts:** every lease, purchase and sale ends with cash effect, new tenure badge and journal pointer via `ReceiptStage` (`action-dialog.tsx:1043`); `Buy`/`Sell` never close straight to the map.
- **Modes:** Guided Farm gets the parcel card, calendar and suggestions; Manual gets `More tools` -> `Land` with schema forms (`schema-form.tsx`); AI cockpit gets a land-agent trace with bid, renewal and improvement decisions (`decision-trace-panel.tsx`).

## Data and server needs

- Publish yard/shed/hopper features and a per-parcel soil-quality bar if the prompt's parcel card is to be real; today `parcelRows` has only acres, tenure, soilClass, rent and owner (`land-plan.ts:9-20`).
- Publish notice day, installment days and a renegotiation deadline as dates on the lease file (`land-plan.ts:173-205` has noticeDays and termEndDay only).
- Publish a purchase quote (price, closing costs, mortgage payment, NAV projection) and a sale quote (lien payoff, net cash, capital gain, tax) in the action preview (`action-catalog.ts:1234-1253`).
- Publish a bid-per-acre input bound and a cash limit for `bid-land`.
- Publish parcel names to replace raw ids in the parcel table, lease files, auction rows and wizard (`land-desk.tsx:323`, `:471`, `:612`).
- Publish zone acreage and a tile-capacity preview for the improvement forms (`water-desk.tsx:1819-1822`).
- Only RNG-seed keys are redacted (`src/_elysia/app/src/sessions/observation.ts:255-278`), so lease and parcel terms are safe to show.

## Accessibility

- Soil class is a letter plus a word (`B - good`); tenure is `Leased` / `Owned` in text (`land-plan.ts:117-128`).
- Money shows dollars with cents and rent as `$225.00/ac` (`lib/format.ts`).
- The lease calendar is keyboard-navigable with each date a labelled button (`game-ui.tsx:1016`).
- Tables collapse to cards at 360 px with no horizontal overflow (`components/ui/table.tsx`).
- Reduced motion keeps the map static (`hooks/use-reduced-motion.ts`).
- Keyboard path: parcel card -> field tabs -> lease card -> renegotiation or auction row -> review -> receipt, focus returning to the originating card (`action-dialog.tsx:76`, `:284`).
- Axe clean for serious/critical; 44 px bid and down-payment targets; tenure badge's accessible name says `Leased` or `Owned` exactly as shown.

## Player mental model and learnability

- **Prerequisites:** the student knows land can be rented or owned and that rent is a cost while owned land is an asset (`glossary.ts` tenure terms).
- **Likely misconception:** improving rented ground builds net worth. The parcel card must pair rent/value with tenure and the season summary must separate rent paid from improvements made.
- **First success:** read the lease, see the notice-day countdown and make one field improvement that changes the drawer.
- **Teaching order:** read parcel and lease, read calendar, make one improvement, handle notice day, decide renew / renegotiate / buy / roll.
- **Safe practice:** the first lease offers a renewal decision before any purchase is required (`lease-renewal-wizard.tsx:126-169`).

## Usability risks

- **Missing the Day 185 notice day** - prevention: calendar marking and advance Inbox alert; recovery: rollover message explains the next chance.
- **Renegotiation with no deadline in view** - prevention: request creates a visible 14-day deadline (`lease-renewal-wizard.tsx:251-254` shows expires day); recovery: expiry warning allows a new request.
- **Reading the auction as a sure purchase** - prevention: board shows reserve and whether the bid is below it (`land-desk.tsx:622-626`); recovery: the gap offers a higher bid or pass.
- **Bid or down-payment button disabled with no reason** - prevention: write the gap under the field; recovery: link to finance options or a lower bid. The current pattern is a `title` tooltip only (`land-desk.tsx:666`), which is not visible enough.
- **Purchase quote read as final** - prevention: itemize closing costs and mark NAV `est.`; recovery: receipt shows settled cash and NAV.
- **Lease dialog traps on notice day** - prevention: Escape with discard guard and `Decide later` (`action-dialog.tsx:264`); recovery: focus returns to the lease card and the notice stays in the Inbox.

## Emotional experience and pacing

- **Before:** arrival - a yard, a shed, a hopper and a landlord.
- **During:** rooted work - planting, improving, watching the field drawer change.
- **After:** the first season summary tells whether the place is paying.
- **Peak and ending:** the notice-day decision is the peak; the renewal or sale settlement in the journal is the ending.
- **Feeling to remove:** the panic of a surprise notice deadline or a hidden closing cost.

## Juice and feedback moments

- **Field improvement posts** (level 2): the soil bar moves after the lag and a journal line appears; reduced motion: instant bar; sound: none.
- **Notice-day alert** (level 1): an Inbox item with three choices (`inbox-card.tsx:36`); reduced motion: same; sound: none.
- **Purchase closes** (level 3): the tenure badge flips from `Leased` to `Owned` and NAV updates once; reduced motion: instant badge and values; sound: none.

## Open questions

- Should the first lease be cash rent only, or is crop share worth teaching on day one (`lease-renewal-wizard.tsx:18` offers only 1/3/5-year terms)?
- How much should the player be told about the auction before they can afford it (`land-desk.tsx:573-632`)?
- Is buying the starter parcel meant to be reachable in season one or a longer goal?

## Acceptance criteria

- [ ] A student can explain leased vs owned ground and where each appears in net worth.
- [ ] The lease calendar shows notice day and installments before they arrive (`game-ui.tsx:1016`).
- [ ] Missing the notice day has a visible consequence and a next step.
- [ ] A renegotiation request shows its deadline and outcome (`lease-renewal-wizard.tsx:251-254`).
- [ ] Soil, history, zones and drainage are visible and change after field work (`crop-desk.tsx:858-1005`, `water-desk.tsx:1774-1910`).
- [ ] Buy and sell quotes show all costs and post exactly once.
- [ ] Rejections are specific and non-destructive.
- [ ] No parcel id, tool name or JSON appears where a parcel name works (`land-desk.tsx:323`).
- [ ] Down payment is bounded and unit-labelled, the bid field shows the reserve beside it, and `Buy`/`Bid` are disabled only with a written reason.
- [ ] Every lease, buy and sell action ends in a receipt with cash effect and tenure badge, and projected NAV is labelled `est.` (`action-dialog.tsx:1043`).
- [ ] The lease calendar is keyboard-navigable, 360 px has no horizontal overflow, axe is clean, and a test names "missing notice day rolls the lease over with an explained next step".

## Core dependencies (out of scope)

- Parcel catalog values, lease settlement, auction reserve and neighbour bids, soil simulation, drainage and NAV formulas are engine-owned (`land-plan.ts:117-128`, `:237-250`).
- Whether a parcel can be bought at all is catalog state; the UI must not offer a purchase the catalog does not allow.
- Crop-share and flex lease settlement rules are engine rules; the wizard currently exposes only 1/3/5-year terms (`lease-renewal-wizard.tsx:18`).
- The soil-quality NAV adjustment is engine scoring.
