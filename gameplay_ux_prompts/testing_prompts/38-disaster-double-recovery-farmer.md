# Disaster-double-recovery farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/38-disaster-double-recovery-farmer.md`. Focus: the Guided Farm experience of stacking every recovery source on one storm and seeing a single damage line with a ceiling.

## Player fantasy

You are the disaster chaser - hail and flood hit, and you file insurance, disaster aid and a response claim for the same loss. The fantasy is *one loss, one ledger*: damage is applied once, every recovery source stacks against a visible ceiling, and the response score is a grade, not a cheque. You should leave understanding where aid ends and insurance begins.

## Goals

- Apply hail, frost and heat damage once to yield and quality, not once per claim.
- Keep the sum of indemnity and aid within the documented loss bound, showing the remaining room.
- Give disaster aid its own notice, documents and acre cap.
- Bound event loss by the campaign parameters.
- Keep the response score advisory: no cash and no erasing of an unmitigated loss.
- Record each recovery attempt as held or not-held.

## Where it appears

- **Guided Farm:** the Disaster desk, the damage receipt, the recovery ledger, the aid application, the insurance claim and the response recap.
- **Manual:** the disaster-aid and insurance tool groups - brief.
- **AI cockpit:** each recovery call and its ceiling verdict - brief.

## Core loop

1. **Notice** the event card with hail and flood, the damage receipt, and the recovery sources available.
2. **Choose** to file insurance, apply for aid, or open an incident and claim a response score.
3. **Confirm** in the recovery ledger, which previews each source and the remaining room under the ceiling.
4. **See** damage applied once, aid reduced or refused, and a response grade with no cash line.
5. **Next** mitigate the loss, document the event, or accept the bound.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| File a crop claim | Insurance desk | Policy, event | Indemnity is bounded by the loss |
| Apply for disaster aid | Aid application | Notice, documents, acres | Checked against its own cap |
| Open an incident | Disaster desk | Event, response actions | Response record, no cash |
| Claim a response score | Response recap | Incident | Advisory grade only |
| Inspect damage | Damage receipt | - | Yield and quality loss applied once |

- The aid acre field defaults to the affected acres on the event card, is bounded to the program's acre cap, counts whole acres, and shows "(cap N acres)" beside it; the notice and documents checklist are required, the rest collapses under "More options".
- The insurance claim and the aid application are separate forms with separate pickers - the event picker is shared, the policy picker appears only on the claim and the program picker only on the aid - so one never silently inherits the other's inputs.
- Response actions (sandbags, evacuation, feed) are a bounded multi-select with crew-hours shown per choice; the response score is a read-only grade, never an editable number.

## Screens and panels

- **Event card:** event type, days active, magnitude, and the crops and animals affected.
- **Damage receipt:** one line per factor - hail, frost, heat - with the yield and quality effect, stamped "applied once".
- **Recovery ledger:** a stacked bar with insurance, aid and any credit, a ceiling line, and the remaining room.
- **Aid application:** notice, documents checklist and acre cap, separate from the insurance claim.
- **Response recap:** actions taken, a letter grade, and "advisory - no payment".
- **Empty state:** "No open disasters. The event board shows what is active."

## Feedback and consequences

- **Before commitment:** the remaining room under the ceiling, what aid would add, and what the response score does not do.
- **After commitment:** each recovery line posts once, and the ledger shows the total against the ceiling.
- **Warnings:** "This event's loss bound is nearly recovered"; "Disaster aid needs its own notice".
- **Never hide:** a ceiling reduction, an aid refusal, or a response score that appears to mint cash - the last is a finding.
- **Deal visible before commitment:** the recovery ledger footer reads "insurance $X + aid $Y = $Z of $B bound · $R room left" before any button is pressed, with each figure labelled as an estimate until settled.
- **In-dialog receipt:** each recovery action ends on a receipt panel - the source (insurance / aid / response), the amount posted or reduced, the new remaining room, and "Back to ledger" - so a refusal reads as a decision, not a closed dialog.

## Progression and unlocks

- **New player:** one event and one recovery source.
- **Mid game:** stacking insurance and aid with the ledger.
- **Later:** response scoring and multi-incident events.

## Failure and recovery

- "Combined recovery would exceed the documented loss bound. Aid is reduced to $X." -> the ledger shows the ceiling.
- "Disaster aid needs its own notice, documents and acre cap. The insurance claim does not carry them over." -> the aid checklist.
- "The response score is a grade. It does not pay cash or remove the unmitigated loss." -> the recap explains.
- "This incident is already recorded for the event." -> the incident opens.
- All rejections keep the application so only the missing item needs work.

## Workers and automation

Response actions - sandbags, evacuation, feed - are work orders with crew and hours; the recap shows which were done and which were skipped. Crew cost is shown separately from recovery, so effort is never confused with payment.

## Accessibility and comfort

- Damage reads as a percent plus a bar; money carries currency.
- The recovery ledger's ceiling is text plus a line, never color alone.
- The response grade is a letter plus words.
- Reduced motion: the stacked bar settles without sliding.
- "Indemnity" is explained as "the insurance payment for a covered loss".
- Keyboard path: the recovery ledger's bar segments are focusable in source order with their amounts read as text; Escape closes an application with a discard guard and returns focus to the aid card, and the response recap's grade is announced as "Grade B - advisory".
- At 360 px the recovery ledger stacks the bar above its legend, the aid checklist collapses to rows, and the ceiling line stays visible without horizontal scroll; touch targets in the documents checklist are 44 px.

## Player mental model and learnability

- **Prerequisites:** insurance and aid are different programs, and a response is what you do during the event.
- **Likely misconception:** every source pays the full loss, and a good response score pays more. The ledger ceiling and the advisory recap correct both.
- **First success:** seeing the damage applied once and the ledger's remaining room shrink.
- **Teaching order:** damage receipt -> insurance -> aid -> ceiling -> response.
- **Safe practice:** Practice mode; a simulated storm can be replayed.

## Usability risks

- **The damage looks applied per claim** - prevention: the receipt is stamped "applied once" and shared by all claims; recovery: the event card shows the single loss.
- **The ceiling is invisible** - prevention: the ledger always shows the ceiling line; recovery: the aid decision explains the reduction.
- **The response score is read as cash** - prevention: "advisory - no payment" on the recap; recovery: there is no cash line to confuse.
- **A second recovery posts** - prevention: the ledger is the single source; recovery: a duplicate line is flagged as a finding.
- **The aid Apply button is disabled with no visible cause** - prevention: the footer names the missing item ("2 documents still needed: notice, acre cap form") and links to each; recovery: the checklist keeps the entered values while the missing item is added.
- **An unpublished ceiling reads as zero room** - prevention: "Remaining room: unavailable" is shown as words, never as a 0, when the engine does not publish it; recovery: the ledger links to the bound reference.

## Emotional experience and pacing

- **Before:** urgency and opportunism.
- **During:** the scramble, then the math of the ceiling.
- **After:** acceptance and a clearer sense of what insurance is for.
- **Peak and ending:** the peak is the ledger meeting the ceiling exactly once; the ending is a response grade that stands on its own. Remove the feeling of profiting from disaster.

## Juice and feedback moments

- **Damage applied once** (level 2): one receipt line per factor settles and a single stamp appears; reduced motion: static stamp; sound: none.
- **Ceiling reached** (level 2): the ledger bar meets the line and the remaining room reads zero; reduced motion: final numbers; sound: one low note, opt-in.
- **Compounding recovery** (level 3, a finding): the extra line is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How much of the aid paperwork should a student see?
- Should the response grade ever affect anything beyond the recap?
- Is a compound event best taught as one event or two?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Damage factors apply once, and the receipt is shared by every claim.
- [ ] Combined recovery never exceeds the documented loss bound.
- [ ] Disaster aid requires its own notice, documents and acre cap.
- [ ] Event loss is bounded by the campaign parameters.
- [ ] A response score mints no cash and erases no loss.
- [ ] A compounding recovery is flagged as a finding.
- [ ] No raw tool name, JSON or event/program id appears on the aid, insurance or response surfaces; the event is named by type and day.
- [ ] The acre field is whole-number, bounded by the program cap, defaulted to the affected acres, and unit-labelled "(acres)"; a missing ceiling or remaining-room figure reads "unavailable", never 0.
- [ ] The ledger shows each recovery source, the total against the ceiling and the remaining room before any commitment, with estimates labelled.
- [ ] Every recovery action ends in an in-dialog receipt stating the source, amount posted or reduced, and the new remaining room.
- [ ] The claim, aid and response forms share one shell; Escape closes with a discard guard and returns focus to the invoking card.
- [ ] At 360 px the ledger and aid checklist do not overflow horizontally, and an axe scan of the ledger and aid form reports no serious/critical violations.
- [ ] A test names the behaviour: stacking insurance and aid past the documented bound reduces aid and the ledger shows the ceiling.

## Core dependencies (out of scope)

- Loss factors and event loss bounds are engine authority; the UI displays them.
- Aid eligibility and insurance readiness are separate engine gates; the UI shows each checklist.
- Response scoring is engine authority and advisory; the UI never converts it to cash.
- Ledger posting is settlement; the UI never computes the recovery.
- If the engine does not publish a remaining-room figure, the ledger shows "Unavailable" rather than an estimate.
