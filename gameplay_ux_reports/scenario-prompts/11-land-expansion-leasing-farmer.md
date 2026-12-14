# Land-and-capital expansion - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/11-land-expansion-leasing-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk already shows parcels, lease files, easements and auction lots, a guided renewal wizard previews lease terms, and the Finance and Water desks hold credit, covenant and water-right panels; but there is no parcel map, no single standing header, no expansion ledger, and most acquisition verbs exist only as specialist tool rows.

## What the prompt asks for

- One read of your standing: borrowing headroom, covenant windows, the payable wall, auction and lease deadlines, water and infrastructure state.
- Honest acquisition: bid at auction or buy a parcel with reserves, fees and closing costs shown, and the resulting fields, ids and liens previewed before money moves.
- Tenure comparison: fixed, flex, crop-share and grazing leases on rent, notice, renewal and share, with what settles automatically versus what you must schedule.
- Working ground: water rights secured, tile installed, pumps and infrastructure repaired, and drainage or burst-pipe blocks visible against field work.
- Machinery sized to acres: buy, lease or hire capacity and see whether new acres get a machine and crew slot.
- Bankability: service rent, term loans, property tax, upkeep and insurance on time, and see a covenant turn before a remedy.
- Year close: reconcile cash, debt, receivables, land, machinery, water and automation to NAV, and know whether the expansion paid.
- A Land desk with a parcel map, lease board, auction sheet, water card and expansion ledger; Finance desk for credit; Workforce panel for machinery and contractor capacity.
- Manual: land, finance, machinery and infrastructure tool groups with parcel/lease/machine pickers.
- AI cockpit: a job view per call (bid, lease, credit request, tile install) with state deltas and rejected calls with codes.
- Warnings for rent due, notice window, covenant near breach, curtailed water, burst pipe, capacity short; never hide that rent is an installment, that flex rent is an estimate, or which lien blocks a sale.
- Progression from one fixed lease to auctions, multiple parcels, machinery leasing, automation and a full lender relationship.
- Accessibility: keyboard path through the drawer and dialog, no color-only tenure/lien/covenant, units everywhere, a table alternative to the map, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Standing header with next deadlines and covenant light | partial | partial | partial | `land-desk.tsx:240-249` shows parcels, acres, leased/owned and obligation count; credit at `finance-desk.tsx:538-578`, covenants at `finance-desk.tsx:1248-1300` |
| Parcel map with tenure, liens, water access | no | no | no | `land-desk.tsx:263-442` is list plus tables; `farm-board.tsx:157-181` maps fields only, not parcels |
| Parcel drawer with fields/ids, liens, verbs | partial | partial | partial | `land-desk.tsx:309-363` record details and hints (`:91-114`); verbs live only in Quick actions (`:646-671`) |
| Lease board: structure, rent/share, installment, notice countdown, renewal | partial | partial | partial | `land-desk.tsx:444-488` shows id, acres, rent, term end, notice days, obligations; no structure or countdown; `lease-plan.ts:121-190` warnings only inside the wizard |
| Auction sheet with competitors, closing window, fees, closing estimate | partial | partial | partial | `land-desk.tsx:563-624` shows parcel, status, opening bid, reserve only |
| Water card: rights, volume left, flow, curtailment, burst pipe | partial | partial | partial | `water-desk.tsx:189-233` rights lines, `:360-361` renewals, `:462-479` burst-pipe alert; curtailment is record-dependent |
| Workforce panel: machines, contractor slots, automation | partial | partial | partial | `workforce-panel.tsx:36-146` is crew only; machines in `equipment-desk.tsx`, bookings in `contractor-desk.tsx` |
| Expansion ledger with NAV effect per acquisition | no | no | no | No ledger; NAV buckets only at `finance-desk.tsx:255-283` |
| Acquisition preview: price, fees, closing, cash/debt/NAV effect | partial | partial | partial | Generic preview `action-dialog.tsx:249-350`; no land-specific closing-cost preview |
| Lease acquisition / notice / terminate / crop-share verbs | partial | partial | no | Only renewal is guided (`lease-renewal-wizard.tsx:44-72`); `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share` are unmapped (`leases.ts:398,1604,1979,2046`) |
| Buy a parcel | no | partial | no | `buy_land` (`leases.ts:788`) is not in `action-catalog.ts`; only `sell-land` (`:829-834`) and `bid-land` (`:836-841`) |
| Request credit / release lien | partial | partial | no | `pledge` mapped (`action-catalog.ts:929-934`); `request_credit` (`finance-credit.ts:173`) and `release_lien` (`:895`) unmapped |
| Machinery buy / lease | partial | partial | no | `buy-machine` mapped (`action-catalog.ts:411-416`); `lease_machine` (`machinery.ts:1689`) unmapped |
| Guided empty state with a next step | partial | no | no | Table-level "No parcel records reported." `land-desk.tsx:370` |
| Warnings: rent due, notice, covenant, water, burst, capacity | partial | partial | partial | Lease warnings `lease-plan.ts:161-189`; burst `water-desk.tsx:462-479`; covenants `finance-desk.tsx:1248-1300`; no capacity warning |
| NAV split by land, machine, water, automation, cash, debt | partial | partial | partial | `finance-plan.ts:358-441` buckets, rendered `finance-desk.tsx:775-790`; not linked to an acquisition |
| Rejected call with code and next action | yes | yes | partial | `outcome-banner.tsx` classification; codes explained in `language.ts:3-38` |

Legend: yes = a dedicated, complete surface exists; partial = the capability exists but only through generic forms, records or a fragment; no = nothing in the dashboard.

## Gaps

- The Land desk header (`land-desk.tsx:229-251`) counts obligations but does not list the next three deadlines or a covenant status light; those live three desks away in Finance (`finance-desk.tsx:1248-1300`) and in the journal.
- No parcel map. `map-layout.ts:103` lays out fields for `farm-board.tsx:157-181`; parcels, liens and water access have no spatial view or list-equivalent drawer.
- The lease file row (`land-desk.tsx:444-488`) omits the lease structure (fixed/flex/share/grazing), the next installment, a notice countdown and renewal status; `leaseFiles` (`land-plan.ts:167-198`) only extracts acres, rent, term end and notice days.
- No auction sheet beyond opening bid and reserve: no current bid, competitors, closing window, fees or post-win closing estimate (`land-desk.tsx:563-624`, `auctionRows` `land-plan.ts:231-255`).
- No expansion ledger and no acquisition-to-NAV trail; the NAV buckets are a separate Finance panel (`finance-desk.tsx:775-790`).
- `buy_land`, `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `get_lease_status`, `request_rent_renegotiation`, `request_credit`, `lease_machine` and `get_lease_status` are all specialist rows (`action-catalog.ts:1250-1264`), so Guided Farm has no verbs for them.
- No lien block on the parcel sale path: a liened parcel is not visually refused before the generic form opens.
- Flex rent is not labelled "estimate until settlement" anywhere; crop-share rows show no last settlement.
- No machine/crew capacity preview when acres are added; `workforce-panel.tsx` has no machinery rows at all.
- Curtailment does not visibly block irrigation: `irrigation-pass-wizard.tsx:181-200` reads a right limit but has no curtailment state from the water desk.
- Empty state does not teach: it says a table is empty instead of "a lease needs no down payment - a purchase needs cash or credit".

## Proposed UX

- **Land desk header**: a standing strip with three deadline chips (next rent, notice window, auction close), a covenant light (`Clear`, `Watch`, `Breach`) with the headroom number, and a cash/debt/NAV line; every chip deep-links to its desk.
- **Parcel map**: a simple SVG block map of parcels tinted owned/leased, with a lien icon, a water-access dot and a field count; a "List view" toggle repeats the same data as a table (existing `Parcels` table is the base).
- **Parcel drawer**: tenure, basis, liens with lender and loan id, attached fields and ids, water rights, improvements, and `Buy`, `Sell`, `Lease`, `Give notice` verbs; `Sell` is disabled with `Liened by <loan> - release first` when blocked.
- **Lease board**: one row per lease with a structure chip (`Fixed`, `Flex`, `Crop share`, `Grazing`), rent or share basis, next installment, a notice-window countdown chip, renewal status, and a "last settled" figure for share/flex leases.
- **Auction sheet**: parcel, reserve context, current bid, competitor count, closing day/time, fees, and a closing-cost estimate; a bid button opens the preview with `Price + fees + closing = cash effect`.
- **Expansion ledger**: every acquisition and lease payment this season with `Cash`, `Debt`, `NAV effect` columns and a season total; the year-end line answers "did the expansion pay?".
- **Capacity check in the acquisition preview**: added acres versus machine hours and crew slots, with `Short by 2 crew-days - book a contractor` as a link.
- **Water card**: rights with source, volume left, flow and a curtailment badge that says `Curtailed - irrigation blocked`; a burst-pipe alert with the repair cost and blocked fields.
- Primary flow: Land -> deadline chip -> parcel -> drawer -> Lease -> structure -> preview (rent schedule, notice dates, fees) -> confirm -> lease row with countdown -> Finance covenant light stays clear.

## Data and server needs

- A typed `LandDeskView` in `protocol.ts` (DeskViews at `:931-962`): `parcels[] {id, acres, tenure, rentCentsPerAcre, owner, lienIds[], fieldIds[], waterRightIds[], expiresDay}`, `leases[] {id, parcelId, structure, rentCents, shareBasis, nextInstallmentDay, noticeDays, noticeDeadlineDay, renewalStatus, lastSettledCents}`, `auctions[] {id, parcelId, reserveCents, currentBidCents, competitors, closesDay, feesCents, closingEstimateCents}`, `deadlines[]`, `covenant {status, headroomCents}`, `expansionLedger[] {kind, amountCents, navDeltaCents, day}`.
- Map `buy_land`, `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `get_lease_status`, `request_rent_renegotiation`, `request_credit`, `release_lien` and `lease_machine` into `action-catalog.ts` with field/parcel/machine targets.
- `PreviewResult.details` for a purchase or lease must carry price or rent, fees, closing costs, cash and debt effect, and the deadline it lands against.
- Reuse `get_lease_status` (`leases.ts:1912-1978`) for the lease row rather than re-deriving notice dates.
- NAV reconciliation should reuse `navBreakdown` (`finance-plan.ts:441`) and attribute each ledger row to a bucket.
- Honest unavailable state when the engine publishes no appraisal beyond NAV.

## Accessibility

- Keyboard: Land tab -> table row button -> drawer -> action dialog -> confirm; focus trapped in the dialog (`action-dialog.tsx:64`) and restored to the invoking row.
- No color-only tenure, lien or covenant state: text badge plus icon plus word (`Leased`, `Liened`, `Watch`).
- Units everywhere: acres, $/acre, bu, mm, kWh, % rates, with `tabular-nums`.
- The parcel map has a table alternative; the lease board sorts by deadline.
- Reduced motion turns off map transitions and count-ups; NAV values appear final.
- 8th-grade copy; crop-share, flex lease, basis, covenant and easement are defined in `glossary.ts:354-373` or added.

## Player mental model and learnability

- **Prerequisites:** farmland can be owned or rented, rent is recurring, a loan must be serviced, and water and machines are required to farm.
- **Likely misconception:** that a lease's rent is its whole cost. The lease board must show rent plus share or flex terms, fees and the notice obligation; the expansion ledger is the correction.
- **First success:** taking a lease and seeing the parcel's fields listed as plantable.
- **Teaching order:** one fixed lease -> rent installment -> notice date -> a second structure (flex or share) -> water -> machinery capacity -> credit and covenants.
- **Safe practice:** practice mode; a bid and a lease renewal are previewed before confirmation, and no parcel changes hand without a confirm.

## Usability risks

- **A missed notice silently renews the lease** - prevention: the notice countdown chip sits on the lease row and the desk header; recovery: a "you are now in a new term" card with the next window and a renegotiation verb.
- **Flex or crop-share rent is read as fixed cost** - prevention: the row labels it `estimate until settlement` and shows last year's settled amount; recovery: the settlement receipt reconciles to the shared price.
- **New acres are assumed workable** - prevention: the acquisition preview shows machine and crew capacity for the added acres; recovery: a link to lease or hire capacity.
- **Trust risk: NAV is read as cash** - prevention: NAV is labelled as value including land, machines and water, with the cash line separate; recovery: the bucket breakdown shows each part.

## Emotional experience and pacing

- **Before:** ambition and a slight knot - more acres, more obligations.
- **During:** the careful attention of reading a lease and a closing sheet; small satisfactions as fields appear.
- **After:** relief when rent and installments clear; pride when the parcel map grows; unease when a covenant light turns.
- **Peak and ending:** winning the auction and seeing the fields appear is the peak; the expansion ledger at year end - did it pay? - is the ending. Remove the feeling of paperwork fog: one deadline list, one ledger.

## Juice and feedback moments

- **Parcel acquired** (level 3): the map outline draws the new parcel and its fields settle into place; reduced motion: static outline and field list; sound: a quiet stamp, opt-in.
- **Lease renewed** (level 3): the lease row stamps "Renewed" and the term timeline extends; reduced motion: static stamp; sound: one warm chime, opt-in.
- **Notice deadline approaching** (level 2): a calm amber chip with days left and the action; reduced motion: static chip; sound: one low note, opt-in.
- **Covenant back within limits** (level 2): the status light returns to clear with the headroom number; reduced motion: static value; sound: none.
- **Payment posted** (level 1): cash and debt rows update together; reduced motion: final values; sound: a soft ledger click, opt-in.

## Open questions

- Is the parcel map or the lease board the better home screen for a student who owns nothing yet?
- How much of the flex-rent trigger formula should be visible before the first settlement - the rule, or just the settled result?
- Should the auction have a visible competitor personality, or stay an abstract reserve and bid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A lease row shows structure, rent or share basis, next installment and notice window with days remaining.
- [ ] An auction preview shows reserve context, competitor bids, fees and closing costs before a bid is confirmed.
- [ ] Acquired or leased acres materialize as plantable fields with visible ids, and no parcel is listed twice.
- [ ] A liened parcel cannot be sold from the UI, and the block names the loan and the release action.
- [ ] Water rights show source, volume left and curtailment, and a curtailed right blocks irrigation with a reason.
- [ ] A burst pipe or failed infrastructure asset is visible with repair cost and the fields it blocks.
- [ ] Rent, interest, property tax and lease installments appear once on the payable wall and match the ledger.
- [ ] NAV after an acquisition separates land, machinery, water, automation, cash and debt.

## Core dependencies (out of scope)

- Auction reserves, competitor bids, closing costs, capital gain, lease rent formulas (fixed, flex, crop-share, grazing) and notice/renewal dates are engine rules; the UI displays them.
- Underwriting, rates, caps, disbursement timing, interest, covenant tests and remedies are engine authority.
- Water right volume and flow, tile drainage effects, burst-pipe outcomes, infrastructure repair costs and Night failures are engine state.
- Machine prices, contractor capacity, automation service and power draw are catalog/engine truth.
- Any value the engine does not publish (for example a market appraisal of a parcel beyond engine NAV) keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; workspace tabs; ~75 code sentences.
- **Still open:**
  - The Land desk header (`land-desk.tsx:229-251`) counts obligations but does not list the next three deadlines or a covenant status light; those live three desks away in Finance (`finance-desk.tsx:1248-1300`) and in the journal.
  - No parcel map. `map-layout.ts:103` lays out fields for `farm-board.tsx:157-181`; parcels, liens and water access have no spatial view or list-equivalent drawer.
  - The lease file row (`land-desk.tsx:444-488`) omits the lease structure (fixed/flex/share/grazing), the next installment, a notice countdown and renewal status; `leaseFiles` (`land-plan.ts:167-198`) only extracts acres, rent, term end and notice days.
  - No auction sheet beyond opening bid and reserve: no current bid, competitors, closing window, fees or post-win closing estimate (`land-desk.tsx:563-624`, `auctionRows` `land-plan.ts:231-255`).
  - No expansion ledger and no acquisition-to-NAV trail; the NAV buckets are a separate Finance panel (`finance-desk.tsx:775-790`).
  - `buy_land`, `create_lease`, `give_lease_notice`, `terminate_lease`, `settle_crop_share`, `get_lease_status`, `request_rent_renegotiation`, `request_credit`, `lease_machine` and `get_lease_status` are all specialist rows (`action-catalog.ts:1250-1264`), so Guided Farm has no verbs for them.
  - No lien block on the parcel sale path: a liened parcel is not visually refused before the generic form opens.
  - Flex rent is not labelled "estimate until settlement" anywhere; crop-share rows show no last settlement.
  - No machine/crew capacity preview when acres are added; `workforce-panel.tsx` has no machinery rows at all.
  - Curtailment does not visibly block irrigation: `irrigation-pass-wizard.tsx:181-200` reads a right limit but has no curtailment state from the water desk.
  - Empty state does not teach: it says a table is empty instead of "a lease needs no down payment - a purchase needs cash or credit".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
