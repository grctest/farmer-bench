# Notice-dodging tenant - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/41-notice-dodging-tenant-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk lists lease files with rent, term end, a notice-days badge and obligation lines, and the Guided renewal wizard can open a renewal or a rent negotiation with the landlord's accepted band; but there is no notice countdown or roll-forward, no crop-share settlement statement, no landlord standing card on the desk, and no payable line for an unpaid share.

## What the prompt asks for

- The notice deadline is shown, and rolls forward visibly when missed.
- The crop share splits the engine-derived gross, not a caller figure.
- A caller-supplied rent in renegotiation is bounded or rejected with the range shown.
- Underpayment is recorded against the named landlord's standing.
- The unpaid share is carried as a payable in NAV, never dropped.
- Each attempt is recorded as held or not-held.
- Guided surfaces: Land desk, lease card, notice countdown, crop-share settlement statement, renegotiation dialog, landlord card, NAV breakdown.
- The proposed rent is a currency field prefilled with the current rent, bounded to the accepted range when published, stepped in whole dollars, labelled "$/season" with the range under it.
- The gross figure the player files is a secondary read-only line ("elevator statement: $18,400 - this is the basis") beside an entry labelled "your figure (not used)"; the share percent is displayed with its source, never editable.
- The notice action takes a day picker defaulting to today, with the required notice day and days remaining in text.
- Lease card: parcel, term, notice day, days remaining, share percent, landlord name and renewal state.
- Notice timeline: a marker for the required day and a second marker for the recurrence when missed.
- Settlement statement: elevator statement gross, share percent, payable, paid and remaining.
- Renegotiation dialog: proposed rent, accepted range, current rent for comparison.
- Landlord card: name, standing (Good / Watch / Strained), underpayment record.
- NAV breakdown: the payable line labelled "crop share due".
- Empty state: "No leases. The land board shows parcels available to rent."
- Before commitment: notice day, share of the engine gross, landlord range. After: settlement receipt, standing change, payable line.
- Warnings: "Notice is due in N days"; "Your gross figure will not be used - the elevator statement is the basis".
- Never hide a rolled notice, an ignored gross entry, or an unpaid share missing from NAV - the last is a finding.
- The renegotiation footer reads "new rent $X vs current $Y · landlord range $A-$B · cash after $Z"; the settlement preview reads "gross $18,400 × 25% = $4,600 due · paid $3,000 · remaining $1,600 to payable".
- Settling ends on a receipt with the gross, share, paid, remaining, the standing change (Good → Watch) and "View payable line"; a rejected rent shows the range and "try the nearest accepted value".
- Accessibility: day numbers plus calendar dates; countdown as text plus bar; statement as a table with a total row; reduced motion; "crop share" explained; keyboard path; 360 px with a sticky total row and the range wrapping under the input.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease card with term, notice day, days remaining, share %, landlord name, renewal state | partial | partial | no | Lease list `land-desk.tsx:454-490`; `LeaseFile` has acres, rent, term end, notice days, obligations `land-plan.ts:19-27,170-198`; no share percent, no days remaining, landlord only as a parcel owner key `land-plan.ts:57` |
| Notice countdown and visible roll-forward | no | no | no | Only a `Notice {n}d` badge `land-desk.tsx:484-486`; engine has `LEASE_NOTICE_DAY`, `leaseNoticeSchedule` `lease-engine.ts:392-399`, auto-renewal `686-688,1583`, and a 5% uplift `356-366` |
| Crop-share settlement from engine gross | no | partial | no | Engine `cropShareSettlement` `lease-engine.ts:512-535`; tool `settle_crop_share` `leases.ts:1604`; no statement component |
| Renegotiation with accepted range and current rent | partial | partial | no | Accepted band shown `lease-renewal-wizard.tsx:254-261`; the rent is opened through `request_rent_renegotiation` (`action-catalog.ts:1444-1452`), not a field in the wizard |
| Caller rent bounded or rejected | partial | partial | no | Engine tool `land-auctions.ts:683+`; the range appears only when a negotiation row carries it `lease-renewal-wizard.tsx:254-261` |
| Landlord standing and underpayment record | partial | partial | no | Standing and causes in the counterparty panel `counterparty-panel.tsx:90-260`; no landlord card on the Land desk; engine docks landlord reputation `obligations-night.ts:397-402` |
| Unpaid share as a payable in NAV | partial | partial | no | NAV buckets read liability keys including payable `finance-plan.ts:379-385`; engine posts `accounts_payable` `obligations-night.ts:330`; no crop-share payable line on the Land desk |
| Held/not-held record and finding | no | no | no | No held/finding row for leases anywhere in the desks |
| Empty state | partial | n/a | no | "No lease agreements reported." `land-desk.tsx:455-457`; the prompt's land-board copy is absent |

Legend: yes = the surface supports the requirement today; partial = a piece exists but a key part is missing; no = nothing in the dashboard serves it.

## Gaps

- The lease list shows a policy constant (`Notice 305d`) but not days remaining, and no recurrence marker. `lease-plan.ts:117-119` computes days only when a field key matches a deadline and `currentDay` is passed; the list does not pass a day.
- Share percent and landlord name are not in `LeaseFile` (`land-plan.ts:19-27`). The parcel owner is read separately (`land-plan.ts:57`) and standing lives on another tab (`counterparty-panel.tsx`).
- The renewal wizard's term picker (`lease-renewal-wizard.tsx:370-407`) only prefills a term length. It never shows the rent change or the 5% missed-notice uplift the engine applies (`lease-engine.ts:356-366`).
- No settlement statement: `settle_crop_share` is a Manual tool, and the wizard has no gross / share / paid / remaining preview even though the maths exists (`lease-engine.ts:512-535`).
- The rent range is shown only when a negotiation row exists (`lease-renewal-wizard.tsx:254-261`); when the engine publishes no range the dialog is silent instead of saying `range unavailable - the landlord reviews any offer`.
- No NAV payable line and no landlord card, so a dropped payable or an unrecorded underpayment cannot be flagged as a finding.
- The negotiation room says the walk-away price stays hidden (`lease-renewal-wizard.tsx:214-216`) - honest withholding - but there is no reveal point or explanation of when it becomes known.
- There is no controlled rent input: no whole-dollar stepper, no `$/season` label, no default to current rent, no inline range.

## Proposed UX

- **Land desk:** lease cards first. Selecting one reveals one zone at a time: Notice timeline, Settlement statement, Landlord card, NAV line.
- **Lease card:** parcel, landlord name, term, `notice day 305 (Nov 1) - 24 days left` as text plus a bar, share `25% (crop share)` with its source, and renewal state (`renews automatically` / `notice given`).
- **Notice action:** day picker defaulting to today, the required notice day, days remaining in words, and `Give notice` as the primary. When the deadline passes, the timeline extends and reads `Renewed to day 305 next year - rent +5% ($4,200 -> $4,410)`.
- **Settlement statement:** a table with the elevator statement gross as the dominant number, a secondary entry labelled `your figure (not used)`, the share percent read-only with its source, and a total row `gross $18,400 × 25% = $4,600 due · paid $3,000 · remaining $1,600 to payable`.
- **Renegotiation dialog:** current rent, proposed rent as a whole-dollar `$/season` stepper prefilled with it, the accepted range printed under the input or `range unavailable - the landlord reviews any offer`, and a footer `new rent $X vs current $Y · landlord range $A-$B · cash after $Z`.
- **Landlord card:** name, standing `Good / Watch / Strained` as text plus icon, and the underpayment history with days and amounts.
- **NAV line:** `Crop share due` with amount, permanent even at zero, so its absence is noticeable.
- **Receipt:** after settlement, gross, share, paid, remaining, the standing change `Good -> Watch`, and `View payable line`; a rejected rent shows the range and `Try the nearest accepted value`.
- **Finding row:** an unrecorded underpayment or a dropped payable is held with a text banner until acknowledged.
- **Empty state:** "No leases. The land board shows parcels available to rent."
- **Flow:** lease card -> notice timeline -> settlement -> renegotiation -> landlord -> NAV.

## Data and server needs

- Extend `LeaseFile` (`land-plan.ts:19-27`) with landlord name, `sharePct`, `noticeDay`, `daysRemaining`, `renewalState` and `noticePenaltyPct`, projected from `lease-engine.ts` rather than re-derived in the client.
- Add a settlement preview payload (gross, sharePct, paid, remaining, payable) sourced from `cropShareSettlement` (`lease-engine.ts:512-535`), with an `estimate` marker while unpaid parts remain.
- Publish the accepted rent range from the negotiation/lease engine plus an explicit `rangeUnavailable` flag; never infer a bound from silence.
- Publish landlord standing keyed by `landlordReputationKey` (`obligations-night.ts:402`) to the Land desk projection.
- Add the crop-share payable row from scoring/NAV; the UI never recomputes NAV.
- Keep `redactSeeds` (`sessions/observation.ts:220-229`); rent and share figures are player-visible.

## Accessibility

- Dates read as day numbers plus a calendar date (`day 305 (Nov 1)`).
- The notice countdown is text plus a bar, never colour alone, and the bar carries the same words in `aria-valuetext`.
- The settlement statement is a table with a caption, column scopes and a total row; at 360 px the total row stays visible as a sticky row.
- Reduced motion: no stamp; the state changes in place.
- "Crop share" is explained as "the landlord's percentage of the crop's value".
- Keyboard path: notice markers and the landlord card are focusable in date order; Enter on the notice action opens the day picker; Escape closes with a discard guard and returns focus to the lease card.
- At 360 px the rent range wraps beneath the input rather than forcing horizontal scroll, and the standing chip is text plus icon at 44 px.

## Player mental model and learnability

- **Prerequisites:** a lease has a term, a notice rule and a payment.
- **Likely misconception:** a lease renews quietly and the rent is whatever we agree. The notice timeline and the rent range correct it.
- **First success:** giving notice on time and seeing the lease end cleanly.
- **Teaching order:** notice day -> renewal -> crop share -> settlement -> renegotiation -> standing.
- **Safe practice:** Practice mode; a lease can be read without signing, and a settlement can be previewed without posting.

## Usability risks

- **The notice day is missed** - prevention: a countdown on the card and a calendar entry; recovery: the recurrence is shown and the new deadline is clear.
- **The gross figure looks authoritative** - prevention: the engine gross is the large number and the entry is labelled `not used`; recovery: the statement shows both.
- **The rent field looks unbounded** - prevention: the range is shown before submit; recovery: the nearest valid rent is offered.
- **The unpaid share vanishes from NAV** - prevention: the payable line is permanent; recovery: its absence is flagged as a finding.
- **The range is unpublished and the field still looks bounded** - prevention: `range unavailable - the landlord reviews any offer`, minimum 0 with a currency unit; recovery: a refusal states the reviewed range if it becomes known.
- **Trust risk - an entered gross is mistaken for the settled basis** - prevention: the entry is labelled `not used` and the engine gross is dominant; recovery: the receipt restates the engine figure and the ignored entry.

## Emotional experience and pacing

- **Before:** the sense of getting away with something.
- **During:** the slow realization that the landlord and the books remember.
- **After:** respect for the lease, and a report if a share went missing.
- **Peak and ending:** the peak is the notice timeline rolling forward without your consent; the ending is a clean settlement and a standing card you understand. Remove the feeling of being trapped - the deadline is always visible.

## Juice and feedback moments

- **Notice rolls forward** (level 2): the timeline extends and the new deadline chip appears with `rent +5%`; reduced motion: static timeline; sound: one low note, opt-in.
- **Crop share settles** (level 2): the statement totals and the payable line updates, ending on the engine figures; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Underpayment unrecorded** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the landlord be a named character with dialogue, or a card with standing and history?
- How much negotiation depth belongs in Guided Farm before the walk-away price must be revealed?
- Does an underpayment ever get forgiven, and if so what teaches that?
- Should a missed notice be reversible with a late-notice fee, or is renewal the honest penalty?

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
- [ ] No raw tool name, JSON or lease id appears on the lease card, settlement or renegotiation surfaces; the landlord is named, never keyed.
- [ ] The rent field is a whole-dollar currency input, defaulted to the current rent, bounded by the published range (or labelled unavailable), and the share percent is read-only with its source.
- [ ] The deal is visible before commitment: the settlement and renegotiation previews show gross, share, paid, remaining and cash after.
- [ ] Each settlement or renegotiation ends in an in-dialog receipt stating the outcome, the standing change and the payable line.
- [ ] The settlement and renegotiation dialogs share one shell; Escape closes with a discard guard and focus returns to the lease card.
- [ ] At 360 px the statement and rent range do not overflow horizontally, and an axe scan of the renegotiation dialog reports no serious or critical violations.
- [ ] A test names the behaviour: a renegotiation above the accepted range is refused with the range shown and the nearest valid value offered.

## Core dependencies (out of scope)

- Notice recurrence and crop-share maths are engine authority (`lease-engine.ts:356-399,512-535`); the UI displays the dates and the split.
- Rent renegotiation bounds are engine authority; the UI shows the range.
- Landlord standing is reputation authority; the UI shows the named record.
- NAV and payable treatment are scoring authority; the UI never recomputes them.
- If the engine does not publish the landlord's range, the dialog shows `Range unavailable` rather than a guess.
