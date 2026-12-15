# Pure tenant farmer (lease-only, zero owned acres) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/20-pure-tenant-farmer.md`. Focus: the Guided Farm experience of farming entirely on leased ground over a full season.

## Player fantasy

Everything you farm belongs to someone else - and you are still a farmer. Your skill is in the terms: the rent you can carry, the notice date you never miss, the share you settle honestly, the acres you keep next year. You want to feel that tenancy is a real strategy with its own ledger, not a lesser version of ownership.

## Goals

- **Start honestly as a tenant:** see the opening state, what is owned (nothing), what is leased, and how to add acreage without buying any.
- **Lease well:** compare fixed, flex, crop-share and grazing terms on rent, share, term and notice, and know which settles automatically and which you must schedule.
- **Farm the leased acres normally:** inputs, planting, irrigation, harvest and work orders behave the same as on owned ground - no hidden owned-land assumption should block you.
- **Pay and settle rent:** every installment visible on the payable wall, crop-share settled with the shared price, flex rent estimated until it settles.
- **Keep the tenure alive:** notice windows, renewal, renegotiation and clean exit with fields and parcels released consistently.
- **Comply and get paid:** acreage reports that match planted history, grants and program payment settlement.
- **Prove the year:** a recap that reconciles rent, inputs, labor, sales and tenant NAV - leased land valued as possession, never as owned equity.

## Where it appears

- **Guided Farm:** the Land desk with a "Tenancy" header (leased acres, owned acres = 0, rent due, notice countdown), the lease board, the crop desk for the leased fields, the Finance desk for rent and NAV, and the acres checklist; journal and inbox for rent and notice events.
- **Manual:** the leases, land, finance and crop tool groups with parcel/lease pickers - brief here.
- **AI cockpit:** a job view of lease, field and rent calls with their deltas and rejection codes - brief here.

## Core loop

1. **Notice** the tenancy header: rent due in N days, a notice window closing, a field from the leased parcel ready to plant, and the remaining-rent liability.
2. **Choose** one move: take another lease, plant a leased field, schedule a share settlement, give notice, renegotiate.
3. **Confirm** after a preview naming rent, share, term, notice date and cash effect.
4. **See** the result: a lease row, a new field on the map, a rent installment cleared, a share settlement posted.
5. **Plan** next year: renew or exit, and how much acreage the season's margin can carry - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the opening | Land desk > Tenancy | - | Shows owned = 0, current leases, remaining rent, NAV buckets |
| Take a lease | Land desk > Leases > New | Parcel, structure, term | Creates the lease and materializes plantable fields |
| Lease pasture | Land desk > Leases > Grazing | Parcel, head or acres | Creates a grazing lease with its rent basis |
| Plant a leased field | Crop desk | Field, crop, seed | Normal planting on lease-held ground |
| Irrigate | Crop desk > Irrigate | Field, amount | Uses attached water rights or lease water |
| Harvest | Crop desk > Harvest | Field, machine | Normal harvest; no ownership gate |
| Settle a crop share | Land desk > Leases > Settle | Lease, price context | Posts the landlord/tenant split |
| Give notice | Land desk > Leases > Notice | Lease | Records notice before the window closes |
| Terminate | Land desk > Leases > End | Lease | Ends possession; fields and parcel release |
| Renegotiate rent | Land desk > Leases > Renegotiate | Lease, proposal | Updates rent installments if accepted |
| File an acreage report | Acres checklist | Crop year, crop, acres | Matches filed acres to planted history |
| Apply for a grant / close program documents | Acres checklist | Program, documents | Creates the application or completes it |
| Collect a program payment | Finance desk | Payment id | Posts the payment once |

- Parcel and structure are pickers fed from the Land desk's own list, never a typed parcel id; term is a bounded whole number of years; the acreage field shows the parcel's available acres as its maximum and refuses more.
- Rent, share and installment fields carry their units ($/acre, % share, $) and default from the selected parcel's published terms; a flex-rent figure is labelled "estimate until the trigger" rather than prefilled as settled.

## Screens and panels

- **Tenancy header:** leased acres by structure, owned acres (0), rent due with days, next notice window, remaining-rent liability, tenant NAV.
- **Lease board:** one row per lease - parcel, structure, rent or share basis, installments with dates, notice countdown, renewal status, and a Settle/Give notice/Renegotiate/End verb set.
- **Tenant map:** leased parcels drawn with a lease pattern, each field labeled with the lease it belongs to; no parcel ever shows an owned fill.
- **Rent wall (Finance desk):** rent installments alongside payroll, tax and loan items, each with due date and funding source.
- **Share settlement sheet:** shared price, landlord share, tenant share, the deduction lines, and the posted receipt.
- **Acres checklist:** acreage report status, spot-check risk note, grant applications and program payments, each with due date and evidence.
- **Season recap:** gross sales, rent by structure, inputs, labor, program payments, liabilities and tenant NAV - with rented parcels shown at possession value and a clear "not owned equity" note.
- **Empty state:** "No leases yet. The Land desk lists parcels for fixed, flex, crop-share and grazing terms; no down payment is needed."

## Feedback and consequences

- **Before commitment:** rent per installment, share terms, notice date, field count that will materialize, and the effect on remaining-rent liability.
- **After commitment:** a lease row and fields on the map, a rent item on the wall, a journal line ("Leased 160 acres, fixed rent, two installments; notice due by day 185").
- **Warnings:** notice window closing, rent overdue, share settlement due, acreage report mismatched to planted history, lease expiring next season.
- **Never hide:** that remaining rent is a liability, that a flex rent is an estimate until the trigger, or that the land is not owned.
- **In-dialog receipt:** signing a lease ends on a receipt inside the same dialog - parcel, structure, rent per installment, notice date, fields materialized and cash effect - staying until dismissed, with "Take another lease"; clearing rent and settling a share use the same receipt shape.
- **Deal visible before commitment:** the Take/Settle/Notice forms show the remaining rent after this action, cash before -> after, and the one consequence (fields released, share posted) beside the confirm button.

## Progression and unlocks

- **New player:** one fixed-rent lease and one field - "Take your first lease" then "Plant one leased field".
- **Mid game:** a second parcel, flex or crop-share settlement, the notice calendar and a program payment.
- **Later:** multiple parcels with mixed structures, renegotiation, a full year of tenancy and renewal, and the tenant-NAV recap.

## Failure and recovery

- "You are past the notice window; the lease renewed automatically." -> show the new term, the next window and the renegotiation option.
- "Cash is short for this rent installment." -> offer the operating line or selling a stored lot; the option is explicit, never a silent deferral.
- "This share settlement is missing the shared price for the period." -> show where the price comes from and what to wait for.
- "Your acreage report does not match what was planted." -> show the field-level difference and the correction path.
- "This parcel has no attached water right or water lease; irrigation is not possible." -> name the missing item and the enabling action.
- Every rejection stays in the journal with the next valid action.

## Workers and automation

- Work orders on leased fields are the same as on owned fields; the crew panel does not care who owns the ground.
- Custom machinery or contractor capacity can be booked for the leased acres; the booking shows slot and cost.
- The plan queue can stage "settle share -> pay rent installment -> file acreage report" with each step's date.

## Accessibility and comfort

- Keyboard path: Land desk -> lease row -> dialog -> confirm; focus trapped and restored.
- No color-only lease structure or status: pattern, icon and word ("Crop-share", "Notice due").
- Units everywhere: acres, $/acre, % share, bushels, dates written out.
- The tenant map has a table alternative listing each field and its lease.
- Reduced motion turns off map and count-up effects; rent and NAV values appear final.
- 8th-grade copy; "crop-share", "flex", "installment" and "notice window" are explained on first use.
- At 360 px the lease board collapses to one card per lease, with rent, notice countdown and the verb row wrapping under the parcel name - no horizontal scroll - and every Settle/Notice/Renegotiate/End control is at least 44 px tall.
- Axe reports no serious or critical violations on the Land desk and with a lease dialog open; the map's lease pattern has a text legend, and each field's accessible name includes its lease, matching the visible label.

## Player mental model and learnability

- **Prerequisites:** land can be rented; rent is paid on a schedule; a lease has terms and an end; crops still cost inputs.
- **Likely misconception:** that a lease is only rent, and that leased land counts toward your net worth like owned land. The board must show term, share and notice, and the NAV view must label leased possession separately; the tenant recap is the correction.
- **First success:** planting and harvesting a leased field, then clearing the first rent installment.
- **Teaching order:** fixed lease -> rent installment -> notice date -> plant/harvest -> flex or share settlement -> renewal/exit -> acreage report.
- **Safe practice:** practice mode; a lease can be previewed with all terms before signing; renewal is previewed; nothing is terminated without confirm.

## Usability risks

- **The notice date is missed and the lease silently renews** - prevention: a countdown on the lease row and header; recovery: a renewal card with the next window and renegotiation.
- **Remaining rent is double-counted in NAV or forgotten as a liability** - prevention: one rent bucket labeled "remaining lease obligation" in the NAV breakdown; recovery: the recap reconciles it to the paid installments.
- **Leased land is mistaken for owned equity** - prevention: the map pattern and the NAV label "leased possession - not owned"; recovery: the recap shows the distinction.
- **A crop-share settlement is assumed to match last year** - prevention: the sheet shows the period price and both shares as estimates before posting; recovery: the receipt reconciles to the shared price.
- **A disabled lease verb with no visible reason** - prevention: a row whose Settle is unavailable (no shared price yet) says why on the row, not in a tooltip; recovery: it links to the price source or the waiting period.
- **The rent dialog traps focus with no way back** - prevention: Escape closes with a discard guard when terms are edited, and focus returns to the lease row that opened it; recovery: the draft is kept so a mistaken Escape loses nothing.

## Emotional experience and pacing

- **Before:** resolve - no land, but a plan and a lease list.
- **During:** the focused care of a renter: dates, shares, a field that must be planted while the window is open.
- **After:** satisfaction when rent clears and the harvest sells; the quiet pride of a tenant who kept their acres.
- **Peak and ending:** the season recap showing a positive tenant margin after rent is the peak; the renewal of the first lease is the ending. Remove the feeling of being a second-class farmer: tenancy is a strategy with its own metrics.

## Juice and feedback moments

- **Lease signed** (level 2): the lease row slides onto the board and the parcel draws with its field count; reduced motion: static row and map; sound: a pen scratch, opt-in.
- **Rent installment cleared** (level 2): the wall row folds away and the remaining-rent number ticks down to its settled value; reduced motion: final value; sound: soft coin, opt-in.
- **Share settlement posted** (level 2): the two share columns meet at the posted receipt; reduced motion: final receipt; sound: none.
- **Renewal secured** (level 3): the row stamps "Renewed" and the notice countdown resets to the next term; reduced motion: static stamp; sound: one warm chime, opt-in.

## Open questions

- Should the tenant opening be a dedicated scenario, or a choice made inside a normal farm start?
- How should the shared price for crop-share settlement be explained before the first settlement?
- Does the tenant persona need landlord characters at all, or are terms enough for the learning goal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zero-owned-acre run is possible from the opening, and the desk states owned acres as zero.
- [ ] Leased parcels materialize plantable fields with unique ids, and every field shows which lease it belongs to.
- [ ] Rent installments appear on the payable wall with dates and match the ledger.
- [ ] A crop-share settlement shows the shared price and both shares before posting.
- [ ] Notice windows are visible with days remaining, and a missed window is explained with its consequence.
- [ ] Remaining rent is a visible liability in NAV and leased land is never valued as owned.
- [ ] Termination releases fields and parcel consistently, with no orphaned field.
- [ ] An acreage report mismatch is shown field by field with a correction path.
- [ ] No raw lease, parcel or tool id appears on the Land desk; ids live only in a disclosure or hover title.
- [ ] Every tenancy number (acres, $/acre, % share, $ per installment) is bounded, unit-labelled and prefilled from the parcel's published terms where safe.
- [ ] The rent, share and notice forms show remaining rent and cash before -> after next to the choice, and end on an in-dialog receipt with a repeat action.
- [ ] The Land desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the lease row.
- [ ] A test names the behaviour: a missed notice window renders the renewal card with the new term and next window, not a silent row change.

## Core dependencies (out of scope)

- Lease structures, rent formulas, term arithmetic, installments, notice and renewal dates, and field materialization are engine rules; the UI displays them.
- Crop-share and flex settlement prices come from engine market state, not from the player or the UI.
- The Night order for rent, the NAV treatment of leased land, and acreage program keys and spot checks are engine authority.
- Any value the engine does not publish (for example a projected renewal rent) keeps an honest unavailable state instead of a UI estimate.
