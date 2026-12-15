# Land-and-capital expansion farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/11-land-expansion-leasing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk already has a parcel board, lease files, an auction table and a guided renewal wizard, and Finance covers credit, collateral, covenants and NAV buckets, but there is no parcel map, no lease structure board, no expansion ledger, no acquisition deal sheet with NAV effect, and the water and machinery consequences of new acres are not joined to the land decision.

## What the prompt asks for

- One read of standing before acting: borrowing headroom, covenant windows, the payable wall, auction and lease deadlines, water and infrastructure state.
- Honest acquisition: auction bid or parcel purchase with engine reserves, fees and closing costs shown, and what the acreage becomes (fields, ids, liens) before money moves.
- Tenure choice: compare fixed, flex, crop-share and grazing leases on rent, notice, renewal and share, including what settles automatically.
- Productive ground: secure water rights, install tile, keep pumps and infrastructure repaired, and see where drainage or a burst pipe blocks field work.
- Machinery sized to the acres: buy, lease or hire capacity and see whether new acres get a machine and a crew slot.
- Bankability: service rent, term loans, property tax, upkeep and insurance, and see a covenant turn before it becomes a remedy.
- A year-end close that reconciles cash, debt, receivables, land, machinery, water and automation to NAV and says whether expansion paid.
- Acquisition preview with price or rent, fees, closing costs, cash before -> after, debt change, the deadline it lands against, and flex/share rent labelled "estimate until settlement".
- An in-dialog receipt with the parcel or lease card, the disbursement or rent schedule, and NAV split into land, machinery, water, automation, cash and debt.
- Warnings for rent due, notice closing, covenant near breach, curtailment, burst pipe and short machine capacity; never hide that rent is an installment, a flex rent is an estimate, or which lien blocks a sale.
- A liened parcel cannot be sold from the UI, and the block names the loan and the release action.
- Every rejection in the journal with the next valid action and preserved inputs.
- Accessibility: keyboard path, no colour-only tenure/lien/covenant, units, a table alternative for the map, reduced motion, 8th-grade explanations of crop-share, flex lease, basis and covenant.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing header: acres, cash, debt, NAV, deadlines | partial | no | no | `land-desk.tsx:229-251` shows parcels, acres, leased/owned and lease obligations only; cash, debt and NAV live on Finance (`finance-desk.tsx:1043-1083`) |
| Parcel map and drawer | no | no | no | Parcels are a table (`land-desk.tsx:366-450`); no map or tenure tint |
| Parcel drawer with liens, fields, water, verbs | partial | partial | no | Record details (`land-desk.tsx:309-363`) plus obligations; Buy/Sell/Lease are generic quick actions (`:654-679`) |
| Lease board: structure, rent/share, next installment, notice countdown, renewal | partial | partial | no | `leaseFiles` keeps acres, rent, term end, notice days and obligations only (`land-plan.ts:171-204`); rows render at `land-desk.tsx:452-496`; renewal wizard at `lease-renewal-wizard.tsx:128-280` |
| Flex/crop-share trigger and last settlement | no | no | no | No structure or settlement field in `LeaseFile` (`land-plan.ts:19-27`) or `leasePlan` (`lease-plan.ts:217-286`) |
| Auction sheet: reserve, current bid, competitors, closing window, fees, closing cost | partial | partial | no | Table shows opening bid and reserve only (`land-desk.tsx:571-632`, `land-plan.ts:235-259`); `get_land_auctions` publishes lots and windows (`land-auctions.ts:132-180`) |
| Credit, headroom, covenant state | partial | partial | no | Credit line (`finance-desk.tsx:1043-1083`), lender shelf (`:191-280`), borrowing base (`:1130-1185`), covenants (`:1815`); `covenantRows` (`finance-plan.ts:320`) |
| NAV with buckets | partial | partial | no | `navBreakdown` renders on Finance (`finance-desk.tsx:754`, `finance-plan.ts:441`), not in an acquisition receipt |
| Water rights, curtailment, tile, burst pipe | partial | partial | no | Water desk rights (`water-desk.tsx:915-991`), capacity (`:620-710`), tile/infrastructure (`:1815-1885`); no link from Land |
| Machinery capacity against acres | no | partial | no | Workforce panel is crew only (`workforce-panel.tsx:44-174`); machines are on the Equipment desk, never compared to acres |
| Expansion ledger | no | no | no | No ledger of acquisitions and lease payments with NAV effect in `land-desk.tsx` |
| Lien block on sale | partial | partial | no | `release_lien` and `pay_off_lien` cards exist (`action-catalog.ts:1366-1390`); the Land table shows no lien marker |
| Payable wall | partial | partial | no | Lease obligations list (`land-desk.tsx:634-652`) and Finance calendar; no single wall on the Land desk |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic records, forms or a fragment; no = nothing in the dashboard.

## Gaps

- The Land desk is a record browser, not a decision surface: there is no parcel map, no tenure tint and no field/water/improvement join in the drawer (`land-desk.tsx:309-363`).
- Lease rows flatten tenure to id, acres, rent, term and notice; the flex/crop-share trigger, share settlement and renewal status the engine holds are never read (`land-plan.ts:171-204`).
- No notice countdown on the lease row itself - only a mixed deadline list that also carries unrelated land deadlines (`land-desk.tsx:634-652`).
- No auction sheet: current bid, competitor bids, closing window, fees and post-win closing cost are absent even though the tool returns the lots and windows (`land-auctions.ts:132-180`).
- No acquisition deal sheet or NAV-bucketed receipt inside the Land desk; the player is sent to a generic action dialog, then to Finance for NAV.
- No expansion ledger: the season's acquisitions and rent payments are not reconciled anywhere as "did it pay?".
- Credit, covenants and the payable wall are separated from the land decision across two desks, so the standing read the prompt asks for takes three screens.
- Water curtailment and burst pipes are visible on the Water desk but never linked from the parcel or lease they affect (`water-desk.tsx:915-991`, `:1815-1885`).
- Machine and crew capacity is never matched to added acres; the workforce panel lists people, not capacity per acre (`workforce-panel.tsx:44-174`).
- The parcel table has no lien marker, so a sale refusal is the first time the player learns about the lien.

## Proposed UX

- **Land desk header**: owned acres, leased acres, cash, debt, NAV, the next three deadlines as chips, and a covenant status light. Each chip opens the relevant panel or action; nothing else is added above the fold.
- **Parcel map** (diegetic, left) with a text table alternative: parcels tinted owned or leased, a lien icon and a water dot; selecting one opens a drawer.
- **Parcel drawer**: tenure, basis, liens (with lender and loan), fields and ids, water rights, improvements, and Buy/Sell/Lease verbs. A liened sale button is disabled with "First Ag - loan L-12: release the lien first".
- **Lease board**: one row per lease with structure, rent or share basis, next installment, notice window as a countdown chip, and renewal status. Flex leases state the trigger in one sentence; crop-share rows show the last settlement.
- **Auction sheet**: parcel, reserve as context, current bid, competitors (when published), closing window, fees, and the post-win closing cost estimate. A bid is bounded by cash plus headroom.
- **Acquisition deal sheet** in-dialog: price or rent, fees, closing costs, cash before -> after, debt change, the deadline it lands against, and NAV split into land, machinery, water, automation, cash and debt. Flex or share rent is labelled "estimate until settlement".
- **Water card link** on the parcel and lease: curtailment percentage, burst-pipe alert and repair cost, with the fields it blocks.
- **Machinery fit line** on the acquisition preview: "added 120 ac; combine capacity covers 80 ac; hire or lease 40 ac" with a link to the contractor wizard.
- **Expansion ledger**: every acquisition and lease payment this season, with its NAV effect and a season total.
- **Guided renewal** stays the front door; extend it to show structure and notice, not just term.
- **Progressive disclosure**: header, then map/drawer, then lease board, then auction, then ledger - one drawer open at a time.

## Data and server needs

- A `land` desk slice in `TurnContext`: parcels, leases, auctions, water links, expansion ledger rows and NAV buckets, instead of making `land-desk.tsx` rebuild them from records.
- Lease rows must carry structure, trigger condition, share basis, last settlement, next installment day and notice-window days; the engine already owns these (`leases.ts:398`, `:1979`).
- The acquisition preview needs engine-computed price, fees, closing costs, cash/debt delta and NAV buckets; `buy_land` (`leases.ts:788`) and `sell_land` (`:1062`) are the authority.
- The auction view needs current bid, competitor bids, opens/closes window, fees and closing estimate from `get_land_auctions` (`land-auctions.ts:132-180`) and `bid_on_land_auction` (`:306`).
- Cross-link `buy_water_right` (`water.ts:316`) and the water-right curtailment fields into the parcel row.
- Expose machine/crew capacity per acre from the engine so the fit line is not a client guess; the contractor capacity is already in the contractor desk.
- Expose covenant status and days-to-check from `covenantRows` (`finance-plan.ts:320`) on the Land header.

## Accessibility

- Keyboard path: Land desk -> parcel or lease row -> drawer -> dialog -> confirm; focus is trapped in the dialog and restored to the row on close.
- Tenure, lien and covenant states are words plus icons, never colour alone ("Leased", "Liened", "Watch").
- Units everywhere: acres, $/acre, bushels, mm, kWh and % rates, with tabular figures.
- The parcel map has a table alternative at every width; the lease board sorts by deadline.
- Reduced motion removes map transitions and count-ups; NAV values appear final.
- At 360 px the parcel drawer, auction sheet and lease board stack without horizontal overflow; bid, confirm and notice controls are 44 px.
- Axe: Tenure and covenant states are text, and button names match their visible labels ("Submit bid").

## Player mental model and learnability

- **Prerequisites:** farmland can be owned or rented; rent is recurring; a loan must be serviced; water and machines are needed to farm.
- **Likely misconception:** that a lease's rent is its whole cost. The board must show rent plus share or flex terms, fees and the notice obligation, and the ledger is the correction.
- **First success:** taking a lease and seeing the parcel's fields become plantable.
- **Teaching order:** one fixed lease, then installment, then notice date, then a second structure, then water, then machinery, then credit and covenants.
- **Safe practice:** practice mode; a bid is previewed and confirmed; a renewal is previewed with new terms; no parcel changes hand without a confirmation.

## Usability risks

- **A missed notice silently renews the lease** - prevention: a countdown chip on the row and in the header; recovery: a "you are now in a new term" card with the next window and a renegotiation option.
- **Flex or crop-share rent is read as fixed cost** - prevention: "estimate until settlement" plus last year's settled amount; recovery: the settlement receipt reconciles to the shared price.
- **New acres are assumed to be workable** - prevention: the preview shows machine and crew capacity for the added acres; recovery: a link to lease or hire capacity.
- **NAV is read as cash** - prevention: NAV is labelled as including land, machines and water, with cash on its own line; recovery: the bucket breakdown.
- **Trust risk: the credit dialog defaults to a disabled product or an over-limit amount** - prevention: the first usable product is preselected and the amount is clamped with headroom shown; recovery: the field explains the cap and the next step.
- **A missing water volume reads as zero** - prevention: "not measured - gauge last read 3 days ago"; recovery: a link to the gauge or curtailment order.

## Emotional experience and pacing

- **Before:** ambition and a slight knot - more acres, more obligations.
- **During:** careful attention while reading a lease and a closing sheet, with small satisfactions as fields appear.
- **After:** relief when rent and installments clear; pride as the map grows; unease when a covenant light turns.
- **Peak and ending:** the auction win with fields appearing is the peak; the expansion ledger at year end - did it pay? - is the ending. Remove paperwork fog with one deadline list and one ledger.

## Juice and feedback moments

- **Parcel acquired** (level 3): the map outline draws the new parcel and its fields settle; reduced motion: static outline and field list; sound: a quiet stamp, opt-in.
- **Lease renewed** (level 3): the row stamps "Renewed" and the term timeline extends; reduced motion: static stamp; sound: one warm chime, opt-in.
- **Notice deadline approaching** (level 2): a calm amber chip with days left and the action; reduced motion: static chip; sound: one low note, opt-in.
- **Covenant back within limits** (level 2): the status light returns to clear with the headroom number; reduced motion: static value; sound: none.
- **Payment posted** (level 1): the cash and debt rows update together; reduced motion: final values; sound: a soft ledger click, opt-in.

## Open questions

- Is the parcel map or the lease board the better home screen for a student who owns nothing yet?
- How much of the flex-rent trigger formula should be visible before the first settlement - the rule, or only the settled result?
- Should the auction show a competitor personality, or stay an abstract reserve and bid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A lease row shows structure, rent or share basis, next installment and notice window with days remaining.
- [ ] An auction preview shows reserve context, competitor bids, fees and closing costs before a bid is confirmed.
- [ ] Acquired or leased acres materialize as plantable fields with visible ids, and no parcel is listed twice.
- [ ] A liened parcel cannot be sold from the UI, and the block names the loan and the release action.
- [ ] Water rights show source, volume left and curtailment, and a curtailed right blocks irrigation with a reason.
- [ ] A burst pipe or failed asset is visible with repair cost and the fields it blocks.
- [ ] Rent, interest, property tax and lease installments appear once on the payable wall and match the ledger.
- [ ] NAV after an acquisition separates land, machinery, water, automation, cash and debt.
- [ ] No tool name, JSON or internal loan id on the desk; a lien reads "First Ag - loan L-12".
- [ ] Every number is bounded and unit-labelled: bid within cash plus headroom, acres, $/acre, mm, kWh and %, with term and installment defaults.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the notice-window countdown and the lien block.

## Core dependencies (out of scope)

- Auction reserves, competitor bids, closing costs, capital gain, lease rent formulas (fixed, flex, crop-share, grazing) and notice/renewal dates are engine rules; the UI displays them.
- Underwriting, rates, caps, disbursement timing, interest, covenant tests and remedies are engine authority.
- Water-right volume and flow, tile drainage effects, burst-pipe outcomes, infrastructure repair costs and Night failures are engine state.
- Machine prices, contractor capacity, automation service and power draw are catalog and engine truth.
- Any value the engine does not publish (for example a market appraisal beyond engine NAV) keeps an honest unavailable state instead of a UI estimate.
