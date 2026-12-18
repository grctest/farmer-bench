# Flex and crop-share lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/80-flex-crop-share-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The engine models fixed, flex, crop-share and grazing leases, and the current Land desk lists parcels, lease files, easements and auctions with rent, term end and notice days, while a guided renewal wizard joins lease records to renegotiation actions. What is missing is the player-facing contract machinery: there is no terms comparison, no notice calendar, no crop-share settlement sheet, the `create_lease` and `settle_crop_share` tools have no Guided Farm catalog entry, and a verified stale lookup in the renewal wizard (`settle_negotiated_sale` instead of `settle_negotiated_lease`) means the Settle button in the negotiation room can never render. Lease pasture still exposes both rent bases in one form.

## What the prompt asks for

- A Lease list where each lease shows structure, rent, installments, notice days and a share schedule.
- Deliberate term choice: fixed, flex with a trigger, or 50/50 share, each with its cash rhythm.
- Notice windows, renewals and terminations surfaced before they slip.
- A parcel card with acres, fields, term dates, improvement ownership and rent history.
- A three-column Terms comparison in plain words with upside and downside.
- A Notice calendar with shaded windows, renewal marks and an explained missed-notice state.
- Clean share settlement: bushels, price, share and input cost, each line with a source and an estimate/settled tag.
- Pasture leased by acre or by AUM, never both, with the conversion shown.
- Auction bidding with the reserve, fee and window visible before the bid.
- Lease-aware NAV, obligations and cash.
- An in-dialog receipt after every lease action with `Do another`, and a deal preview that matches the receipt.
- No raw parcel or lease id as the primary label on any player surface.

## Current UX support

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease list with structure, rent, term end, notice days | partial | partial | partial | `src/_astro/src/components/game/land-desk.tsx:454-496` renders lease files as id + acres/rent/term/notice badges; no structure chip or countdown word |
| Installment dates and amounts | partial | partial | no | grazing installments only at `src/_astro/src/components/game/animals-desk.tsx:2726-2738` |
| Parcel card with fields, improvements, rent history | partial | partial | no | raw field bag + regex "Land hints" at `src/_astro/src/components/game/land-desk.tsx:311-352`; parcel table `:368-450` |
| Terms comparison (fixed / flex / 50-50) | no | no | no | renewal wizard offers 1/3/5-year terms only `src/_astro/src/components/game/lease-renewal-wizard.tsx:371-409`; `src/_astro/src/game/lease-plan.ts:219-287` joins flat lines |
| Notice window and missed-notice state | partial | partial | partial | flat deadline lines `src/_astro/src/components/game/land-desk.tsx:132-142, 636-652`; no open/closing/missed word |
| Give notice with a defaulted, clamped filing day | partial | partial | partial | `give_lease_notice` at `src/_astro/src/game/action-catalog.ts:1445-1449`; no filing-day picker on the Land desk |
| Renew / terminate | partial | partial | partial | catalog `:1452-1466`; wizard `src/_astro/src/components/game/lease-renewal-wizard.tsx:115-124` |
| Create a lease from a parcel | no | partial | partial | engine tool exists but `create_lease` has no catalog entry (`src/_astro/src/game/action-catalog.ts` grep = 0) |
| Auction bid with reserve and fee | partial | partial | partial | auction table `src/_astro/src/components/game/land-desk.tsx:573-634`; `bid_on_land_auction` `src/_astro/src/game/action-catalog.ts:1240-1244`; no fee/window/deposit |
| Renegotiate rent | partial | partial | partial | `request_rent_renegotiation` `src/_astro/src/game/action-catalog.ts:1459-1466`; negotiation room `src/_astro/src/components/game/lease-renewal-wizard.tsx:207-368` |
| Settle a crop share with sourced lines | no | no | no | `settle_crop_share` has no catalog entry; no settlement sheet in any desk |
| Pasture lease on exactly one basis | partial | partial | partial | both inputs in `src/_astro/src/game/action-fields.ts:590-597`; honoured-basis sentence only after signing `src/_astro/src/components/game/animals-desk.tsx:2788-2809` |
| Estimate versus settled markers | no | no | no | receipt labels all detail lines settled `src/_astro/src/components/game/action-dialog.tsx:984-1007` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133`; no lease-specific itemization |
| Deal before commitment | partial | partial | partial | `PreviewPanel` disclaimer at `src/_astro/src/components/game/lease-renewal-wizard.tsx:144-169`; generic dry-run at `action-dialog.tsx:516-554` |
| Lease-aware NAV, cash and obligations | partial | partial | partial | KPI strip `src/_astro/src/components/game/office-dialog.tsx:314-491` shows cash/debt/NAV, no lease attribution |

## Gaps

- `leaseFiles` (`src/_astro/src/game/land-plan.ts:173-205`) carries id, acres, rent, term end and notice days but not structure, installment schedule or share schedule; the row at `src/_astro/src/components/game/land-desk.tsx:461-493` is a badge strip, not a decision row.
- Selecting a lease shows every record field verbatim plus regex-derived hints (`src/_astro/src/components/game/land-desk.tsx:201-205, 336-352`); there is no parcel card with fields, improvement ownership or rent history.
- There is no Terms comparison. The flex trigger and share math in the engine are never read by a view; `src/_astro/src/game/lease-plan.ts:219-287` only joins category lines.
- There is no Notice calendar. Deadlines render as `Kind · in Nd · $X` (`src/_astro/src/components/game/land-desk.tsx:132-142`) with no word state and no recurrence explanation after a missed notice.
- `create_lease` and `settle_crop_share` are absent from `src/_astro/src/game/action-catalog.ts` (grep = 0 for both), so the crop-share path is hidden from Guided Farm entirely.
- Stale reference: `src/_astro/src/components/game/lease-renewal-wizard.tsx:88` looks up `settle_negotiated_sale`, but the lease settle tool is `settle_negotiated_lease` (`src/_astro/src/game/action-catalog.ts:1472`). The wizard's Settle button (`:285-300`) can never find an action and silently disappears.
- The auction table (`src/_astro/src/components/game/land-desk.tsx:585-627`) has no bid fee, window close day or deposit, so "reserve" is the only deal number shown.
- The pasture form exposes acres and AUM together (`src/_astro/src/game/action-fields.ts:590-597`); which basis is honoured is explained only after signing (`src/_astro/src/components/game/animals-desk.tsx:2788-2809`).
- The renewal note "The engine settles the real terms" (`src/_astro/src/components/game/lease-renewal-wizard.tsx:152-156`) reads as a disclaimer, not a checkable deal.
- Empty states are plain sentences with no next action (`src/_astro/src/components/game/land-desk.tsx:274-277, 371-372, 457-458`).
- Journal lines embed raw engine `entry.name` (`src/_astro/src/islands/GameScreen.tsx:550-553`), so tool names can reach a player surface.

## Proposed UX

- **Lease list row** on the existing Land desk: parcel name, structure chip (Fixed / Flex / 50-50 / Pasture), annual rent, next installment `day 215 · $14,200`, a notice chip with a word state (Open / Closing / Missed) and a share chip. One row expands in place; no new desk.
- **Parcel card (one layer down)**: acres with field links, term start/end, improvement ownership, a rent-history sparkline, and only the verbs valid now (Renew, Renegotiate, Notice, Terminate, Settle share) routed through `onOpenAction`.
- **Terms comparison** as a dialog over the desk: three narrow columns run one example through fixed, flex and 50/50, each with rent rhythm, trigger, one-line upside and downside. Reuse `ActionDialog` shell, not a new panel stack.
- **Notice calendar**: a month grid with shaded notice windows and renewal stamps, plus a list view for narrow screens; a missed window reads `auto-renewed for a year · next window day 120` with the next action.
- **Share settlement sheet**: opened from a lease row after a lot is chosen; lines for bushels (lot), price (market quote), share (agreement), input cost (ledger), then landlord and tenant amounts. Estimate lines are dashed, settled lines solid, and the total carries the weakest tag.
- **Pasture panel**: a two-state segmented control (Acres / AUM); choosing one swaps the input and shows `1 AUM = 1 acre at sustainable stocking`, with the inactive input hidden and its reason in text.
- **Auction card**: reserve, minimum bid, fee, window-close countdown and a Bid button prefilled from the lot.
- **Primary flow**: Office → Land → lease row → notice chip → preview (timely vs missed consequence) → confirm → receipt → calendar and journal update.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions panel, inbox, farm map, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Project a lease desk view with structure, next installment day/amount, notice window open/close, share schedule and improvement terms; today the desk reads a generic field bag (`src/_astro/src/components/game/land-desk.tsx:201-205`) and `PastureLeaseView` covers grazing only (`src/_elysia/app/src/protocol.ts:1967-1999`).
- Expose `create_lease` and `settle_crop_share` in `src/_astro/src/game/action-catalog.ts` with bounded defaults (parcel acres, today's filing day, lease structure) and publish their payloads in the receipt.
- Add a dry-run for `settle_crop_share` so the sheet can show bushels × price × share minus input cost before scheduling.
- Attach landlord standing, conservation restrictions and improvement compensation to the lease projection; label `lease_rent` and `lease_notice` obligations with the lease name and amount in the deadline list.
- Server projections are read-only and redacted through the standard view layer (`src/_elysia/app/src/redact.ts:47-95`); landlord and tenant identities stay as published labels, never private contact data.

## Accessibility

- Keyboard path: Land desk → lease row (roving focus) → action → dialog (focus trapped and restored via `useFocusTrap`, `src/_astro/src/components/game/office-dialog.tsx:643`) → receipt.
- Deadline state is never colour-only: each chip carries a word (Open, Closing, Missed) and a day count; the film of the KPI header uses `basis: not-published` rather than blanks (`src/_astro/src/components/game/office-dialog.tsx:322-339`).
- Units and tabular figures everywhere: acres, AUM, bu, $/ac, $/bu and dollars; the parcel table already uses `tabular-nums` (`src/_astro/src/components/game/land-desk.tsx:375`).
- The share sheet offers a text export and the calendar a list view; reduced motion is honoured by `src/_astro/src/styles/global.css:216` and `src/_astro/src/game/juice.ts:11-18`.
- 360 px: lease list, parcel card and share sheet stack to one column; terms comparison becomes stacked sections, not a sideways scroll.
- 44 px targets on notice, settle and renew; accessible names match visible labels ("Give notice", not a tool id); axe has no serious/critical violations on the Land desk and with the notice dialog open.

## Player mental model and learnability

- **Prerequisites:** farmland can be rented; a lease has terms; rent is paid on a schedule; a share splits the crop.
- **Likely misconception:** a lease is just rent. The parcel card must show notice, share and improvement terms, and the comparison must show why structure changes risk.
- **First success:** read one lease, see its notice countdown, and renew or give notice with the calendar updating.
- **Teaching order:** read a lease → pay installments → compare terms → give notice → settle a share → lease pasture.
- **Safe practice:** practice mode with one fixed lease; notice is previewed with its consequence and a share can be computed before it posts.

## Usability risks

- **A notice is filed late because the date was typed from memory** - prevention: the filing day defaults from the calendar and is shown against the deadline; recovery: the missed-notice state explains auto-renewal and the next window.
- **A flex trigger is read as a guaranteed bonus** - prevention: the trigger line shows the threshold beside the current price; recovery: the share sheet shows the actual amount.
- **Trust risk: a crop-share settlement is trusted without its inputs** - prevention: each line carries a source and an estimate/settled tag; recovery: the line opens on the source lot.
- **Pasture is leased on two bases at once** - prevention: the segmented control hides the inactive basis with a written reason; recovery: clear the honoured field and re-enter.
- **An estimate is read as settled money** - prevention: every share line is tagged and the total carries the weakest tag; recovery: the sheet lists which lines will settle and when.
- **The notice button is disabled with no visible reason** (outside the window, parcel in auction) - prevention: the reason sits beside the button and the calendar says when it re-opens; recovery: the calendar cell links to the next valid window.

## Emotional experience and pacing

- **Before:** ambition - the farm can grow on leased ground.
- **During:** careful reading and arithmetic; a lease is a contract and decision surfaces stay calm at level 1.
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
- [ ] No raw tool name, JSON, parcel id or lease id is the primary label; ids are secondary text only.
- [ ] Acres, rent, rate and filing day are bounded, unit-labelled and defaulted.
- [ ] The confirm step shows current lease state beside the new choice and the deal before commitment.
- [ ] Every lease action ends in a receipt naming the posted amount or cleared obligation, with `Do another`.
- [ ] A share total is never labelled settled while any line is an estimate; the weakest line wins.
- [ ] The Land desk and notice dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: filing notice inside the window sets the renewal date, and an estimated share line keeps the total labelled estimate.

## Core dependencies (out of scope)

- Lease structures, rent schedules, share math, flex triggers and the 5% missed-notice uplift are engine models and Night rules.
- Parcel eligibility, auction reserves and improvement compensation are engine/catalog truth.
- Obligations, NAV and tenant cash accounting are engine settlement.
- Exposing `create_lease` and `settle_crop_share` to the Guided Farm catalog is a frontend/server action-surface change; the engine tools themselves already exist.
