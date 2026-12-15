# Flex and crop-share lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/80-flex-crop-share-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already models fixed, flex, crop-share and grazing structures with installments, notice windows, a 5% missed-notice rent uplift and auction reserves, and the Land desk lists parcels, lease files and deadlines with a guided renewal wizard; but there is no terms comparison, notice calendar or share settlement sheet, the `create_lease` and `settle_crop_share` tools are absent from the dashboard action catalog, and the pasture lease form exposes both rent bases at once.

## What the prompt asks for

- A Lease list where every lease shows its structure, rent, installments, notice days and share schedule.
- Deliberate term choice: fixed, flex with a trigger, or 50/50 crop share, each with its cash rhythm.
- Notice windows, renewals and terminations surfaced before they slip.
- A parcel card with acres, fields, term dates, improvement ownership, rent history and the actions valid now.
- A Terms comparison with three columns and plain-words upside/downside.
- A Notice calendar with shaded windows, renewal marks and a explained missed-notice state.
- Clean share settlement: bushels, price, share and input cost, each line with its source and an estimate/settled tag.
- Pasture leased by acre or by AUM, never both, with the conversion shown.
- A lease-aware view of NAV, obligations and cash.
- Auction bidding with the reserve and fee visible before the bid.
- An in-dialog receipt after every lease action, with `Do another`.
- A deal preview before commitment that matches the receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease list with structure, rent, installments, notice countdown | partial | partial | partial | `land-desk.tsx:454-496` badges show acres, rent, term end and notice days only; installments appear for grazing leases at `animals-desk.tsx:2618-2630` |
| Parcel card with fields, improvements and rent history | partial | partial | no | generic record panel `land-desk.tsx:309-363`; parcel table `land-desk.tsx:366-450`; `parcelRows` `land-plan.ts:142-168` |
| Terms comparison (fixed / flex / 50-50) | no | no | no | renewal wizard offers term years only `lease-renewal-wizard.tsx:370-409`; `leasePlan` joins category lines `lease-plan.ts:239-248` |
| Notice calendar and missed-notice state | partial | partial | partial | notice/renewal deadlines `observe-alerts.ts:770-787`; flat obligation list `land-desk.tsx:634-652`; auto-renew uplift `lease-engine.ts:355-361, 687-692` |
| Give notice with a defaulted, clamped filing day | partial | partial | partial | `give_lease_notice` action `action-catalog.ts:1441-1447`; no filing-day control on the Land desk |
| Renew and terminate | partial | partial | partial | `terminate_lease` `action-catalog.ts:1448-1454`; pasture sheet verbs `animals-desk.tsx:2499-2503`; wizard renews `lease-renewal-wizard.tsx:114-123` |
| Create a lease from a parcel | no | no | no | `create_lease` tool `leases.ts:386-430`; no catalog entry in `action-catalog.ts` |
| Auction bid with reserve, fee and window | partial | partial | partial | auction table `land-desk.tsx:571-632`; reserve rows `land-plan.ts:234-258`; `bid_on_land_auction` `action-catalog.ts:1237-1242` |
| Renegotiate rent | partial | partial | partial | `request_rent_renegotiation` `action-catalog.ts:1455-1463`; negotiation room `lease-renewal-wizard.tsx:207-368`; engine `lease-engine.ts:977-1090` |
| Settle a crop share with sourced lines | no | no | no | `settle_crop_share` tool `leases.ts:1592-1660`; absent from `action-catalog.ts`; math `lease-engine.ts:512-537, 557-623` |
| Pasture lease on exactly one basis | partial | partial | partial | honoured-basis sentence `animals-desk.tsx:2680-2685`; both fields in `action-fields.ts:578-586`; clamp `lease-engine.ts:120-148` |
| Estimate versus settled markers | no | no | no | `lease-plan.ts:239-248` carries no tag; receipt `action-dialog.tsx:910-981` prints raw cents keys |
| In-dialog receipt with `Do another` | partial | partial | partial | `action-dialog.tsx:894-981`; lease-specific lines are not itemized |
| Deal before commitment | partial | partial | partial | `PreviewPanel` `lease-renewal-wizard.tsx:143-169` shows plan lines and the chosen term, not rent rhythm, notice consequence or share math |
| Lease-aware NAV, obligations and cash | partial | partial | partial | stat strip `land-desk.tsx:240-249`; obligation list `:634-652`; NAV breakdown `finance-desk.tsx:1297-1330` has no lease attribution |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The lease row is a badge strip, not a decision row: no structure chip, no next installment date or amount, no countdown chip and no share schedule (`land-desk.tsx:471-486`).
- There is no parcel card. Selecting a parcel shows every record field verbatim plus regex-derived "Land hints" (`land-desk.tsx:102-114, 334-349`); fields, improvement ownership and rent history are absent.
- There is no Terms comparison, so the difference between fixed rent and a share's variable cost is never explained (`lease-engine.ts:44-48, 557-623` exists but is not read by any view).
- There is no Notice calendar. Deadlines render as `Kind · in Nd · $X` (`land-desk.tsx:130-140`), with no open/closing/missed word and no recurrence explanation, although the engine auto-renews and applies a 5% uplift after a missed notice (`lease-engine.ts:361, 687-692`).
- `create_lease` and `settle_crop_share` are engine tools with no dashboard action (`leases.ts:386-430, 1592-1660`), so the only crop-share path is hidden from the player entirely; the renewal wizard cannot open either.
- The pasture lease form shows per-acre and per-AUM inputs together (`action-fields.ts:578-586`); when both are supplied the engine honours the AUM basis (`leases.ts:1399-1405`) and the sheet explains it only after signing (`animals-desk.tsx:2680-2685`).
- The auction table shows opening bid and reserve but not the bid fee, the auction window's close day or the deposit (`land-desk.tsx:591-625`; `LEASE_AUCTION_PRICING` `lease-engine.ts:732-756`).
- Share settlement has no estimate/settled distinction: the engine prices delivered lots from the graded market quote (`lease-engine.ts:150-170`), yet no UI line says which input is settled and which is estimated.
- The renewal preview says "The engine settles the real terms" (`lease-renewal-wizard.tsx:152-155`), which reads as a disclaimer rather than a deal the player can check.
- The Land desk stat strip counts parcels and obligations but never shows rent due, NAV exposure or cash after the next installment (`land-desk.tsx:240-249`).
- Empty states are plain sentences with no next action (`land-desk.tsx:455-457, 575-576`).

## Proposed UX

- **Lease list row:** parcel name, landlord, structure chip (Fixed / Flex / 50-50 / Pasture), annual rent, next installment `day 215 · $14,200`, a notice chip with a word state (Open / Closing / Missed) and a share chip. One row expands in place; no new panel stack.
- **Parcel card (one layer down):** acres with field links, term start and end, improvement ownership, rent history as a compact sparkline, and only the verbs valid now (Renew, Renegotiate, Notice, Terminate, Settle share).
- **Terms comparison:** three narrow columns run the same example through each structure - fixed flat rent, flex base plus trigger bonus, 50/50 share at today's price - each with a one-line upside and downside in plain words.
- **Notice calendar:** a month grid with shaded notice windows and renewal stamps plus a list view; a missed window reads `auto-renewed for a year · next window day 120` with the next action.
- **Share settlement sheet:** opened from a lease row after a lot is chosen; lines for bushels (lot), price (market quote), share (agreement), input cost (ledger), then landlord and tenant amounts. Estimate lines are dashed and tagged; settled lines solid; the total carries the weakest tag.
- **Pasture panel:** a two-state segmented control (Acres / AUM). Choosing one swaps the input and shows `1 AUM = 1 acre at sustainable stocking`; the other input is hidden, with its reason in text.
- **Auction card:** reserve, minimum bid, fee, window close countdown and a Bid button that opens the form prefilled with the lot and reserve.
- **Primary flow:** Land desk -> lease row -> notice chip -> preview (timely versus missed consequence) -> confirm -> receipt -> calendar and journal update.
- **Progressive disclosure:** one lease detail at a time; the terms comparison and share sheet are dialogs over the desk, not additional desks.

## Data and server needs

- Publish a lease desk projection with structure, next installment day and amount, notice window open/close, share schedule and improvement terms; today the dashboard reads a generic `EntityRecordView` field bag (`land-desk.tsx:106-113`) and `PastureLeaseView` covers grazing leases only (`protocol.ts:1831-1856`).
- Expose `create_lease` and `settle_crop_share` in the dashboard action catalog with bounded defaults (parcel acres, today's filing day, the lease's structure), and surface their payloads in the receipt.
- Add a dry-run for `settle_crop_share` so the sheet can show bushels x price x share minus input cost before scheduling; the tool already resolves the structure from the agreement (`leases.ts:1640-1660`).
- Attach landlord standing, conservation restrictions and improvement compensation to the lease projection; `lease-engine.ts:665-686` prices improvements and `PastureLeaseView` already carries conservation fields.
- Label `lease_rent` and `lease_notice` obligations with the lease name and amount in the deadline list (`observe-alerts.ts:770-815`).
- Keep structures, rent schedules, share math, flex triggers and notice rules engine-owned; the UI displays them.

## Accessibility

- Keyboard path: Land desk -> lease row (roving focus) -> action -> dialog (focus trapped and restored) -> receipt.
- Deadline state is never colour-only: each chip carries a word (Open, Closing, Missed) and a day count.
- Units and tabular figures everywhere: acres, AUM, bu, $/ac, $/bu and dollars; the parcel table already uses `tabular-nums` (`land-desk.tsx:373`).
- The share sheet offers a text export and the calendar a list view; the countdown pulse stops under reduced motion while the number remains.
- 360 px: the lease list, parcel card and share sheet stack to one column; the terms comparison becomes three stacked sections rather than a sideways scroll.
- 44 px targets on notice, settle and renew; axe has no serious/critical violations on the Land desk and with the notice dialog open; accessible names match visible labels ("Give notice", not `submit_lease_notice`).

## Player mental model and learnability

- **Prerequisites:** farmland can be rented; a lease has terms; rent is paid on a schedule; a share splits the crop.
- **Likely misconception:** a lease is just rent. The parcel card must show notice, share and improvement terms, and the comparison must show why structure changes risk.
- **First success:** reading one lease, seeing its notice countdown, and renewing or giving notice with the calendar updating.
- **Teaching order:** read a lease, pay installments, compare terms, give notice, settle a share, then lease pasture.
- **Safe practice:** practice mode with one fixed lease; notice is previewed with its consequence and a share can be computed before it posts.

## Usability risks

- **A notice is filed late because the date was typed from memory** - prevention: the filing day defaults from the calendar and is shown against the deadline; recovery: the missed-notice state explains the auto-renewal and the next window.
- **A flex trigger is read as a guaranteed bonus** - prevention: the trigger line shows the threshold beside the current price; recovery: the share sheet shows the actual amount.
- **A crop-share settlement is trusted without its inputs** - prevention: each line carries a source and an estimate/settled tag; recovery: the line opens on the source lot.
- **Pasture is leased on two bases at once** - prevention: the segmented control hides the inactive basis with a written reason; recovery: clear the honoured field and re-enter.
- **An estimate is read as settled money** - prevention: every share line is tagged and the total carries the weakest tag; recovery: the sheet lists which lines will settle and when.
- **The notice button is disabled with no visible reason** - prevention: the reason sits beside the button and the calendar says when it re-opens; recovery: the calendar links to the next valid window.

## Emotional experience and pacing

- **Before:** ambition - the farm can grow on leased ground.
- **During:** careful reading and arithmetic; a lease is a contract and the interface stays calm.
- **After:** relief at renewal, a knot at a notice, satisfaction at a clean share settlement.
- **Peak and ending:** the peak is the first renewal secured on understood terms; the ending is the season lease summary. Remove confusion: every number has a source and every deadline has a countdown.

## Juice and feedback moments

- **Lease renewed** (level 3): the parcel card stamps Renewed and the term bar extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Installment posts** (level 2): the ledger line settles and the next date appears; reduced motion: final line; sound: none.
- **Share settled** (level 2): the sheet lines settle from bushels to payment; reduced motion: final lines; sound: none.
- **Notice window closing** (level 2): a calm amber card with the days left and the action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the lessor be a named character with preferences, or remain a ledger counterparty?
- How much negotiation depth belongs in Guided Farm before it becomes a spreadsheet?
- Is crop share best taught by settling a real share, or by comparing it with fixed rent first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action (notice, terminate, settle, bid) has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lease shows its next payment or notice date with a countdown and a word state.
- [ ] The terms comparison explains fixed, flex and share in plain words with their cash rhythm.
- [ ] A share settlement itemizes bushels, price, share and input cost with estimate/settled markers.
- [ ] Pasture leasing refuses two bases at once and shows the AUM conversion before entry.
- [ ] A notice preview states the consequence of filing in time and of missing the window.
- [ ] No raw tool name, JSON, parcel id or lease id appears on the Land desk, parcel card or share sheet; the lease is named by parcel and structure, and an id is secondary text.
- [ ] Acres, rent, rate and filing day are bounded, unit-labelled and defaulted (acres from the parcel, filing day today inside the window).
- [ ] The confirm step shows current lease state (next installment, notice window, share schedule) beside the new choice, and the deal before commitment.
- [ ] Every lease action ends in a receipt naming the posted amount or cleared obligation, with `Do another`.
- [ ] A share settlement total is never labelled settled while any line is an estimate; the weakest line's status wins.
- [ ] The Land desk and notice dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: filing notice inside the window sets the renewal date, and a share line priced on an estimate keeps the total labelled estimate.

## Core dependencies (out of scope)

- Lease structures, rent schedules, share math and flex triggers are engine models (`lease-engine.ts:44-48, 512-637`).
- Notice deadlines, renewals, missed-notice recurrence and the 5% uplift are Night-run engine rules (`lease-engine.ts:355-361, 687-692`).
- Parcel eligibility, auction reserves and improvement compensation are engine/catalog truth (`lease-engine.ts:732-816, 665-686`).
- Obligations, NAV and tenant cash accounting are engine settlement.
