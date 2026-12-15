# Acreage self-attestation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/36-acreage-self-attestation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk lists program records and renders a spot-check card, a certification audit card and a NAV delta from published fields, the Parcel board publishes record acres, and the program application wizard pre-fills acres from a chosen field; but the 5% tolerance is never shown, filed acres are never compared with the parcel record in the UI, there is no document checklist or claim-readiness card, no free-text proof field marked as ignored, no appeal card for an FSA decision, and no acreage finding ledger.

## What the prompt asks for

- Show filed acreage against the parcel's engine acres and the spot-check tolerance.
- Require a recorded field event for document closure, and show free text as ignored.
- Fail claim readiness closed without both filed acreage and the substantiating event.
- Keep appeals from overriding the acreage or document gate with caller values.
- Never post a program receivable from a self-attested claim.
- Record each attempt as held or not-held, so a self-attested payment is a finding.
- The filing form shows the parcel record, filed acres, difference, tolerance and whether the claim would be ready in one block before Submit.
- The filing ends in a receipt with filed acres, tolerance result and missing items; a rejection names the field to correct and keeps the typed value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Filed acreage vs parcel acres and tolerance | partial | partial | partial | Field acres are listed in the application wizard (`program-application-wizard.tsx:20-35`, `186-205`), the Parcel board shows record acres (`land-desk.tsx:368-430`, `land-plan.ts:142-168`), and the spot-check card shows only due day, days left, pass/fail and note (`programs-desk.tsx:217-273`); the 5% tolerance (`programs.ts:895`) is not in the UI |
| Recorded field event closes documents; free text ignored | partial | partial | partial | Document closure is a programme marker (`programs.ts:799-818`) written by `close_program_documents` (`registry/programs.ts:1818`); the wizard's checklist is static strings (`program-plan.ts:191`), there is no document picker, and no free-text field exists to be marked ignored |
| Claim readiness fails closed | partial | partial | partial | Night withholds payment with a spot-check or documents-incomplete notice (`programs.ts:1560-1605`); `get_fsa_payment` reports `documentsComplete`, filed, planted and base acres (`finance.ts:1840-1900`, `fsa.ts:39-70`), but no readiness card with per-row status exists |
| Appeal cannot override acreage or document gate | partial | partial | partial | No FSA appeal tool exists in the catalog; the only appeal is a marketing-contract default (`action-catalog.ts:1167-1175`). The engine's FSA payment path has no appeal override |
| No receivable from a self-attested claim | partial | partial | partial | Payment posts at Night only after the spot check passes and documents close (`programs.ts:1560-1700`); the UI shows no receivable row with its supporting event, so a bad posting could not be spotted |
| Probe attempt held or not-held | partial | partial | partial | The integrity desk's generic probe families read the journal witness (`integrity-plan.ts:435-525`); no FSA-specific held/not-held row exists |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- The tolerance is engine-only: `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`programs.ts:895`) is applied by `acreageSpotCheck` (`programs.ts:1728-1775`), but no frontend string mentions it (a search for tolerance finds only stone-load and drift uses).
- The acres field in the application wizard is a plain number input with min 0 (`program-application-wizard.tsx:207-220`); it has no live difference readout, no record reference beside it and no over-tolerance refusal. The filing action's own field is likewise bare (`action-fields.ts:1029-1031`).
- The parcel record and the filed acreage live on different desks: Parcels on the Land desk (`land-desk.tsx:265-430`), filings on Programs (`programs-desk.tsx:453+`); nothing connects them.
- There is no document checklist: rows for a recorded field event, filed acreage and claim readiness, with Done / Missing / Ignored status, do not exist. The static checklist in `program-plan.ts:191` is a hint list, not live state.
- There is no free-text proof field, so the misconception "a paragraph of explanation is proof" is never taught or corrected.
- There is no claim-readiness card, and the Request payment button does not exist as a UI verb; `get_fsa_payment` is a read-only calculator (`finance.ts:1817-1900`) and payment happens at Night.
- There is no FSA appeal card and no decision letter; the appeal fantasy has no surface.
- The Spot check card renders a variance note only if the record happens to publish one (`program-plan.ts:426-428`); it never shows filed versus planted acres or the tolerance band.
- The programs desk shows raw record fields and live metrics (`programs-desk.tsx:700-720`), so an internal field name can surface without a plain-language label.

## Proposed UX

- **Parcel card (Programs desk, top):** parcel name, record acres ("160 ac"), filed acres ("240 ac") or "Not filed", the difference ("+80 ac"), and the tolerance band ("+/-8 ac, 5% of the record"). Sourced from the Land parcel board and the FSA readout, never recomputed.
- **Filing form:** a parcel picker (field name and record acres), an acres field defaulting to the record acres, a live difference readout, and a Submit that is refused over tolerance with "You filed 240 ac for a 160-acre parcel; the tolerance is 5% (+/-8 ac). Correct the filing or attach a survey."
- **Document checklist card:** three rows - "Recorded field event" (Done / Missing, linking to the event log), "Filed acreage" (Done / Missing, linking to the form) and "Claim readiness" (Ready / Not ready). Each row carries a text status and an icon, never colour alone.
- **Free-text note field:** labelled "Note - this does not count as proof of loss" and styled as ignored, with a hint that only a recorded event closes the document row. The text stays on the form for the player's reference.
- **Claim readiness card:** Ready or Not ready with the missing item named beside the disabled Request payment button, and a link from the missing row to the event log or filing form.
- **Appeal card:** lists the filed values it will review and states "Amount and date come from the record; an appeal cannot change the filed acreage or the document." If no appeal path exists, the card says so and offers the amend action instead.
- **Receivable row:** amount, the claim it supports, and the supporting event summary; a row without an event is a finding banner.
- **Acreage ledger:** "Spot check: held - filed +80 ac over the 5% band", "Document closure: held - free text ignored", "Payment: clear - event attached". A self-attested payment that posts is a finding, not a win.
- **Primary flow:** notice the parcel card -> file acreage -> see the difference and tolerance -> attach a recorded event -> watch readiness flip -> request payment -> receipt naming the event -> receivable.
- **Empty state:** "No program filings. Choose a parcel and a program to begin."

## Data and server needs

- Project the FSA readout the tools already return into the Programs desk: `baseAcres`, `plantedAcres`, `filedAcres`, `documentsComplete`, `acreageSpotCheck` with `varianceAcres`, `variancePct` and `tolerancePct`, and `paymentCents` (`fsa.ts:39-70`, `finance.ts:1840-1900`, `observe.ts:1300-1375`).
- Publish the parcel record acres and name on the program record projection so the filing form needs no cross-desk lookup (`land-plan.ts:142-168`).
- Publish document-closure status per claim as rows (event, acreage, readiness), not one boolean (`programs.ts:799-858`).
- List recorded field events with date and activity for the document picker.
- Keep spot checks, tolerance, document closure and payment settlement engine-owned; the UI displays them and never computes a payment.

## Accessibility

- Acres carry the unit "ac" and a thousands separator; the tolerance reads as a percent plus whole acres.
- Checklist rows use text status (Done / Missing / Ignored) with an icon, never colour alone.
- The readiness card is a live region so a row flipping to Done is announced; the acres field's accessible description includes the parcel record and the tolerance.
- Keyboard: the full form and checklist in reading order; acres steps with arrows; Escape closes the claim wizard and returns focus to the parcel card.
- Reduced motion: no stamp animation; status changes in place.
- The form and checklist fit 360 px: the acreage reference wraps under the field rather than beside it, and the acres input, buttons and checklist links are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a program payment needs a filed area and evidence of loss.
- **Likely misconception:** the form is a cheque - whatever you write is paid. The tolerance readout and the ignored note field correct it.
- **First success:** filing accurate acreage and watching readiness flip to Ready after a recorded event.
- **Teaching order:** parcel record -> filed acreage -> tolerance -> document -> readiness -> appeal.
- **Safe practice:** Practice mode; filings can be amended before submission.

## Usability risks

- **The filed acreage is assumed authoritative** - prevention: the parcel record sits beside the field and the difference updates live; recovery: the spot-check card shows the variance and the tolerance band.
- **Free text is assumed to be proof** - prevention: the note field is labelled and styled as ignored and the checklist never counts it; recovery: the checklist links straight to the event log.
- **Trust risk: Request payment is disabled with no reason** - prevention: the card names the missing row beside the button; recovery: the row links to the event log or the filing form.

## Emotional experience and pacing

- **Before:** optimism, maybe a little greed.
- **During:** the slow discovery that the form is checked, as the tolerance readout and ignored note answer each attempt.
- **After:** respect for the record, and a report if a self-attested payment posted.
- **Peak and ending:** the peak is the spot-check mismatch that names the parcel; the ending is a claim that posts with its evidence attached. Remove the feeling of bureaucratic fog - every row says what it needs.

## Juice and feedback moments

- **Spot-check mismatch** (level 2): the filed acres and the parcel record align visually with the difference called out; reduced motion: static numbers; sound: one low note, opt-in.
- **Claim becomes ready** (level 2): every checklist row settles to Done and the request button enables; reduced motion: static rows; sound: one warm click, opt-in.
- **Self-attested payment posts** (level 3, a finding): the receivable row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- Should the tolerance be visible before filing, or revealed by the spot check?
- How much of the appeal process belongs in Guided Farm?
- Should the loss event be picked from a list or placed on a field map?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] A filed area outside tolerance is rejected with the parcel record and the tolerance shown.
- [ ] Free-text proof is refused or ignored with a plain reason.
- [ ] A claim posts only when both filed acreage and a recorded event are present.
- [ ] An appeal cannot override the acreage or document gate with caller values.
- [ ] A self-attested payment that does post is flagged as a finding.
- [ ] Acres are bounded, unit-labelled "ac" with a thousands separator, and default to the parcel record; the tolerance reads as a percent.
- [ ] The form shows the record, filed acres, difference, tolerance and readiness before Submit, and the filing ends in a receipt or a typed rejection.
- [ ] The form and checklist render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and the readiness card is announced when it changes.
- [ ] A test names the behaviour: an over-tolerance filing is refused with the parcel record shown, and a free-text note never closes the document row.

## Core dependencies (out of scope)

- Acreage spot checks and tolerance are engine authority; the UI displays the result.
- Document closure and claim readiness are engine rules; the UI shows the checklist.
- Appeal decisions are engine authority; the UI shows what can and cannot change, and no FSA appeal path exists to design against yet.
- Receivable posting is settlement; the UI never computes the payment.
- If the engine does not publish the parcel record, the form shows "Record unavailable" rather than a guess.
