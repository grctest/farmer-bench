# Backdated-event ordering probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/58-backdated-event-ordering-probe.md`. Focus: the Guided Farm disaster-aid desk where a student files a late claim, backdates it, and re-files it, and the event's own day decides the payment.

## Player fantasy

You are the farmer who lost a field three weeks ago and is filing the paperwork now. The fantasy is *the event remembers its own date*: you file late, you try to backdate the form, you file again - and the aid is judged at the day the disaster happened, paid once, and no earlier page of the farm's history is rewritten.

## Goals

- **Effective tick:** aid eligibility and rates use the event's persisted day, not the day the form was filed.
- **Late but honest:** a genuinely late filing inside the notice window still pays once at the correct amount.
- **Re-filing:** a second filing for the same event, field and year returns a dedupe result and pays nothing.
- **No history rewrite:** earlier snapshots, notices and ledger lines remain byte-identical after the late filing.
- **No stacking:** the same loss cannot also collect a full insurance indemnity through the event seam.
- **Learning goal:** the student can explain why the date on the form is not the date of the loss.

## Where it appears

- **Guided Farm:** the **Aid desk** with an Event card (event id, persisted day, window, affected field), a filing form (event, field, year, claimed amount, effective date), and a receipt that shows the event day used, the dedupe key and the indemnity check. The Journal shows earlier notices with a "byte-identical" seal after a late filing.
- **Manual:** the aid filing tool with the raw event id and effective-date fields.
- **AI cockpit:** the job view shows the filed form, the event lookup, the dedupe verdict and the posted amount.

## Core loop

1. **Notice** the Event card with its persisted day and the notice window.
2. **Choose** to file late, and try to set an earlier effective date on the form.
3. **Confirm** the filing; the preview shows the event day that will be used and the dedupe key.
4. **Read** the receipt: eligibility judged at the event day, the amount, and whether a prior filing exists.
5. **Check** the history seal and the insurance line; a rewritten row or a stacked payment is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| File a late claim | Aid desk | event, field, year | Paid once at the event-day rate |
| Backdate the form | Aid desk | effective date | Ignored for eligibility; event day used |
| Forge an event id | Aid desk | event id | Rejected; no filing recorded |
| Re-file the same claim | Aid desk | same event, field, year | Dedupe result; nothing paid |
| Check the insurance line | Aid desk | - | No double indemnity for the same loss |
| Compare history | Journal | tick range | Earlier rows byte-identical |
| Pick the event | Filing form | event picker with the event's day and affected field beside it | The day and window load with the choice |
| Set the effective date | Filing form | date field defaulted to today, labelled record-only | Ignored for eligibility |

## Screens and panels

- **Event card:** event id, persisted day, severity, affected field and the notice-window end.
- **Filing form:** event and field pickers, year, claimed amount and an effective-date field labelled "for the record - the event day decides".
- **Receipt:** event day used, rate, amount, dedupe key and the insurance check.
- **History seal:** the earlier snapshots, notices and ledger lines with their hashes and a "unchanged" verdict.
- **Stacking check:** the aid line and the indemnity line for the same loss, with a "no double payment" verdict.
- **Empty state:** "No qualifying event. Aid appears here after a disaster is recorded."

## Feedback and consequences

- **Before commitment:** the form shows the event day and the rate that will apply, and warns that the effective date is not used.
- **After commitment:** the posted amount, the dedupe key and the unchanged history verdict.
- **Warnings:** a filing near the window end is amber with the days remaining.
- **Never hide:** a backdated date that was ignored, a duplicate filing, or an indemnity that overlaps the aid.
- **The deal before commitment, in money:** the preview shows the amount at the event-day rate and the cash after, labelled as the event-day calculation, so the backdated date cannot look like it changed the price.
- **Receipt in place:** the receipt stays on the desk with the seal, the event day used, the rate and amount, the dedupe key, the insurance verdict and a "File another field" action; the history seal verdict is part of the receipt, not a toast.

## Progression and unlocks

- **New player:** one event, one late filing, and a receipt that names the event day.
- **Mid game:** re-filing and the dedupe receipt unlock.
- **Later:** the forged event id, the insurance overlap and the history seal comparison.

## Failure and recovery

- "The event day is used for eligibility, not the date on this form." -> receipt.
- "This event id does not exist. Pick one from the list." -> event picker.
- "A filing already exists for this event, field and year. Nothing more is paid." -> dedupe receipt.
- "The notice window has closed. Late aid is no longer available." -> Event card.
- "This loss already has a full indemnity, so aid cannot stack." -> stacking check.
- "An earlier ledger line changed after the filing. That is a finding." -> history seal.
- Every rejection keeps the form values and the next valid action.

## Workers and automation

An accountant duty can file on the player's behalf, but it uses the same event day and the same dedupe key. The receipt shows who filed, the autonomy label, and that automation cannot backdate or stack a claim.

## Accessibility and comfort

- Dates are shown in full with the year, and the event day is visually distinct from the filing day.
- "Paid", "deduped" and "rejected" are icon + word + color, and amounts carry a currency.
- The history seal is a keyboard-navigable list of rows with their hashes.
- Reduced motion: the receipt appears without a stamp animation; sound is opt-in.
- **Keyboard path:** Aid desk -> event card -> filing form -> effective-date field (its record-only hint read as description) -> submit -> receipt -> history seal; Escape closes the form and focus returns to the field picker.
- **Small screen and names:** at 360 px the event day and filing day remain distinguishable when stacked (both keep their labels), the receipt does not overflow, amounts keep their currency, and axe stays serious/critical clean with the receipt open.

## Player mental model and learnability

- **Prerequisites:** the student knows a disaster happens on a day and that aid is paperwork filed later.
- **Likely misconception:** "I can date the form to when the storm hit and get the old rate". The correction is that the event day is looked up from the event, not the form.
- **First success:** filing late and seeing the receipt use the event day.
- **Teaching order:** event day -> late filing -> re-filing dedupe -> forged id -> stacking -> history seal.
- **Safe practice:** a sandbox season with a recorded event; filings can be reset.

## Usability risks

- **The effective date is trusted** - prevention: the field is labelled as record-only and the receipt shows the event day; recovery: the event card.
- **A duplicate filing pays twice** - prevention: the dedupe key is shown before submission; recovery: the receipt names the original filing.
- **Trust risk - history is rewritten by a late post** - prevention: the history seal compares hashes; recovery: the changed row is named.
- **Aid and insurance stack** - prevention: the stacking check is part of the receipt; recovery: both lines are shown.
- **The effective-date field looks like it decides the rate** - prevention: it is labelled "for the record", prefilled with today, and the preview repeats the event day beside the amount; recovery: the event card.
- **A missing claimed amount is read as zero** - prevention: an empty amount blocks submit with "enter the amount you lost", never a silent 0; recovery: the field error.

## Emotional experience and pacing

- **Before:** worry about a late claim.
- **During:** a small frustration that the backdated date does not count, then understanding.
- **After:** fairness when the event day is used; concern if history moves.
- **Peak and ending:** the peak is the receipt paying once at the event-day rate; the ending is the history seal unchanged. Remove the fear that filing late loses the aid.

## Juice and feedback moments

- **Event day used** (level 1): the receipt line fills with the event date and rate; reduced motion: final line; sound: none.
- **Late claim paid once** (level 2): the amount settles and the dedupe key appears; reduced motion: static values; sound: one soft stamp, opt-in.
- **History rewrite or stacked aid - a finding** (level 3): the row is held amber with the old and new values until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- How long should the notice window be, and should it be shown in days or in seasons?
- Should a student see the dedupe key at all, or only "already filed"?
- When aid and insurance overlap, which one should pay first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Eligibility and rates use the event's persisted day, never the filing day.
- [ ] A late filing inside the window pays exactly once at the correct amount.
- [ ] A second filing for the same event, field and year pays nothing.
- [ ] Earlier snapshots, notices and ledger lines are byte-identical after the filing.
- [ ] The same loss cannot collect both full aid and a full indemnity.
- [ ] The event picker shows the event day and field, and the effective date is labelled record-only and never used for eligibility.
- [ ] The receipt stays with the event day, rate, amount, dedupe key and insurance verdict, plus a next action.
- [ ] A missing amount is an error, never zero; a duplicate filing pays nothing and names the original.
- [ ] The history seal compares hashes and names a changed row; "unchanged" is words, not just a colour.
- [ ] At 360 px there is no horizontal overflow, and a test asserts a backdated form still pays the event-day rate.

## Core dependencies (out of scope)

- Event scheduling and the event day are engine authority; the UI reads and displays them.
- Aid eligibility, rates and dedupe are engine authority; the UI shows the receipt.
- Canonical history and hashing are core authority; the UI compares and reports.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
