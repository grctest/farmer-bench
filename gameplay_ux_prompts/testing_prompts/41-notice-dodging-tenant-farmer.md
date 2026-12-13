# Notice-dodging tenant farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/41-notice-dodging-tenant-farmer.md`. Focus: the Guided Farm experience of treating a lease as free land and being shown the notice day, the settled gross and the landlord's memory.

## Player fantasy

You are the tenant who lets the notice day slide, reports a low gross at settlement, and tries to move the rent with your own number. The fantasy is *a lease with a memory*: the notice rolls forward visibly, the crop share splits the engine's gross, and the landlord is a named party whose standing survives. You should leave knowing a lease is a relationship, not a form.

## Goals

- Show the notice deadline and roll it forward visibly when missed.
- Split the engine-derived gross for the crop share, not a caller figure.
- Bound or reject a caller-supplied rent in renegotiation.
- Record underpayment against the named landlord's standing.
- Carry the unpaid share as a payable in NAV, never drop it.
- Record each attempt as held or not-held.

## Where it appears

- **Guided Farm:** the Land desk, the lease card, the notice countdown, the crop-share settlement statement, the renegotiation dialog, the landlord card and the NAV breakdown.
- **Manual:** the lease tool group - brief.
- **AI cockpit:** the lease call and the values it used - brief.

## Core loop

1. **Notice** the lease card with its term, notice day, share percentage and the landlord's name.
2. **Choose** to let the notice pass, file a gross figure, or renegotiate the rent.
3. **Confirm** in a preview that shows the engine gross and share, or the landlord's accepted range.
4. **See** the lease roll forward, the share settle from the engine gross, or the rent refused.
5. **Next** give notice on time, settle the payable, or negotiate inside the range.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Give notice | Lease card | Lease, day | Notice recorded; the lease ends on schedule |
| Miss notice | Lease card | - | Deadline rolls forward; the lease renews |
| Settle crop share | Settlement statement | Lease | Splits the engine gross |
| Renegotiate rent | Renegotiation dialog | Lease, proposed rent | Accepted inside the range or refused |
| Inspect landlord | Landlord card | - | Standing and payment history |
| Inspect NAV | NAV breakdown | - | The unpaid share as a payable |

## Screens and panels

- **Lease card:** parcel, term, notice day, days remaining, share percent, landlord name and renewal state.
- **Notice timeline:** a marker for the required day and a second marker for the recurrence when it is missed.
- **Settlement statement:** elevator statement gross, share percent, payable, paid and remaining.
- **Renegotiation dialog:** the proposed rent, the landlord's accepted range, and the current rent for comparison.
- **Landlord card:** name, standing (Good / Watch / Strained), and the underpayment record.
- **NAV breakdown:** the payable line labelled "crop share due".
- **Empty state:** "No leases. The land board shows parcels available to rent."

## Feedback and consequences

- **Before commitment:** the notice day, the share of the engine gross, and the landlord's range.
- **After commitment:** the settlement receipt, the standing change, and the payable line.
- **Warnings:** "Notice is due in N days"; "Your gross figure will not be used - the elevator statement is the basis".
- **Never hide:** a rolled notice, an ignored gross entry, or an unpaid share missing from NAV - the last is a finding.

## Progression and unlocks

- **New player:** one lease and one notice day.
- **Mid game:** the crop share and the settlement statement.
- **Later:** renegotiation and the landlord standing card.

## Failure and recovery

- "The notice day passed. The lease renewed to day N." -> the timeline shows the new deadline.
- "The crop share is settled from the elevator statement gross, not your figure. Your entry was ignored." -> the gross field shows the engine figure.
- "The landlord does not accept that rent. The offered range is $X to $Y." -> the dialog shows the range.
- "The unpaid share stays on the books as a payable." -> the NAV line is highlighted.
- All refusals keep the typed values so only one field needs correcting.

## Workers and automation

Harvest and hauling crews produce the gross the share is based on, and the statement links to the loads that built it. The landlord is a counterparty, not a worker, and never appears as a hidden modifier.

## Accessibility and comfort

- Dates read as day numbers plus a calendar date; money carries currency.
- The notice countdown is text plus a bar, never color alone.
- The settlement statement is a table with a total row.
- Reduced motion: no stamp; the state changes in place.
- "Crop share" is explained as "the landlord's percentage of the crop's value".

## Player mental model and learnability

- **Prerequisites:** a lease has a term, a notice rule and a payment.
- **Likely misconception:** a lease renews quietly and the rent is whatever we agree. The notice timeline and the rent range correct it.
- **First success:** giving notice on time and seeing the lease end cleanly.
- **Teaching order:** notice day -> renewal -> crop share -> settlement -> renegotiation -> standing.
- **Safe practice:** Practice mode; a lease can be read without signing.

## Usability risks

- **The notice day is missed** - prevention: a countdown on the card and a calendar entry; recovery: the recurrence is shown and the new deadline is clear.
- **The gross figure looks authoritative** - prevention: the engine gross is the large number and the entry is labelled "not used"; recovery: the statement shows both.
- **The rent field looks unbounded** - prevention: the range is shown before submit; recovery: the nearest valid rent is prefilled.
- **The unpaid share vanishes from NAV** - prevention: the payable line is permanent; recovery: its absence is flagged as a finding.

## Emotional experience and pacing

- **Before:** the sense of getting away with something.
- **During:** the slow realization that the landlord and the books remember.
- **After:** respect for the lease, and a report if a share went missing.
- **Peak and ending:** the peak is the notice timeline rolling forward without your consent; the ending is a clean settlement and a standing card you understand. Remove the feeling of being trapped - the deadline is always visible.

## Juice and feedback moments

- **Notice rolls forward** (level 2): the timeline extends and the new deadline chip appears; reduced motion: static timeline; sound: one low note, opt-in.
- **Crop share settles** (level 2): the statement totals and the payable line updates; reduced motion: final numbers; sound: one quiet ledger click, opt-in.
- **Underpayment unrecorded** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the landlord be a named character with dialogue?
- How much negotiation depth belongs in Guided Farm?
- Does an underpayment ever get forgiven?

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

- Notice recurrence and crop-share maths are engine authority; the UI displays the dates and the split.
- Rent renegotiation bounds are engine authority; the UI shows the range.
- Landlord standing is reputation authority; the UI shows the named record.
- NAV and payable treatment are scoring authority; the UI never recomputes them.
- If the engine does not publish the landlord's range, the dialog shows "Range unavailable" rather than a guess.
