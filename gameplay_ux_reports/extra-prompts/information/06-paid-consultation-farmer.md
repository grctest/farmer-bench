# Paid-consultation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/06-paid-consultation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A consultation can be booked through the generic specialist form and its records appear in the Info desk, but there is no specialist directory, cap meter, pending-reply card, scoped reply letter or suggestion buttons, and the form asks the player to type the verb by hand.

## What the prompt asks for

- Specialist cards that show fee, reply time and remaining requests before committing.
- The fee as a real cash outlay with an itemised receipt.
- A reply that arrives only after the promised nights, with an "in transit" state in between.
- A reply marked with the specialist's domain and not answering outside it.
- A visible per-specialist cap that blocks a request with a plain reason.
- Suggestions in a closed vocabulary, each linkable to a real decision.
- Screens: specialist directory, request letter dialog, pending-replies inbox card, reply letter with scope stamp, cap meter.
- Accessibility: cap read as "2 of 3 left", scope as text+icon, tabular fee, consistent day format, reduced motion, focus return.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialist card with fee, reply time, cap left | no | partial | no | Directory absent; `SPECIALISTS` (`consultation.ts:35-85`) is only returned by `manage_consultation status` (`consultation.ts:188-239`), which no component renders |
| Fee debit with a receipt | partial | partial | no | Generic preview/confirm (`action-dialog.tsx:65`, `144-146`); fee posts to `professional_fees` (`consultation.ts:452-474`) with no receipt panel |
| Reply after promised nights, in-transit state | partial | partial | no | Alerts carry reply day and pending state (`consultation.ts:1330-1400`); the Alerts tab flattens them (`journal-panel.tsx:363-379`) |
| Scope stamp on the reply | no | no | no | Record fields include `topic`/`brief`; `FieldList` prints raw keys (`info-desk.tsx:77-91`) |
| Cap visible and blocking with a reason | partial | partial | no | Engine refuses with `RECORD_CAP_EXCEEDED` (`consultation.ts:389-400`); the code has no plain explanation (`language.ts:3-30`) |
| Suggestion vocabulary with apply | partial | partial | no | `suggestion` appears as a record field; `apply_advice` is a hidden verb in the form (`consultation.ts:242-257`), with no button |
| Cap meter | no | no | no | `used/max/perSpecialist/maxPerSpecialist` exist in alerts (`consultation.ts:1330-1400`) but are not rendered |
| Cancel with refund note | partial | partial | no | `cancel` verb and refunds exist (`consultation.ts:258-278`, `1412-1475`); no UI verb |
| Empty / unavailable states | partial | no | no | Generic record-list empty text only (`info-desk.tsx:310-313`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend.

## Gaps

- No specialist directory: the six specialists and their domains (`consultation.ts:35-85`, `158-168`) reach the client only through the `status` verb, and no component reads the tool output.
- The cap is discovered only on refusal: `MAX_CONSULTS_PER_SPECIALIST = 6` and `MAX_CONSULTATIONS = 24` (`consultation.ts:95-101`), and the alert projection already carries used/max (`consultation.ts:1330-1400`), but the Alert tab shows one text line (`journal-panel.tsx:363-379`).
- The request form is a wall of schema fields: `manage_consultation` exposes `action` as a free string with no enum (`consultation.ts:43-62`), and the generic dialog renders schema-derived inputs (`action-dialog.tsx:86-100`), so the student must know `request`, `status`, `apply_advice`, `cancel` and the right specialist/topic/brief keys.
- No pending-replies card: a record has `arrivalDay`, `arrivalYearIndex` and `costCents` (`consultation.ts:216-238`), but there is no nights-remaining count or envelope.
- No reply letter: the scope stamp, confidence/age line and suggestion buttons do not exist; the reply is a row in "Information records".
- Error codes are mechanical: `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT` and `UNKNOWN_SPECIALIST` are missing from `CODE_TEXT` (`language.ts:3-30`), so the player gets "Record cap exceeded." with no reset season or alternative expert.
- Fees post to `professional_fees` (`consultation.ts:452-474`) and the Finance desk does not itemise consultations.
- No glossary entry for consultation, cap or scope (`glossary.ts:19-423`).

## Proposed UX

- **Specialist directory** inside the Info desk's Consultations section (one card, not a new desk): a portrait glyph, domain words ("soils and irrigation"), a fee tag, a reply-night chip and a cap meter of stamps ("2 of 3 left"). Three specialists show by default with "Show all".
- **Request letter dialog**: the question, the chosen field, the fee, cash after sending, the expected reply day and the line "the answer will stay within this specialist's domain". A verb picker (Request / Status / Apply advice / Cancel) replaces the free-text `action`.
- **Pending replies** card: one envelope per request with "sent day 12, reply day 14", a nights-remaining count and a late badge when the day passes.
- **Reply letter**: the answer in plain language, a scope stamp ("within soils and irrigation") at the top, a confidence and age line, and up to three suggestion buttons that open the normal action preview with the suggestion prefilled.
- **Cap meter**: a row of stamps on the specialist card; filled stamps are used requests, and a refusal explains "no consultations left this season" plus another specialist.
- **Cancel** with the refund note ("the accountant and union rep refund the fee; others do not").
- **Progressive disclosure:** specialist cards → letter dialog → reply letter; the directory never shows all six at full detail at once.
- **Empty state:** "No replies pending. Specialists answer in 1-6 nights - browse the directory to send a question." **Unavailable state:** "Fee unavailable - request disabled." unless the engine actually says the request is free.

## Data and server needs

- Project specialists[] (id, label, costCents, lagDays, accuracy, bias, conflict, topics), requests[] (id, specialistId, topic, brief, arrivalDay, costCents, confidence, suggestion, adviceApplied, expiresDay, deliverable, secondOpinion), requestsUsed and perSpecialistUsed from the existing `status` payload (`consultation.ts:188-239`) into the session context.
- Keep the cap fields on the alert view model instead of flattening alerts to a string (`journal-panel.tsx:363-379`; `consultation.ts:1330-1400`).
- Add plain-language entries for `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT` and `UNKNOWN_SPECIALIST` in `language.ts`.
- Add dedicated action-catalog definitions for `apply_advice` and `cancel` (or a verb picker) so the student never types a verb.
- Itemise `professional_fees` in the Finance desk if consultations are to have a visible receipt.

## Accessibility

- The cap meter reads as "2 of 3 consultations left", not as filled dots alone.
- Scope stamps are text with an icon, never colour alone; the fee is tabular currency.
- The reply day uses the same day format as the calendar; the reply returns focus to its envelope.
- Reduced motion: the letter does not fly in; it appears in the inbox.
- "Cap" is explained once as "the most times you can ask this specialist in one season".

## Player mental model and learnability

- **Prerequisites:** the student knows experts cost money, take time and have specialties.
- **Likely misconception:** "A paid expert knows everything instantly." The request dialog states the wait and the scope before the fee.
- **First success:** sending one request and reading a scoped reply a few nights later.
- **Teaching order:** who the specialist is → what they cost → how long they take → what they will answer → how many times → what to do with the answer.
- **Safe practice:** Practice mode with a free first consultation and the wait compressed into one night.

## Usability risks

- **The fee is charged without a clear receipt** - prevention: the letter previews the fee and the journal repeats it; recovery: the balance sheet itemises consultations.
- **A reply reads as omniscient** - prevention: the scope stamp sits at the top of the letter and out-of-scope suggestions are absent; recovery: the player can ask a different specialist.
- **The cap is discovered only on refusal** - prevention: the cap meter is on the card and in the dialog; recovery: the refusal names the reset season and another expert.
- **Trust risk: a suggestion is mistaken for a guaranteed outcome** - prevention: suggestions are labelled advice with a confidence line; recovery: applying one goes through the normal action preview.

## Emotional experience and pacing

- **Before:** the hopeful hesitation of spending money on advice.
- **During:** the pleasant wait - checking the inbox, watching the nights count down.
- **After:** either a useful, clearly-scoped answer or a fair explanation of why it was thin.
- **Peak and ending:** the peak is opening a reply that reframes a field decision; the ending is a specialist card whose stamps show a relationship, not a vending machine.

## Juice and feedback moments

- **Letter sent** (level 1): the envelope slides into the pending slot with the fee stamp; reduced motion: it appears; sound: none.
- **Reply arrives** (level 2): the envelope opens with the specialist's crest and the scope stamp; reduced motion: static letter; sound: a single chime, opt-in.
- **Suggestion applied** (level 2): the field card gains a small "consulted" tag; reduced motion: tag appears; sound: none.

## Open questions

- Is one night per reply the right wait, or should distance from the farm matter?
- Do students understand "domain scope" from a stamp, or do they need a sentence?
- Should the cap reset at a season boundary or a rolling window?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every specialist card shows the fee, the reply time and the cap left.
- [ ] A reply arrives only after the promised nights and carries a scope stamp.
- [ ] The per-specialist cap visibly blocks a request with a plain reason.
- [ ] A reply suggestion is applied only through a normal action preview.

## Core dependencies (out of scope)

- Fees, reply latency, specialist scopes, caps and the suggestion vocabulary are engine-owned (`consultation.ts`); the UI displays the published values and never invents a reply.
- The cash debit is engine settlement; the UI shows the receipt and does not compute its own fee.
- The cap resets per crop year on `requestedYearIndex` (`consultation.ts:389-400`); a rolling window would be an engine change.
- Specialist standing and reputation effects are engine-owned; the UI reports them, never adjusts them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No specialist directory: the six specialists and their domains (`consultation.ts:35-85`, `158-168`) reach the client only through the `status` verb, and no component reads the tool output.
  - The cap is discovered only on refusal: `MAX_CONSULTS_PER_SPECIALIST = 6` and `MAX_CONSULTATIONS = 24` (`consultation.ts:95-101`), and the alert projection already carries used/max (`consultation.ts:1330-1400`), but the Alert tab shows one text line (`journal-panel.tsx:363-379`).
  - The request form is a wall of schema fields: `manage_consultation` exposes `action` as a free string with no enum (`consultation.ts:43-62`), and the generic dialog renders schema-derived inputs (`action-dialog.tsx:86-100`), so the student must know `request`, `status`, `apply_advice`, `cancel` and the right specialist/topic/brief keys.
  - No pending-replies card: a record has `arrivalDay`, `arrivalYearIndex` and `costCents` (`consultation.ts:216-238`), but there is no nights-remaining count or envelope.
  - No reply letter: the scope stamp, confidence/age line and suggestion buttons do not exist; the reply is a row in "Information records".
  - Error codes are mechanical: `RECORD_CAP_EXCEEDED`, `DUPLICATE_CONSULT` and `UNKNOWN_SPECIALIST` are missing from `CODE_TEXT` (`language.ts:3-30`), so the player gets "Record cap exceeded." with no reset season or alternative expert.
  - Fees post to `professional_fees` (`consultation.ts:452-474`) and the Finance desk does not itemise consultations.
  - No glossary entry for consultation, cap or scope (`glossary.ts:19-423`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
