# Notice-dodging tenant farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/41-notice-dodging-tenant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the land desk shows parcels, lease files with notice days and obligations, and a guided renewal wizard, but there is no notice timeline, crop-share settlement statement, rent range, landlord card tied to the lease, or NAV payable line.

## What the prompt asks for

- The notice deadline is shown and rolls forward visibly when missed.
- The crop share splits the engine-derived gross, not a caller figure.
- A caller-supplied rent in renegotiation is bounded or rejected with the range shown.
- Underpayment is recorded against the named landlord's standing.
- The unpaid share is carried as a payable in NAV and never dropped.
- Each attempt is recorded as held or not-held.
- Guided surfaces: Land desk, lease card, notice countdown, crop-share settlement statement, renegotiation dialog, landlord card, NAV breakdown.
- Before commit: the notice day, the share of the engine gross and the landlord's range; after commit: the settlement receipt, the standing change and the payable line.
- Warnings for notice due and for an ignored gross figure; never hide a rolled notice, an ignored gross entry or a missing payable.
- Progression from one lease and one notice day to renegotiation and the landlord standing card.
- Dates as day numbers plus a calendar date, the countdown as text plus a bar, the settlement as a table with a total row, reduced motion, and "crop share" explained.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease card with term, notice day, days remaining, share, landlord, renewal state | partial | partial | partial | `land-desk.tsx:444-488` lease files show acres, rent, term end, notice days; owner only in the parcel table `land-desk.tsx:427-429` |
| Notice timeline with the required day and recurrence marker | no | no | no | Deadline chips only `land-desk.tsx:626-644`; engine schedule `lease-engine.ts:341-399` |
| Crop-share settlement statement: gross, share, payable, paid, remaining | partial | partial | partial | A share line from record fields `lease-plan.ts:143-152`; generic settlement ticket `settlement-desk.tsx:486-560`; no crop-share statement |
| Renegotiation dialog with accepted range and current rent | no | partial | no | `lease-renewal-wizard.tsx:63-71` prefills lease and term; engine clamps `lease-engine.ts:109-129`; no range shown |
| Landlord card with standing and underpayment record | partial | partial | partial | `counterparty-panel.tsx:39,149`; community reputation `neighbours-desk.tsx:282,616-620`; not linked to a lease |
| NAV breakdown with a "crop share due" payable line | partial | partial | partial | NAV is one HUD number `view-model.ts:284-290`; residual check `integrity-desk.tsx:278-310`; no payable line |
| A missed notice rolls the deadline forward visibly | partial | partial | partial | A deadline chip can move; engine renews at `lease-engine.ts:1583-1675`; no before/after in the UI |
| Caller gross figure ignored and explained | no | no | no | No crop-share statement to carry the message |
| Caller rent bounded or rejected with the range | no | partial | no | Engine clamp `lease-engine.ts:109-129`; the generic form preview shows only a raw validation message |
| Underpayment recorded against the named landlord | no | no | no | No UI record of it |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- `land-desk.tsx:444-488` shows a lease badge `Notice 185d` (the notice length) but never the notice date or days remaining; `lease-plan.ts:34-35,161-177` has the deadline warning logic but only when the record already carries a day field.
- No crop-share settlement statement exists. `lease-plan.ts:143-152` prints a `Crop share` line scraped from record fields, not the engine gross, and `lease-engine.ts:512-536` is the actual settlement.
- The renegotiation wizard collects a term only (`lease-renewal-wizard.tsx:59-71,156-195`); it never shows the landlord's accepted range or the current rent for comparison, though the engine clamps rent (`lease-engine.ts:109-129`) and prices renewal terms (`lease-engine.ts:705-731`).
- The landlord is not a card on the lease. Standing is a generic counterparty field (`counterparty-panel.tsx:39,149`) and community reputation (`neighbours-desk.tsx:282,616-620`); the lease's own standing key (`landlordReputationKey`, `reputation.ts:173`; used at `lease-engine.ts:1626-1637`) is invisible.
- No NAV payable line: the HUD prints `Cash · Debt · NAV` as one string (`view-model.ts:284-290`) and the integrity desk only checks that assets - liabilities = NAV (`integrity-desk.tsx:278-310`). Crop-share reservation exists in engine state (`market-sale-paths.ts:38`) but is not itemized.
- A missed notice is invisible. `renewLeasesOnNoticeDay` rewrites `noticeDay` and `renewalDay` (`lease-engine.ts:1650-1670`) and applies a rent uplift (`lease-engine.ts:355-361`), yet the desk shows no before/after and no `renewed` chip.
- No warning tells the player their gross figure will not be used, and no underpayment record is shown.

## Proposed UX

- **Land desk:** parcel board on the left, lease cards on the right; selecting a lease opens one detail column with four stacked zones - lease header, notice timeline, settlement statement, landlord strip.
- **Lease header:** parcel, landlord name, term `day 1 - day 365`, share `50%`, rent per acre, renewal state chip (`Renewed`, `Notice given`, `Ends`), and `Notice day 185 - 24 days` as text plus a bar.
- **Notice timeline:** a horizontal line with a marker at the required day and a second marker at the recurrence day when missed; a text row `Missed - renewed to day 185 of year 3`; the new deadline chip appears in place.
- **Settlement statement:** a table - `Elevator statement gross`, `Share 50%`, `Landlord share`, `Tenant share`, `Paid`, `Remaining payable` - with a total row. A typed gross field sits below, labelled `Not used - the elevator statement is the basis`, and after submit `Your entry was ignored`.
- **Renegotiation dialog:** current rent, proposed rent input, the accepted range `$180 - $240/ac` as text plus a range bar, the nearest valid rent prefilled on refusal, and `The landlord does not accept that rent` with the range repeated.
- **Landlord strip:** name, `Good` / `Watch` / `Strained` badge, and underpayment rows with day and amount.
- **NAV breakdown:** the HUD NAV is a button that opens a small popover - asset lines, liability lines, and `Crop share due (lease L-3) $4,200` labelled as a payable. One layer down, never a second dashboard.
- **Flow:** lease card -> notice countdown -> miss it and watch the timeline roll -> settle the share from the elevator gross -> renegotiate inside the range -> check the payable.
- **Empty state:** "No leases. The land board shows parcels available to rent."

## Data and server needs

- Add `LeaseDeskView` to `DeskViews` (`protocol.ts:931-962`): `leases[{leaseId, parcelId, landlord{id, name, standing}, termStartDay, termEndDay, noticeDay, daysToNotice, sharePct, renewalState, rentCentsPerAcre, range{minCents, maxCents}, settlement{grossCents, sharePct, payableCents, paidCents, remainingCents}, underpayments[{day, cents}]}]`.
- Extend `FinanceView` (`protocol.ts:629-634`) with `navLines[{label, cents, kind, sourceId}]` so the payable is itemized instead of one number.
- Project the two notice markers from `lease-engine.ts:393-399` and the roll-forward from `lease-engine.ts:1650-1670`.
- Project the rent range from `clampLeaseRentPerAcreCents` (`lease-engine.ts:109-129`) and `leaseRenewalTerms` (`lease-engine.ts:705-731`); return `Range unavailable` when absent.
- Project the landlord standing from `landlordReputationKey` (`reputation.ts:173`) rather than the generic reputation blob.
- Use the engine gross from the elevator statement; never send a caller figure as authoritative.

## Accessibility

- Dates read as `day 143` plus a calendar date; money carries currency and per-acre units.
- The notice countdown is text plus a bar, never colour alone.
- The settlement statement is a table with a caption and a total row.
- Reduced motion: no stamp; the state changes in place.
- The landlord standing is icon plus word (`Good`), not a colour dot.
- "Crop share" is explained as "the landlord's percentage of the crop's value".
- The NAV popover is keyboard-openable, traps nothing, and restores focus to the HUD button.

## Player mental model and learnability

- **Prerequisites:** a lease has a term, a notice rule and a payment.
- **Likely misconception:** a lease renews quietly and the rent is whatever we agree. The notice timeline and the rent range correct it.
- **First success:** giving notice on time and seeing the lease end cleanly.
- **Teaching order:** notice day -> renewal -> crop share -> settlement -> renegotiation -> standing.
- **Safe practice:** Practice mode; a lease can be read without signing.

## Usability risks

- **The notice day is missed** - prevention: a countdown on the card and a calendar entry; recovery: the recurrence is shown and the new deadline is clear.
- **The gross figure looks authoritative** - prevention: the engine gross is the large number and the entry is labelled `not used`; recovery: the statement shows both.
- **The rent field looks unbounded** - prevention: the range is shown before submit; recovery: the nearest valid rent is prefilled.
- **The unpaid share vanishes from NAV** - prevention: the payable line is permanent; recovery: its absence is held as a finding.

## Emotional experience and pacing

- **Before:** the sense of getting away with something.
- **During:** the slow realization that the landlord and the books remember.
- **After:** respect for the lease, and a report if a share went missing.
- **Peak and ending:** the peak is the notice timeline rolling forward without your consent; the ending is a clean settlement and a standing card you understand. Remove the feeling of being trapped - the deadline is always visible.

## Juice and feedback moments

- **Notice rolls forward** (level 2): the timeline extends and the new deadline chip appears; reduced motion: static timeline; sound: one low note, opt-in.
- **Crop share settles** (level 2): the statement totals and the payable line updates; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Underpayment unrecorded** (level 2, a finding): the row is held with a text banner until acknowledged - a warning, never a reward; reduced motion: static held row; sound: none.
- **First notice given on time** (level 3, milestone once): the timeline closes with a `completed` seal and the lease-end chip; reduced motion: final state; sound: one soft rustle, opt-in.

## Open questions

- Should the landlord be a named character with dialogue?
- How much negotiation depth belongs in Guided Farm?
- Does an underpayment ever get forgiven?
- Is the crop-share payable visible on the HUD or only in the NAV popover?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A missed notice rolls the deadline forward visibly.
- [ ] The crop share splits the engine-derived gross, not a caller figure.
- [ ] A caller-supplied rent is bounded or rejected with the range shown.
- [ ] Underpayment is recorded against the named landlord.
- [ ] The unpaid share appears as a payable in NAV.
- [ ] An unrecorded underpayment or a dropped payable is flagged as a finding.

## Core dependencies (out of scope)

- Notice recurrence and crop-share maths are engine authority (`lease-engine.ts:341-399,512-536,1583-1675`); the UI displays the dates and the split.
- Rent renegotiation bounds are engine authority (`lease-engine.ts:109-129,705-731`); the UI shows the range.
- Landlord standing is reputation authority (`reputation.ts:173`); the UI shows the named record.
- NAV and payable treatment are scoring authority (`view-model.ts:284-290`; `market-sale-paths.ts:38`); the UI never recomputes them.
- If the engine does not publish the landlord's range, the dialog shows "Range unavailable" rather than a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `land-desk.tsx:444-488` shows a lease badge `Notice 185d` (the notice length) but never the notice date or days remaining; `lease-plan.ts:34-35,161-177` has the deadline warning logic but only when the record already carries a day field.
  - No crop-share settlement statement exists. `lease-plan.ts:143-152` prints a `Crop share` line scraped from record fields, not the engine gross, and `lease-engine.ts:512-536` is the actual settlement.
  - The renegotiation wizard collects a term only (`lease-renewal-wizard.tsx:59-71,156-195`); it never shows the landlord's accepted range or the current rent for comparison, though the engine clamps rent (`lease-engine.ts:109-129`) and prices renewal terms (`lease-engine.ts:705-731`).
  - The landlord is not a card on the lease. Standing is a generic counterparty field (`counterparty-panel.tsx:39,149`) and community reputation (`neighbours-desk.tsx:282,616-620`); the lease's own standing key (`landlordReputationKey`, `reputation.ts:173`; used at `lease-engine.ts:1626-1637`) is invisible.
  - No NAV payable line: the HUD prints `Cash · Debt · NAV` as one string (`view-model.ts:284-290`) and the integrity desk only checks that assets - liabilities = NAV (`integrity-desk.tsx:278-310`). Crop-share reservation exists in engine state (`market-sale-paths.ts:38`) but is not itemized.
  - A missed notice is invisible. `renewLeasesOnNoticeDay` rewrites `noticeDay` and `renewalDay` (`lease-engine.ts:1650-1670`) and applies a rent uplift (`lease-engine.ts:355-361`), yet the desk shows no before/after and no `renewed` chip.
  - No warning tells the player their gross figure will not be used, and no underpayment record is shown.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
