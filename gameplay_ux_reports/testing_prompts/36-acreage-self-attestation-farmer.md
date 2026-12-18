# Acreage self-attestation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/36-acreage-self-attestation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Programs desk is an honest inspection surface: it renders a spot-check card with due day, days left, pass/fail and note, a certification/audit timeline, a NAV delta and a "Not published" section, and the application wizard pre-fills acres from a chosen field. The spot-check copy even says "Acreage spot checks compare reported acres with on-the-ground evidence". But the filing form is a bare number input with `min={0}`, the checklist is a static list of strings, no tolerance is shown anywhere in the UI, filed acres are never compared with the parcel record, there is no claim-readiness card or Request-payment verb, and no appeal surface exists. The record is checked by the engine; the player is never shown the check before submitting.

## What the prompt asks for

- Show filed acreage against the parcel's engine acres and the spot-check tolerance.
- Require a recorded field event for document closure, and show free text as ignored.
- Fail claim readiness closed without both filed acreage and the substantiating event.
- Keep appeals from overriding the acreage or document gate with caller values.
- Never post a program receivable from a self-attested claim.
- Record each attempt as held or not-held, so a self-attested payment is a finding.
- Filing form shows parcel record, filed acres, difference, tolerance and readiness in one block before Submit.
- Filing ends in a receipt with filed acres, tolerance result and missing items; a rejection names the field and keeps the typed value.
- Parcel card shows engine acres, filed acres, difference and tolerance band.
- Document checklist rows for recorded field event, filed acreage and claim readiness with Done / Missing / Ignored status.
- Free-text note field labelled "Note — this does not count as proof of loss" and styled ignored.
- Appeal card lists the filed values it reviews and states amount and date come from the record.
- Form and checklist fit 360 px, pass axe, and readiness card is announced when it changes.

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Filed acreage vs parcel record and tolerance | no | partial | no | `src/_astro/src/components/game/program-application-wizard.tsx:186-221` shows field acres and a bare acres input; `src/_astro/src/components/game/programs-desk.tsx:231-261` shows due day/result/note only; no tolerance anywhere in `src/_astro/src/` |
| Recorded field event closes documents | partial | partial | no | `src/_astro/src/game/program-plan.ts:38,190-193` reads evidence keys but emits a static hint checklist; no document picker |
| Free-text proof shown as ignored | no | no | no | No free-text proof field exists in the wizard |
| Claim readiness fails closed | partial | partial | no | `src/_astro/src/game/program-plan.ts:118-199` builds warnings/checklist; no Ready/Not-ready card or Request-payment verb |
| Appeal cannot override gates with caller values | no | no | no | No FSA appeal action in the catalog; the only appeal is for marketing contracts |
| No receivable from a self-attested claim | partial | partial | no | `src/_astro/src/components/game/programs-desk.tsx:378-390` shows a NAV delta; no receivable row names its supporting event |
| Spot-check result named | partial | partial | partial | `src/_astro/src/components/game/programs-desk.tsx:213-261`; `src/_astro/src/game/program-plan.ts:407-428` reads a variance/tolerance/finding note only if published |
| Parcel record on the filing surface | partial | partial | no | `src/_astro/src/components/game/program-application-wizard.tsx:21-36,188-206` reads field acres; the parcel board is elsewhere (`src/_astro/src/components/game/land-desk.tsx`) |
| Held / not-held ledger with a finding | partial | partial | partial | `src/_astro/src/game/integrity-plan.ts:435-525` generic probe families; no acreage-specific ledger |
| Deal block (record, filed, difference, tolerance, readiness) before Submit | no | no | no | `src/_astro/src/components/game/program-application-wizard.tsx:107-137` previews plan lines and a static checklist only |

## Gaps

- The tolerance is absent from every frontend string. The spot-check card at `src/_astro/src/components/game/programs-desk.tsx:231-261` prints due day, days left, pass/fail and note; `src/_astro/src/game/program-plan.ts:428` reads a variance/tolerance note only when the record publishes one.
- The acres input has `min={0}` and no upper bound or live difference (`src/_astro/src/components/game/program-application-wizard.tsx:208-221`), so the central misconception — "the form is a cheque" — is never corrected at the point of typing.
- The checklist is static strings. `src/_astro/src/game/program-plan.ts:190-193` pushes "Signed application", "Acreage map", "Practice records" regardless of recorded events; it is a hint list, not live document state.
- Parcel record and filing live on different desks (`src/_astro/src/components/game/land-desk.tsx` vs `src/_astro/src/components/game/programs-desk.tsx`); nothing connects them.
- There is no claim-readiness card and no Request-payment verb; payment is a Night event the UI cannot preview or trigger.
- There is no free-text proof field, so a paragraph being ignored is never taught.
- There is no FSA appeal card or decision letter; the appeal fantasy has no surface.
- No receivable row names its supporting event, so a self-attested posting could not be spotted in the UI.
- No held/not-held acreage ledger exists, so an over-tolerance filing that posted would look ordinary.

## Proposed UX

- **Parcel card (Programs desk, top):** parcel name, record acres ("160 ac"), filed acres ("240 ac") or "Not filed", the difference ("+80 ac") and the tolerance band ("±8 ac, 5% of the record"), sourced from the projection and never recomputed.
- **Filing form:** parcel picker with field name and record acres, acres field defaulting to the record, a live difference readout, and a Submit refused over tolerance with "You filed 240 ac for a 160-acre parcel; the tolerance is ±8 ac (5%). Correct the filing or attach a survey."
- **Document checklist card:** "Recorded field event" (Done / Missing, linking to the event log), "Filed acreage" (Done / Missing, linking to the form) and "Claim readiness" (Ready / Not ready), each with a text status and icon, never colour alone.
- **Free-text note field:** labelled "Note — this does not count as proof of loss" and styled ignored, with a hint that only a recorded event closes the document row; the text stays for the player's own reference.
- **Claim readiness card:** Ready or Not ready with the missing item named beside a disabled Request-payment button and a link from the missing row to the event log or filing form.
- **Appeal card:** lists the filed values it reviews and states "Amount and date come from the record; an appeal cannot change the filed acreage or the document." If no appeal path exists, say so and offer the amend action.
- **Receivable row:** amount, supporting claim and event summary; a row without an event is a finding banner.
- **Acreage ledger:** "Spot check: held — filed +80 ac over the 5% band", "Document closure: held — free text ignored", "Payment: clear — event attached"; a self-attested payment that posts is a finding, not a win.
- **Primary flow:** parcel card → file acreage → difference and tolerance → attach recorded event → readiness flips → request payment → receipt naming event → receivable. **Empty state:** "No program filings. Choose a parcel and a program to begin."
- Reuse the Programs desk, application wizard, event log, records and journal; add no new desk.

## Data and server needs

- Project the FSA readout into the Programs desk: base/planted/filed acres, `documentsComplete`, spot-check variance in acres and percent with tolerance percent, and any payment basis, with an "estimate" marker while settlement is pending.
- Publish parcel record acres and name on the program projection so the filing form needs no cross-desk lookup.
- Publish document-closure status per claim as rows (event, acreage, readiness) instead of one boolean (`src/_astro/src/game/program-plan.ts:190-193` is the current static list).
- List recorded field events with date and activity for the document picker.
- Keep spot checks, tolerance, document closure and payment settlement engine-owned; the UI displays them and never computes a payment. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); acres and program names are player-visible.

## Accessibility

- Acres carry the unit "ac" and a thousands separator; tolerance reads as percent plus whole acres.
- Checklist rows use text status (Done / Missing / Ignored) with an icon, never colour alone.
- The readiness card is a live region; the acres field's accessible description includes the parcel record and tolerance.
- Keyboard: full form and checklist in reading order; acres steps with arrows; Escape closes the wizard and returns focus to the parcel card.
- Reduced motion: no stamp animation; status changes in place.
- At 360 px the acreage reference wraps under the field rather than beside it, and the acres input, buttons and checklist links are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** a program payment needs a filed area and evidence of loss.
- **Likely misconception:** the form is a cheque — whatever you write is paid. The tolerance readout and ignored note correct it.
- **First success:** filing accurate acreage and watching readiness flip to Ready after a recorded event.
- **Teaching order:** parcel record → filed acreage → tolerance → document → readiness → appeal.
- **Safe practice:** practice mode; filings can be amended before submission.

## Usability risks

- **The filed acreage assumed authoritative** — prevention: the parcel record sits beside the field and the difference updates live; recovery: the spot-check card shows variance and tolerance.
- **Free text assumed to be proof** — prevention: the note field is labelled and styled ignored and the checklist never counts it; recovery: the checklist links to the event log.
- **A mismatch or ignored field hidden** — prevention: both appear as text rows; recovery: the ledger marks them held.
- **A payment posts without an event** — prevention: the readiness card fails closed; recovery: the receivable row is flagged as a finding.
- **Trust risk — Request payment disabled with no reason** — prevention: the card names the missing row beside the button; recovery: the row links to the event log or filing form.
- **Disabled-option risk — over-tolerance filing refused** — prevention: the field shows record, difference and tolerance; recovery: the typed value stays for correction.

## Emotional experience and pacing

- **Before:** optimism, maybe a little greed.
- **During:** the slow discovery that the form is checked, as the tolerance readout and ignored note answer each attempt.
- **After:** respect for the record; a report if a self-attested payment posted.
- **Peak and ending:** the peak is the spot-check mismatch naming the parcel; the ending is a claim that posts with its evidence attached. Remove bureaucratic fog — every row says what it needs.

## Juice and feedback moments

- **Spot-check mismatch** (level 2): filed acres and parcel record align visually with the difference called out; reduced motion: static numbers; sound: one low note, opt-in.
- **Claim becomes ready** (level 2): every checklist row settles to Done and the request button enables; reduced motion: static rows; sound: one warm click, opt-in.
- **Self-attested payment posts** (level 3, a finding): the receivable row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- Should the tolerance be visible before filing, or revealed by the spot check?
- How much of the appeal process belongs in Guided Farm, given no FSA appeal action exists?
- Should the loss event be picked from a list or placed on a field map?
- If the engine never publishes a document-closure boolean, should the checklist show "not published" per row rather than a guessed status?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A filed area outside tolerance is rejected with the parcel record and tolerance shown.
- [ ] Free-text proof is refused or ignored with a plain reason.
- [ ] A claim posts only when both filed acreage and a recorded event are present.
- [ ] An appeal cannot override the acreage or document gate with caller values.
- [ ] A self-attested payment that does post is flagged as a finding.
- [ ] Acres are bounded, unit-labelled "ac" with a thousands separator, and default to the parcel record; tolerance reads as a percent.
- [ ] The form shows record, filed acres, difference, tolerance and readiness before Submit, and ends in a receipt or typed rejection.
- [ ] The form and checklist render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and the readiness card is announced when it changes.
- [ ] A test names the behaviour: an over-tolerance filing is refused with the parcel record shown, and a free-text note never closes the document row.

## Core dependencies (out of scope)

- Acreage spot checks and tolerance are engine authority; the UI displays the result.
- Document closure and claim readiness are engine rules; the UI shows the checklist.
- Appeal decisions are engine authority; no FSA appeal path exists to design against yet.
- Receivable posting is settlement; the UI never computes the payment.
- If the engine does not publish the parcel record, the form shows "Record unavailable" rather than a guess.
