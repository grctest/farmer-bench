# Land-and-capital expansion farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/11-land-expansion-leasing-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Land desk publishes parcels, lease files with rent, term end and notice days, easements, an auction sheet with opening bid and reserve, related deadlines and a Guided renewal wizard (`src/_astro/src/components/game/land-desk.tsx:144-684`, `src/_astro/src/components/game/lease-renewal-wizard.tsx:61-424`). The Finance desk shows pledged lots with lien state and Pay off (`finance-desk.tsx:281-344`), and the Water desk surfaces rights, curtailment, drainage assets and a burst-pipe alert with repair action (`water-desk.tsx:600-624`). What is missing: no parcel map (only a table alternative, which is good for 360 px but not the visual anchor), no acquisition preview with fees/closing costs/cash→debt on one sheet, no NAV-bucket receipt, no payable-wall reconciliation, and no flex/crop-share settlement view. The Land desk is reached via Office → Land (`office-dialog.tsx:91-96`), not from a farmstead map card.

## What the prompt asks for

- Know standing before acting: borrowing headroom, covenant windows, payable wall, auction/lease deadlines, water and infrastructure state in one read.
- Acquire land honestly: bid at auction or buy with reserves, fees and closing costs shown; know what the acreage becomes before money moves.
- Choose tenure: compare fixed, flex, crop-share and grazing leases on rent, notice, renewal and share; know what settles automatically.
- Make the ground work: water rights, tile, repairs, and see where drainage or a burst pipe blocks field work.
- Size machinery to acres: buy/lease/hire capacity and see whether new acres get a machine and crew slot.
- Stay bankable: rent, term loans, tax, upkeep and insurance on time; see a covenant turn before remedy.
- Close the year: reconcile cash, debt, receivables, land, machinery, water and automation to NAV.
- A Land desk with parcel map, lease board, auction sheet, water card and expansion ledger; Finance desk and Workforce panel.
- Acquisition preview: price/rent, fees, closing costs, cash before→after, debt change and deadline on one sheet; in-dialog receipt with NAV buckets separated.
- Full keyboard path, no colour-only tenure/lien/covenant, units (acres, $/acre, mm, kWh, %), 360 px stack, axe-clean.

## Current UX support

Legend: yes = reachable and complete; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Land desk reached from Office | yes | n/a | no | `office-dialog.tsx:91-96,285`; `land-desk.tsx:144-684`; no farmstead tile in `farm-board.tsx:480-585` |
| Parcel map with tenure, liens, fields, water | no | n/a | no | `land-desk.tsx:371-449` is a table list; no map component; `farm-board.tsx:480-585` has no parcel tile |
| Parcel drawer with basis, liens, fields, Buy/Sell/Lease | partial | partial | no | `land-desk.tsx:316-369` record details from fields; quick actions `:656-681` are catalog verbs with `title=reason` |
| Lease board with structure, rent, notice countdown | partial | partial | no | `land-desk.tsx:454-498` lease files with rent, term end day, notice days; no structure or countdown |
| Auction sheet with reserve, bids, fees, closing cost | partial | partial | no | `land-desk.tsx:573-634` opening bid and reserve only; no fees, closing cost or post-win estimate |
| Guided lease renewal wizard | yes | n/a | n/a | `lease-renewal-wizard.tsx:61-424`, "Guided renewal" button `land-desk.tsx:236-240`; hidden walk-away note `:216` |
| Water rights, curtailment, burst pipe repair | partial | partial | no | `water-desk.tsx:223-267` rights with curtailment %; `:608-624` burst alert with repair button; `:626-689` capacity gauges |
| Credit / borrowing headroom / covenant lights | partial | partial | no | `finance-desk.tsx:830-876` NAV/collateral; `:1241-1252` lien reporting; `glossary.ts:370-376` covenant definition only |
| Pledged asset lien state and payoff | yes | partial | no | `finance-desk.tsx:281-344` table with value/receipt/payoff/lien and Pay off button |
| Machinery / contractor capacity vs acres | partial | partial | no | `work-orders-desk.tsx:151-214` crew/machine slots; `equipment-desk.tsx` fleet; no acquisition-to-capacity preview |
| Payable wall reconciliation | no | no | no | No payable-wall component; deadlines at `land-desk.tsx:636-654`, loan rows at `finance-desk.tsx:876` |
| NAV split into land/machinery/water/automation/cash/debt | partial | partial | no | `season-recap.ts:210` settled NAV row; `finance-desk.tsx:830-876` collateral; no bucketed acquisition receipt |
| In-dialog acquisition receipt | no | n/a | n/a | Generic `action-dialog.tsx:115,492`; no "View the ledger" or bucket split |
| Empty state teaching lease vs purchase | partial | n/a | no | "No parcel records reported" `land-desk.tsx:371-372`; not the prompt's teaching copy |
| Glossary for crop-share, flex lease, basis, covenant | partial | no | no | `glossary.ts:483` crop-share, `:477` fee-simple, `:497` easement, `:370` covenant; no flex-lease entry |

## Gaps

- `src/_astro/src/components/game/land-desk.tsx:371-449` — parcels are a searchable table, not a map; the table alternative is excellent for 360 px but the prompt's visual parcel map is absent.
- `src/_astro/src/components/game/land-desk.tsx:573-634` — the auction sheet shows status, opening bid and reserve only; there is no competitor bid list, fee, closing-cost estimate or post-win cost sheet.
- `src/_astro/src/components/game/land-desk.tsx:454-498` — lease files show rent, term end and notice days but not structure (fixed/flex/crop-share/grazing), share terms, renewal status or a notice-window countdown.
- `src/_astro/src/components/game/lease-renewal-wizard.tsx:61-144` — the wizard opens a generic renewal form (`confirmLabel="Open renewal form"` at `:142`); it does not preview the new rent, notice obligations or NAV effect on one sheet.
- `src/_astro/src/components/game/action-dialog.tsx:115,492` — receipts are generic; no acquisition/lease receipt with land/machinery/water/automation/cash/debt buckets or "View the ledger".
- `src/_astro/src/game/season-recap.ts:210` — NAV is one settled row; there is no bucketed reconciliation of an acquisition to NAV.
- `src/_astro/src/game/glossary.ts` — no "flex lease" entry; "crop-share" `:483` and "covenant" `:370` exist.
- `src/_astro/src/game/suggestions.ts:103-459` — no "notice window closing" or "rent due soon" card; the `deadline` card `:436-446` is generic.
- `src/_elysia/app/src/protocol.ts:2735-2839` — no typed `land` slice with a parcel map, acquisition preview or payable wall; records arrive as generic `EntityRecordView`s.
- `src/_astro/src/components/game/water-desk.tsx` — rights and burst alerts exist, but there is no explicit "curtailed right blocks irrigation tonight" gate tied to a field work order.

## Proposed UX

- **Land desk header:** keep the count badges and add a one-line standing strip — cash, debt, NAV, next three deadlines as chips, covenant status word — reusing `farm-desk.tsx:216-282` cash rows and `StatStrip`.
- **Parcel board:** keep the table as the 360 px and keyboard-friendly view (`:371-449`), and add an optional schematic plot list beside it showing owned/leased tint, field count, lien icon and water access; each row selects the existing parcel drawer. No external map library; the text table remains the accessible source of truth.
- **Parcel drawer:** group facts (tenure, basis, liens, fields, water rights, improvements) and offer Buy / Sell / Lease verbs from the catalog with `title=reason`; an over-capacity or liened action reads its reason on the button face.
- **Lease board:** upgrade each row with structure, rent or share basis, next installment, notice window countdown and renewal status; flex rows say "estimate until settlement" and show last year's settled amount.
- **Auction sheet:** add competitor bids, reserve context, fees, closing-cost estimate and post-win cash/debt effect, when published; otherwise "not published". The Guided renewal wizard can be reused as an auction-bid wizard with a Review step.
- **Acquisition preview and receipt:** one sheet with price/rent, fees, closing costs, cash before→after, debt change and the deadline it lands against; receipt splits NAV into land, machinery, water, automation, cash and debt with "View the ledger" (`action-dialog.tsx:115,492`).
- **Water and infrastructure card:** keep rights with source/volume/curtailment (`water-desk.tsx:223-267`), drainage assets and the burst-pipe alert with repair cost (`:608-624`), and add a "curtailed right blocks irrigation tonight" reason on the field work order.
- **Machinery capacity check:** on the acquisition preview, show whether the added acres get a machine and crew slot, using `work-orders-desk.tsx:151-214`; link to lease/hire capacity if short.
- **Payable wall:** one list of rent, interest, property tax and lease installments posting once, reconciled to `season-recap.ts:874` enterprise money.
- **Plan queue:** stage "which acres get inputs / which lease renews / next loan installment" in `PlanTray` (`plan-tray.tsx:15-125`).
- **Empty state:** "No parcels yet. The auction sheet lists leases and sales; a lease needs no down payment — a purchase needs cash or credit."
- **Glossary + suggestions:** add flex lease and notice-window entries; add notice-window and rent-due suggestions that open the lease board.

## Data and server needs

- Add a typed `land` slice to `DeskViews` (`protocol.ts:2735-2839`) with parcels (tenure, basis, liens, field ids, water rights, improvements), lease files (structure, rent/share, notice day, renewal), auctions (bids, reserve, fees, closing cost) and a payable wall.
- Publish an acquisition preview with cash before/after, debt change, fees, closing cost, deadline and added-acre capacity check; mark unpublished values "not published".
- Publish a bucketed NAV delta for acquisitions: land, machinery, water, automation, cash, debt; reconcile to `season-recap.ts:874`.
- Publish water-right volume, curtailment order and affected fields, plus burst-pipe repair cost and blocked fields (`water-desk.tsx:608-624` already reads a repair action).
- Publish covenant headroom and windows with the reason before remedy, rather than a definition in `glossary.ts:370`.
- Apply `redactSeeds` (`observation.ts:269-278,5474`); acres, cents, days and mm survive, seeds do not.
- No new desk is required — Land, Finance, Water and the shared action dialog are the surfaces.

## Accessibility

- Keyboard path: Office → Land → parcel/lease row → drawer → acquisition dialog → Confirm; focus trapped and restored by `use-focus-trap.ts:7-58` and `action-dialog.tsx:312-313`.
- No colour-only tenure/lien/covenant: pattern, icon and word ("Leased", "Liened", "Watch"); existing `Badge` text at `land-desk.tsx:486-488` is the base.
- Units everywhere with tabular figures: acres, $/acre, bushels, mm, kWh, % rates; `FieldList` at `land-desk.tsx:56-66` uses tabular figures.
- Parcel map has a table alternative at every width (`:371-449`); keep it as the primary accessible view.
- Reduced motion turns off map transitions and count-ups; NAV values appear final (`juice.ts:4-16`).
- 360 px: parcel drawer, auction sheet and lease board stack without horizontal overflow; bid/confirm/notice controls ≥44 px.
- Axe-clean with the Land desk and buy/lease dialogs open; button names match visible labels ("Submit bid"), not raw verbs.
- 8th-grade copy; define crop-share, flex lease, basis and covenant on first use.

## Player mental model and learnability

- **Prerequisites:** farmland can be owned or rented; rent is recurring; a loan must be serviced; water and machines are required to farm.
- **Likely misconception:** a lease's rent is its whole cost. The lease board must show rent plus share/flex terms, fees and the notice obligation; the expansion ledger is the correction (today only rent/notice badges exist at `:476-488`).
- **First success:** taking a lease and seeing the parcel's fields appear plantable — the Guided renewal wizard (`lease-renewal-wizard.tsx:61-424`) is the closest existing flow.
- **Teaching order:** one fixed lease → rent installment → notice date → second structure → water → machinery capacity → credit and covenants.
- **Safe practice:** practice mode; bids previewed and confirmed; renewal previewed with new terms; no parcel changes hands without Confirm (`action-dialog.tsx:194-198`).

## Usability risks

- **Missed notice silently renews** - prevention: countdown chip on lease row and desk header; recovery: "you are now in a new term" card with next window and renegotiation option.
- **Flex/crop-share rent read as fixed** - prevention: "estimate until settlement" and last settled amount; recovery: settlement receipt reconciles to shared price.
- **New acres assumed workable** - prevention: acquisition preview shows machine/crew capacity; recovery: link to lease or hire capacity.
- **Trust risk — NAV read as cash** - prevention: NAV labelled as value including land/machines/water, cash line separate (`finance-desk.tsx:854-876`); recovery: bucketed breakdown.
- **Credit dialog defaults to disabled product or over-limit amount** - prevention: first usable product preselected and amount clamped with headroom shown; recovery: field explains cap and next step.
- **Missing water-right volume reads as zero** - prevention: "not measured — gauge last read 3 days ago"; recovery: link to gauge or curtailment order.
- **Lien blocks sale with no visible reason** - prevention: sale button names loan and release action (pattern at `finance-desk.tsx:328-342`); recovery: lien card keeps the release path.

## Emotional experience and pacing

- **Before:** ambition and a slight knot — more acres, more obligations.
- **During:** careful attention reading a lease and closing sheet; small satisfactions as fields appear.
- **After:** relief when rent and installments clear; pride as the parcel list grows; unease when a covenant light turns.
- **Peak and ending:** winning the auction and seeing fields appear (juice 3); expansion ledger at year end — did it pay? — is the ending (juice 0).
- **Feeling to remove:** paperwork fog. One deadline list, one ledger.

## Juice and feedback moments

- **Parcel acquired** (level 3): outline draws the new parcel and fields settle into place; reduced motion: static outline and field list; sound: quiet stamp, opt-in.
- **Lease renewed** (level 3): row stamps "Renewed" and term timeline extends; reduced motion: static stamp; sound: warm chime, opt-in.
- **Notice deadline approaching** (level 2): calm amber chip with days left and action; reduced motion: static chip; sound: one low note, opt-in.
- **Covenant back within limits** (level 2): status light returns to clear with headroom; reduced motion: static value; sound: none.
- **Payment posted** (level 1): cash and debt rows update together; reduced motion: final values; sound: soft ledger click, opt-in.
- Decision surfaces (acquisition Review) stay at level 1 (`juice.ts:11-15`).

## Open questions

- Is parcel map or lease board the better home screen for a student who owns nothing yet? Today the lease board exists but the map does not.
- How much of the flex-rent trigger formula should be visible before first settlement — rule or settled result?
- Should the auction have a visible competitor personality, or stay an abstract reserve and bid?
- Should covenant headroom be a light, a number or both? `glossary.ts:370` defines it but no UI publishes it.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Lease row shows structure, rent/share basis, next installment and notice days remaining.
- [ ] Auction preview shows reserve context, bids, fees and closing costs before bid.
- [ ] Acquired/leased acres materialize as plantable fields with visible ids and no duplicate parcel.
- [ ] Liened parcel cannot be sold from UI; block names loan and release action.
- [ ] Water rights show source, volume and curtailment; curtailed right blocks irrigation with reason.
- [ ] Burst pipe visible with repair cost and blocked fields.
- [ ] Rent, interest, tax and installments appear once on payable wall and match ledger.
- [ ] NAV after acquisition separates land, machinery, water, automation, cash and debt.
- [ ] No tool name, JSON or internal loan id; lien reads "First Ag — loan L-12".
- [ ] Every number bounded and unit-labelled: bid within cash+headroom, acres, $/acre, mm, kWh, %; defaults supplied.
- [ ] Deal visible before commitment; acquisition ends in in-dialog receipt with NAV buckets; axe clean; 360 px no overflow.
- [ ] A test names the notice-window countdown and the lien block.

## Core dependencies (out of scope)

- Auction reserves, competitor bids, closing costs, capital gain, lease rent formulas and notice/renewal dates are engine rules; the UI displays them (`land-desk.tsx:573-634`).
- Underwriting, rates, caps, disbursement timing, interest, covenant tests and remedies are engine authority.
- Water volume/flow, tile drainage, burst-pipe outcomes, repair costs and Night failures are engine state (`water-desk.tsx:608-624`).
- Machine prices, contractor capacity, automation service and power draw are catalog/engine truth.
- Any value the engine does not publish (e.g. a market appraisal beyond engine NAV) keeps an honest unavailable state.
- The parcel map, payable wall and bucketed NAV receipt require new server projections before they can be built; they are not designed around with UI estimates.
