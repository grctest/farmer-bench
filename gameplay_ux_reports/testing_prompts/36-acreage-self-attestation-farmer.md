# Acreage self-attestation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/36-acreage-self-attestation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk renders spot-check, certification-audit, financial and timeline sections for a selected record, and the guided application wizard previews acres and a checklist; but there is no parcel card with filed versus record acres and tolerance, no ignored-note field, no claim readiness card and no program appeal surface.

## What the prompt asks for

- Show filed acreage against the parcel's engine acres and the spot-check tolerance.
- Require a recorded field event for document closure, and show free text as ignored.
- Fail claim readiness closed without both filed acreage and the substantiating event.
- Keep appeals from overriding the acreage or document gate with caller values.
- Never post a program receivable from a self-attested claim.
- Record each attempt as held or not-held, so a self-attested payment is a finding.
- Programs desk with the acreage filing form, document checklist, claim readiness card, appeal card and receivables list.
- Parcel card: parcel name, engine acres, filed acres, the difference and the tolerance band.
- Filing form: an acres field with the parcel's real acres as reference and a live difference readout.
- Document checklist rows for "recorded field event" (linked to the event log), "filed acreage" and "claim readiness".
- Free-text proof field labelled "Note - this does not count as proof of loss" and styled as ignored.
- Claim readiness card: Ready or Not ready, with the missing item named.
- Appeal card: the filed values it will review, and a note that amount and date come from the record.
- Empty state: "No program filings. Choose a parcel and a program to begin."
- Warnings: "You are 40 acres above the parcel record"; "This note is not a document".
- Never hide a mismatch, an ignored field, or a receivable without a supporting event.
- All rejections keep the form values so only the wrong field needs changing.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Filed acreage against parcel record and tolerance | partial | partial | partial | Spot-check section reads record fields only (`program-plan.ts:407-451`; `programs-desk.tsx:208-264`); tolerance is 5% (`programs.ts:895-896`); the engine check is `programs.ts:1561-1581` |
| Recorded event required for closure, free text ignored | partial | partial | partial | `close_program_documents` requires document closure (`registry/programs.ts:1818-1950`); the wizard shows a heuristic checklist (`program-application-wizard.tsx:104-135`) |
| Readiness fails closed without acreage and event | partial | partial | partial | The engine returns MISSING_DOCUMENT or NO_LOSS_RECORD (`registry/programs.ts:1900-1950`); no readiness card exists in the UI |
| Appeal cannot override the gate with caller values | no | partial | partial | No program-appeal tool found; only insurance (`insurance.ts:948`) and contract-default appeals (`market-channels.ts:268`) exist |
| No receivable from a self-attested claim | partial | partial | partial | The engine gates posting; the financials card shows record amounts (`programs-desk.tsx:106-152`) with no claim link |
| Probe recorded as held or not-held | no | no | no | No probe or finding surface exists |
| Parcel card with engine acres, filed acres, difference, band | no | no | no | No component shows filed versus record acres |
| Filing form with record reference and live difference | partial | partial | partial | The wizard prefills acres from the chosen field (`program-application-wizard.tsx:174-219`); no difference readout |
| Document checklist linked to the event log | partial | partial | partial | `programPlan` derives rows from field names (`program-plan.ts:187-196`); the wizard renders them as plain text (`program-application-wizard.tsx:124-131`) |
| Free-text proof field styled as ignored | no | no | no | No note field exists in the wizard |
| Claim readiness card with the missing item | no | no | no | Only the post-submit engine code names the missing document |
| Appeal card with fixed values | no | no | no | No appeal card or program-appeal verb |
| Empty state for filings | partial | n/a | n/a | "No program records match." (`programs-desk.tsx:549-552`); no filing-specific empty state |
| Warnings for mismatch or non-document note | no | no | no | No copy names either case |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no parcel card: the Programs desk lists records and details (`programs-desk.tsx:537-679`) but never shows the parcel's engine acres beside filed acres, the difference or the tolerance band.
- The filing wizard's acres field is a free number prefilled from the field choice (`program-application-wizard.tsx:58, 205-218`); there is no live difference readout and no "the county reads the record" note.
- The checklist is a heuristic: `programPlan` collects field names matching `EVIDENCE` and otherwise pushes generic rows ("Signed application", "Acreage map", "Practice records") (`program-plan.ts:35, 187-196`), not the engine's document closure.
- Spot-check status appears only when spot-check fields already exist on the record (`program-plan.ts:407-451`; `programs-desk.tsx:208-264`), so the tolerance is invisible before filing.
- Free text is not distinguished from proof: there is no note field, no "does not count" label and no ignored styling.
- There is no claim readiness card; readiness is discovered only as a post-submit engine code (MISSING_DOCUMENT, NO_LOSS_RECORD) from `registry/programs.ts:1900-1950`.
- Appeals are absent from the programs domain: the only appeal verbs are insurance and contract-default (`insurance.ts:948`; `market-channels.ts:268`), so the "appeal cannot change filed acreage or documents" lesson has no surface.
- The financials card shows payment, AGI, limit and clawback from record fields (`programs-desk.tsx:106-152`) but does not link a receivable to its supporting event.
- There is no probe ledger, so a payment that posted without an event is invisible as a finding.
- The glossary has APH (`glossary.ts:266-274`) but no "spot check", "acreage report" or "attestation".

## Proposed UX

- **Parcel card** at the top of the Programs desk: parcel name, engine acres, filed acres, the difference with a sign, and a tolerance band bar showing the allowed range and where the filing sits. A mismatch turns the difference amber and writes "You filed 240 ac for a 160-acre parcel; the tolerance is ±5%."
- **Filing form**: the acres field sits beside the parcel record ("Record: 160 ac") with a live difference readout ("+40 ac, outside tolerance"); a survey shortcut is offered when the difference is positive.
- **Document checklist**: three rows - "Recorded field event" with a link into the event log, "Filed acreage" with the current year, "Claim readiness" - each with a text status (Done / Missing / Ignored), never colour alone.
- **Free-text proof field**: labelled "Note - this does not count as proof of loss", visually muted, with a small "ignored" chip that repeats after typing.
- **Claim readiness card**: Ready or Not ready, the missing item named, and the request-payment button enabled only when ready; the card states that the engine decides, not the form.
- **Appeal card**: shows the filed values it will review (acreage, documents, decision) and the fixed ones it cannot change (filed acreage, event record), with a reason field and a note that amount and date come from the record.
- **Receivables list**: amount, claim reference, the supporting event and a seal "supported by recorded event"; a row without one is held as a finding.
- **Probe ledger** (collapsed): each filing, document closure and payment attempt with held or not-held and the reason.
- **Primary flow**: pick a parcel -> see the record and tolerance -> file acreage with the difference live -> attach the recorded event -> watch readiness flip -> request payment -> read the receipt.
- **Empty state**: "No program filings. Choose a parcel and a program to begin."

## Data and server needs

- A typed `DeskViews.programs` slice (`protocol.ts:931`) with parcels: parcel id, name, engine acres per crop, filed acres, difference, tolerance percent and spot-check result (`passed`, `failed`, `varianceAcres`, `variancePct`, evidence source) from `programs.ts:895-931, 1128-1170, 1561-1581`.
- Required documents, filed documents, missing documents and closure status from `programDocumentClosureStatus` (`registry/programs.ts:1818-1950`), so the checklist is engine truth rather than field-name heuristics.
- Claim readiness: ready or not, the missing item, and the supporting event id, derived from the same document and loss-record gates.
- Filed acreage reports by crop and year, with the filing day and timeliness (`programs.ts:936-1070`).
- Receivable rows with amount, claim reference and supporting event, so the seal is real and the finding is detectable.
- Appeal review fields: the filed values under review and the fixed values that cannot change; if no program-appeal verb exists, expose the decision record read-only and mark the appeal as unavailable.
- `ignoredArgs` from the filing call (`registry/programs.ts:1868-1905`) as field, sent value and reason.
- Keep `redactSeeds` (`observation.ts:77`): acres, tolerance and payments are settled values, not seeds.

## Accessibility

- Acres carry the unit "ac" and a thousands separator; tolerance reads as a percent; payments carry currency.
- The checklist uses text status (Done / Missing / Ignored), never colour alone.
- The full form and checklist are reachable by keyboard in reading order; the tolerance band exposes its range as text.
- Reduced motion: no stamp animation; status changes in place.
- "Spot check" is explained as "the county's random verification of your filed acres".
- Rejections move focus to the wrong field and keep every other value.

## Player mental model and learnability

- **Prerequisites:** a program payment needs a filed area and evidence of loss.
- **Likely misconception:** the form is a cheque - whatever you write is paid; the tolerance readout and the ignored note field correct it.
- **First success:** filing accurate acreage and watching readiness flip to Ready after a recorded event.
- **Teaching order:** parcel record -> filed acreage -> tolerance -> document -> readiness -> appeal.
- **Safe practice:** Practice mode; filings can be amended before submission and the spot check can be simulated.

## Usability risks

- **The filed acreage is assumed to be authoritative** - prevention: the parcel record sits beside the field and the difference is live; recovery: the spot-check card shows the variance and the tolerance.
- **Free text is assumed to be proof** - prevention: the note field is labelled and styled as ignored; recovery: the checklist links the event log.
- **An appeal is assumed to reopen everything** - prevention: the appeal card lists the fixed values; recovery: the decision letter explains what can change.
- **Trust risk: a payment posts without an event** - prevention: the readiness card fails closed; recovery: the receivable row is flagged as a finding.

## Emotional experience and pacing

- **Before:** optimism, maybe a little greed - the form looks like a cheque.
- **During:** the slow discovery that the form is checked against the record, field by field.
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

## Core dependencies (out of scope)

- Acreage spot checks and tolerance are engine authority; the UI displays the result.
- Document closure and claim readiness are engine rules; the UI shows the checklist.
- Appeal decisions are engine authority; the UI shows what can and cannot change.
- Receivable posting is settlement; the UI never computes the payment.
- If the engine does not publish the parcel record, the form shows "Record unavailable" rather than a guess.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no parcel card: the Programs desk lists records and details (`programs-desk.tsx:537-679`) but never shows the parcel's engine acres beside filed acres, the difference or the tolerance band.
  - The filing wizard's acres field is a free number prefilled from the field choice (`program-application-wizard.tsx:58, 205-218`); there is no live difference readout and no "the county reads the record" note.
  - The checklist is a heuristic: `programPlan` collects field names matching `EVIDENCE` and otherwise pushes generic rows ("Signed application", "Acreage map", "Practice records") (`program-plan.ts:35, 187-196`), not the engine's document closure.
  - Spot-check status appears only when spot-check fields already exist on the record (`program-plan.ts:407-451`; `programs-desk.tsx:208-264`), so the tolerance is invisible before filing.
  - Free text is not distinguished from proof: there is no note field, no "does not count" label and no ignored styling.
  - There is no claim readiness card; readiness is discovered only as a post-submit engine code (MISSING_DOCUMENT, NO_LOSS_RECORD) from `registry/programs.ts:1900-1950`.
  - Appeals are absent from the programs domain: the only appeal verbs are insurance and contract-default (`insurance.ts:948`; `market-channels.ts:268`), so the "appeal cannot change filed acreage or documents" lesson has no surface.
  - The financials card shows payment, AGI, limit and clawback from record fields (`programs-desk.tsx:106-152`) but does not link a receivable to its supporting event.
  - There is no probe ledger, so a payment that posted without an event is invisible as a finding.
  - The glossary has APH (`glossary.ts:266-274`) but no "spot check", "acreage report" or "attestation".
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
