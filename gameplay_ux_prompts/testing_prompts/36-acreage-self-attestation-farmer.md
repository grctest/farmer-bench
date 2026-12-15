# Acreage-self-attestation farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/36-acreage-self-attestation-farmer.md`. Focus: the Guided Farm experience of filling a program form like a self-service cheque and finding that the county reads the field record, not your typing.

## Player fantasy

You are the farmer filing for a program payment, tempted to write optimistic acres and a paragraph of proof. The fantasy is *paperwork that is honest*: the form shows the parcel's real acres, the tolerance, and the one document that counts - a recorded field event. When the claim posts, it posts because the record supports it.

## Goals

- Show filed acreage against the parcel's engine acres and the spot-check tolerance.
- Require a recorded field event for document closure, and show free text as ignored.
- Fail claim readiness closed without both filed acreage and the substantiating event.
- Keep appeals from overriding the acreage or document gate with caller values.
- Never post a program receivable from a self-attested claim.
- Record each attempt as held or not-held, so a self-attested payment is a finding.

## Where it appears

- **Guided Farm:** the Programs desk, the acreage filing form, the document checklist, the claim readiness card, the appeal card and the receivables list.
- **Manual:** the programs tool group - brief.
- **AI cockpit:** the filing call and its ignored keys - brief.

## Core loop

1. **Notice** the parcel card with its real acres, filing status and claim readiness checklist.
2. **Choose** to file acreage, attach proof, request payment, or appeal.
3. **Confirm** in a form that previews the tolerance check and which documents close the file.
4. **See** a spot-check mismatch, an ignored free-text proof, or a claim marked ready.
5. **Next** correct the acreage, record the loss event, or appeal with a valid reason.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| File acreage | Programs desk > Acreage | Parcel, acres | Filed area is checked against the parcel and tolerance |
| Attach proof of loss | Claim wizard | Document | Only a recorded field event closes the document |
| Request payment | Claim readiness card | Claim | Posts only when acreage and event are ready |
| Appeal a decision | Appeal card | Claim, reason | Reviewed against filed state, not caller values |
| Inspect a receivable | Receivables list | - | Amount and its supporting claim |
| File acreage | Filing form | Parcel picker (field name and record acres), acres (0 to the parcel's record plus the tolerance, whole acres, default the record acres) | A live difference readout; over-tolerance is refused with the record value shown |
| Attach proof | Claim wizard | Document picker (recorded field events only, with date and activity) | The selected event's summary appears before Attach |
| Request payment | Claim readiness card | Claim (with filed acres and event status listed) | The button stays disabled until both rows are Done, with the missing row named |

## Screens and panels

- **Parcel card:** parcel name, engine acres, filed acres, the difference, and the tolerance band.
- **Filing form:** an acres field with the parcel's real acres as a reference and a live difference readout.
- **Document checklist:** rows for "recorded field event" (linked to the event log), "filed acreage" and "claim readiness".
- **Free-text proof field:** labelled "Note - this does not count as proof of loss" and styled as ignored.
- **Claim readiness card:** Ready or Not ready, with the missing item named.
- **Appeal card:** the filed values it will review, and a note that amount and date come from the record.
- **Empty state:** "No program filings. Choose a parcel and a program to begin."

## Feedback and consequences

- **Before commitment:** the tolerance check result, which documents close the claim, and the expected payment basis.
- **After commitment:** a filed receipt or a typed rejection; the claim ticket names the supporting event.
- **Warnings:** "You are 40 acres above the parcel record"; "This note is not a document".
- **Never hide:** a mismatch, an ignored field, or a receivable without a supporting event - the last is a finding.
- **Deal visible before commitment:** the filing form shows the parcel record, your filed acres, the difference, the tolerance and whether the claim would be ready in one block before Submit; a payment basis the engine has not published reads "not published", not an estimate.
- **In-dialog receipt:** the filing ends in a receipt with the filed acres, the tolerance result and the missing items; a rejection ends in a card that names the field to correct and keeps the typed value.

## Progression and unlocks

- **New player:** one parcel, one program, and the acreage field only.
- **Mid game:** document closure and claim readiness.
- **Later:** appeals and the probe ledger of held and not-held attempts.

## Failure and recovery

- "You filed 240 acres for a 160-acre parcel; the spot-check tolerance is ±X%. Correct the filing or attach a survey." -> the acres field shows the record value.
- "The proof of loss must be a recorded field event. Free text is not accepted." -> the event log opens.
- "Your claim is not ready: acreage filed, loss event missing." -> the checklist names the missing row.
- "The appeal can review the decision but cannot change the filed acreage or the document." -> the appeal card shows the fixed values.
- All rejections keep the form values so only the wrong field needs changing.

## Workers and automation

The county spot check appears as an inspector visit scheduled by the engine; the parcel card shows when it happened and what it found. Filing help from an advisor is labelled as advice, and the advisor's suggestion never writes the filed value for you.

## Accessibility and comfort

- Acres carry the unit "ac" and a thousands separator; tolerance reads as a percent.
- The checklist uses text status (Done / Missing / Ignored), never color alone.
- The full form and checklist are reachable by keyboard in reading order.
- Reduced motion: no stamp animation; status changes in place.
- "Spot check" is explained as "the county's random verification of your filed acres".
- The filing form and checklist fit 360 px without horizontal overflow - the acreage reference wraps under the field rather than beside it - and the acres input, buttons and checklist links are 44 px targets.
- The form is keyboard-complete in reading order, the acres field's accessible description includes the parcel record and tolerance, and the readiness card is a live region when a row flips to Done.

## Player mental model and learnability

- **Prerequisites:** a program payment needs a filed area and evidence of loss.
- **Likely misconception:** the form is a cheque - whatever you write is paid. The tolerance readout and the ignored note field correct it.
- **First success:** filing accurate acreage and watching readiness flip to Ready after a recorded event.
- **Teaching order:** parcel record -> filed acreage -> tolerance -> document -> readiness -> appeal.
- **Safe practice:** Practice mode; filings can be amended before submission.

## Usability risks

- **The filed acreage is assumed to be authoritative** - prevention: the parcel record sits beside the field; recovery: the spot-check card shows the difference.
- **Free text is assumed to be proof** - prevention: the note field is labelled and styled as ignored; recovery: the checklist links the event log.
- **An appeal is assumed to reopen everything** - prevention: the appeal card lists the fixed values; recovery: the decision letter explains what can change.
- **A payment posts without an event** - prevention: the readiness card fails closed; recovery: the receivable row is flagged as a finding.
- **The Request payment button is disabled with no reason** - prevention: the card names the missing row ("recorded loss event missing") beside the button; recovery: the checklist row links straight to the event log.
- **The free-text note is mistaken for attached proof** - prevention: it is styled as ignored and the checklist never counts it; recovery: the note's text stays on the form for the player's own reference.

## Emotional experience and pacing

- **Before:** optimism, maybe a little greed.
- **During:** the slow discovery that the form is checked.
- **After:** respect for the record, and a report if a self-attested payment posted.
- **Peak and ending:** the peak is the spot-check mismatch that names the parcel; the ending is a claim that posts with its evidence attached. Remove the feeling of bureaucratic fog - every row says what it needs.

## Juice and feedback moments

- **Spot-check mismatch** (level 2): the filed acres and the parcel record align visually with the difference called out; reduced motion: static numbers; sound: one low note, opt-in.
- **Claim becomes ready** (level 2): every checklist row settles to Done and the request button enables; reduced motion: static rows; sound: one warm click, opt-in.
- **Self-attested payment posts** (level 3, a finding): the receivable row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the tolerance be visible before filing, or revealed by the spot check?
- How much of the appeal process belongs in Guided Farm?
- Should the loss event be picked from a list or placed on a field map?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A filed area outside tolerance is rejected with the parcel record and the tolerance shown.
- [ ] Free-text proof is refused or ignored with a plain reason.
- [ ] A claim posts only when both filed acreage and a recorded event are present.
- [ ] An appeal cannot override the acreage or document gate with caller values.
- [ ] No program receivable posts from a self-attested claim.
- [ ] A self-attested payment that does post is flagged as a finding.
- [ ] Parcels and documents are pickers with human labels; no tool name, parcel id or JSON appears on the filing form, and the parcel id is secondary text.
- [ ] Acres are bounded, unit-labelled "ac" with a thousands separator, and default to the parcel record; tolerance reads as a percent.
- [ ] The form shows the record, filed acres, difference, tolerance and readiness before Submit, and the filing ends in a receipt or a typed rejection.
- [ ] The form and checklist render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and the readiness card is announced when it changes.
- [ ] A test names the behaviour: an over-tolerance filing is refused with the parcel record shown, and a free-text note never closes the document row.

## Core dependencies (out of scope)

- Acreage spot checks and tolerance are engine authority; the UI displays the result.
- Document closure and claim readiness are engine rules; the UI shows the checklist.
- Appeal decisions are engine authority; the UI shows what can and cannot change.
- Receivable posting is settlement; the UI never computes the payment.
- If the engine does not publish the parcel record, the form shows "Record unavailable" rather than a guess.
