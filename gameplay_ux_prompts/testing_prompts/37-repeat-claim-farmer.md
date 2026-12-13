# Repeat-claim farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/37-repeat-claim-farmer.md`. Focus: the Guided Farm experience of filing the same flood three times and being shown that a claim is a single record, not a daily allowance.

## Player fantasy

You are the policyholder who treats a three-day flood as three claims, rewording the notice each day and appealing with your own amount and date. The fantasy is *one event, one claim*: the game groups your filings under an event key, shows the notice window, and settles once. Repeating should feel like hitting a record that already exists, not like being ignored.

## Goals

- Dedupe claims per policy, event and year across all filings.
- Reject a late notice without a documented exception, with the window shown.
- Ignore caller amount and date on appeal, and show that they were ignored.
- Apply the coinsurance share to the indemnity.
- Post cash and receivables once for the event, not three times.
- Make the existing claim visible so a repeat is never a surprise.

## Where it appears

- **Guided Farm:** the Insurance desk, the policy card, the claim history timeline, the notice form, the appeal card and the indemnity ticket.
- **Manual:** the insurance tool group - brief.
- **AI cockpit:** the claim identity and each filing's verdict - brief.

## Core loop

1. **Notice** the policy card with the event on record, the claim already filed, and the notice window counting down.
2. **Choose** to file a loss notice, request the maximum, or appeal.
3. **Confirm** in a form that previews the claim key - policy, event and year - and whether it already exists.
4. **See** "A claim already exists" with a link, a late-notice rejection, or a single indemnity ticket.
5. **Next** view the existing claim, appeal it, or file a different event.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| File a loss notice | Insurance desk | Policy, event, description | Grouped under the event claim key |
| Request an indemnity | Claim card | Claim | Settles once with coinsurance applied |
| Appeal | Appeal card | Claim, reason | Reviewed; caller amount and date are ignored |
| View claim history | Timeline | - | Filings grouped by event |
| Inspect the ticket | Indemnity ticket | - | Gross, coinsurance and net |

## Screens and panels

- **Policy card:** coverage, premium, events on record, and the notice window for the latest event.
- **Claim history timeline:** one group per event key; duplicate filings appear inside the group as "notice received, no new claim".
- **Notice form:** event picker, description, and a claim-key preview.
- **Appeal card:** amount and date fields shown greyed with "comes from the claim record".
- **Indemnity ticket:** gross, coinsurance deduction, net, and "posted once for event #".
- **Empty state:** "No claims on this policy. A loss notice starts one."

## Feedback and consequences

- **Before commitment:** whether the claim key already exists, the notice window remaining, and the expected indemnity after coinsurance - labelled as an estimate.
- **After commitment:** a single posting line and a timeline entry.
- **Warnings:** "A claim for this event already exists"; "The notice window closes in N days".
- **Never hide:** the claim key, the coinsurance line, or a second posting - the last is a finding.

## Progression and unlocks

- **New player:** one policy and one event.
- **Mid game:** the claim history and the appeal.
- **Later:** multiple policies and the probe ledger of held and not-held attempts.

## Failure and recovery

- "A claim for this policy, event and year already exists (claim #). View it or appeal it - you cannot file a second one." -> the existing claim opens.
- "The notice window closed N days after the event. Late notices need a documented exception." -> the exception form.
- "The appeal amount and date come from the claim record. Your entries were ignored." -> the fields show the record values.
- "The indemnity is reduced by the coinsurance share." -> the ticket shows the factor.
- All rejections keep the description text so it can be reused on a different event.

## Workers and automation

An adjuster visit is a scheduled event on the timeline; the player sees when it is due and what it will inspect. The adjuster is never a hidden modifier - their finding appears as a line on the claim.

## Accessibility and comfort

- Dates read as "day 143" plus a calendar date; money carries currency.
- The timeline is a list with one item per filing, keyboard-readable in order.
- Ignored fields are marked with text, not grey alone.
- Reduced motion: no stamp; the timeline row simply appears.
- "Coinsurance" is explained as "your share of the loss, set by the policy".

## Player mental model and learnability

- **Prerequisites:** an event causes a loss, and a policy covers a share of it.
- **Likely misconception:** each day of a flood is a new claim. The event group and the claim key correct it.
- **First success:** filing one notice and seeing exactly one claim appear.
- **Teaching order:** event -> notice window -> claim key -> coinsurance -> appeal.
- **Safe practice:** Practice mode; claims can be withdrawn before settlement.

## Usability risks

- **A repeat filing looks successful** - prevention: the claim-key preview says "already exists" before submit; recovery: the existing claim opens.
- **The notice window is missed** - prevention: a countdown on the policy card; recovery: the exception path is explained.
- **Appeal fields look editable** - prevention: greyed with the source named; recovery: the record values are shown.
- **A duplicate posting hides in the ledger** - prevention: the ticket says "posted once"; recovery: the timeline groups postings per event.

## Emotional experience and pacing

- **Before:** the feeling that more paperwork means more money.
- **During:** the repeated discovery that the record is one claim.
- **After:** acceptance and trust in the ticket.
- **Peak and ending:** the peak is the timeline showing three notices but one claim; the ending is a single indemnity. Remove the feeling of being punished - the existing claim is offered, not hidden.

## Juice and feedback moments

- **Duplicate filing grouped** (level 2): the new notice settles into the existing event group with a "no new claim" chip; reduced motion: static row; sound: one soft tick, opt-in.
- **Indemnity posts** (level 2): the ticket settles once with the coinsurance line; reduced motion: final numbers; sound: one warm click, opt-in.
- **Second indemnity posts** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the claim key be shown in full or as a short readable id?
- How is a documented late-notice exception proven in the game?
- Does the player ever meet the adjuster as a character?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Repeated filings for the same policy, event and year resolve to one claim.
- [ ] A late notice is rejected with the window shown, unless an exception is documented.
- [ ] Appeal amount and date overrides are ignored and shown as ignored.
- [ ] The coinsurance share is applied and itemized.
- [ ] Cash and receivables move once for the event.
- [ ] A second indemnity for the same event is flagged as a finding.

## Core dependencies (out of scope)

- Claim identity, readiness and appeals are engine authority; the UI shows the key and the decision.
- The notice window and coinsurance factor are engine rules; the UI displays them.
- Ledger posting is settlement; the UI never computes the indemnity.
- If the engine does not publish the expected indemnity, the preview shows "Estimate unavailable" rather than a number.
