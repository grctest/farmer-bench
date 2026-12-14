# Certification auditor - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-19-certification-auditor.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Certification desk lists certification, audit and premium records, derives a record-level audit readout, shows related deadlines and offers apply/log/reinstate tools, but there is no six-program comparison, transition timeline, records binder, audit notice or result card, suspension banner or certified-sale badge, and the office never says plainly that audits cannot be booked.

## What the prompt asks for

- Compare six certification programs (Organic, Organic transition, Welfare, Grass-fed, Local CSA, Pollinator-friendly) by transition years, per-acre cost, price premium and audit probability.
- Enroll and pay the per-acre cost, carry a multi-year transition with memory across years, keep records and sell certified at a premium.
- Be honest about audits: they are seeded and unannounced, not bookable; there is no "hire inspector" button and the UI says so plainly.
- Teach record discipline: an incomplete binder fails an audit, with the exact missing record named.
- Make false claims costly: selling a premium without a valid certificate triggers suspension, not quiet profit.
- Provide a real recovery path: suspension, explanation, fix, reinstatement.
- Surfaces: Certification office, six program cards, transition timeline, records binder, audit notice banner, audit result card, suspension banner with Reinstate, certified-sale badge at market outlets.
- Manual: certification enrollment and `reinstate certification` tools, program detail, records checklist, audit status, certified sale resolution.
- AI cockpit: a trace of comparing programs, enrolling, maintaining records, responding to a seeded audit and selling certified, with a decision line recording transition and audit risk.
- Failure states: incomplete records, false claim, audit failure, wrong phase/no cash, duplicate enrollment, and no bookable inspector.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or tool index; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare six programs by years, cost, premium and audit risk | no | partial | no | `get_certifications` tool `certification.ts:391`; program data `certifications.json:1-...`; the desk shows only count chips `certification-desk.tsx:132-139` |
| Enroll with per-acre cost and confirm | partial | partial | no | Apply action `action-catalog.ts:727-733`; `apply_certification` `certification.ts:81-250`; generic guided application `certification-desk.tsx:185-198` |
| Transition timeline ("Year 2 of 3") | partial | partial | no | Transition hint group `certification-desk.tsx:36-37`; no timeline component; status comes from record fields |
| Records binder with gaps and readiness | partial | partial | no | `ProgramRecordSections` audit block `programs-desk.tsx:267-360`; `certificationAudit` `program-plan.ts:475-552`; desk hint `certification-desk.tsx:26-37` |
| Attach a record from a binder row | no | partial | no | `log_certification_record` tool `certification.ts:256-390`; no binder rows in the desk |
| Audit notice and result card | partial | partial | no | Related deadlines list `certification-desk.tsx:321-346`; audit status only as a record field; no notice or result card |
| Explain that audits are seeded, not bookable | no | no | no | Audit schedule is seed-bound (`certification.ts:30-70`); no copy in the office or wizard |
| Suspension banner with Reinstate | partial | partial | no | `reinstate_certification` tool `compliance.ts:1036-1145`; quick-action filter matches it `certification-desk.tsx:172-181`; no banner or explanation |
| Certified-sale badge with base vs premium | no | no | no | Premium applied inside the sale `market-channels.ts:1176,1242,1352-1362`; no market badge |
| False-claim consequence | partial | partial | no | `resolveCertificationSale` `certifications.ts:978-...`; fraud/reasons returned in tool data `market-channels.ts:1352-1362`; no dedicated card |
| AI decision line for transition and audit risk | no | no | partial | `AIScreen.tsx:754-835` shows raw log/timeline text only |

## Gaps

- No program comparison exists. The six definitions with transition years, audit probability, premium and fee per acre (`certifications.json`) are only readable through `get_certifications`; the desk's header is four count badges (`certification-desk.tsx:132-139`).
- The "Guided application" is the generic program wizard (`program-application-wizard.tsx:42-234`), not a certification flow; it does not show transition years, audit risk or the premium trade-off in a program card.
- No transition timeline: years completed and remaining appear, if at all, as a raw record field, and the desk's only hint is a sentence (`certification-desk.tsx:36-37`).
- No records binder: records are a flat list in the selected-record panel; `log_certification_record` is a specialist form with no row to attach from and no readiness score.
- No audit notice banner and no audit result card. Related deadlines are plain list rows (`certification-desk.tsx:321-346`) and a failed audit changes a status field the player must find.
- The office never explains that audits are random and unbookable, even though the tool metadata is explicit (`certification.ts:30-70`).
- No suspension banner: reinstatement is one quick-action button among many (`certification-desk.tsx:347-364`) with no reason, fix or fee shown.
- The premium is invisible at market outlets; the player cannot see base price versus certified premium before selling, and a withheld premium is only a tool-result detail (`market-channels.ts:1352-1362`).
- `glossary.ts` has no certification, transition or audit term, and the desk has no empty-state teaching.

## Proposed UX

- **Certification office** (Farm Office -> Certification tab): a header "Certifications · 1 active, 0 audits pending, 2 years to Organic", then a program comparison table with a row per program and columns Years, Cost/acre, Premium, Audit chance and Status; sortable by keyboard with a one-sentence trade-off per row ("Organic: 3 years, 18% premium - cannot pay inside one run").
- **Program card** (one layer down): transition markers "Year 2 of 3 - certified from Year 3", next milestone, annual record requirement, audit probability with a plain-language range, and the per-acre cost. Buttons: Enroll / Add records / Leave.
- **Records binder**: grouped rows (production, input, sales, habitat) each with an attached/missing status, the source operation that can satisfy it, and a readiness score ("5 of 7 records - an audit would fail today"). Attach opens the prefilled `log_certification_record` form.
- **Audit notice**: an unannounced banner "A certification audit may occur this year" before the event, changing to "Audit today" when it fires, with the sentence "Audits are scheduled at random by the certifier; you cannot book an inspection." No disabled button, no mystery action.
- **Audit result card**: checks passed/failed, the exact record that failed, the status change and what to do next.
- **Suspension banner**: reason ("Premium claimed on an incomplete certificate"), the fix, the reinstatement fee and a Reinstate button; the dialog asks for an explanation and shows what will be restored.
- **Market certified badge**: on the lot row and sale ticket, base price and certified premium as separate lines, with the certificate id and a "premium withheld" reason when invalid.
- Primary flow: market premium notice -> compare programs -> enroll -> keep records -> audit -> sell certified or reinstate.
- Progressive disclosure: the comparison table is the hub; one program card and one binder open at a time; the audit detail stays collapsed until it fires or is selected.

## Data and server needs

- Expose the program definitions (transition years, audit probability, premium, fee per acre, annual record requirement, eligible crops) from the catalog through `get_certifications` (`certification.ts:391`) or a typed `TurnContext` view, so the comparison table is not hardcoded.
- Project the application status, days remaining, expected/missing record counts, audit due day and premium per application (`certifications.ts:80-175,280-314`; already partially read by `certificationAudit`, `program-plan.ts:475-552`).
- Return the reinstatement fee and restored status from `reinstate_certification` (`certifications.ts:894-970`) for the banner.
- Add certification premium, withheld reason and suspended application ids to the sale preview and ticket; the engine already returns them (`market-channels.ts:1352-1362`).
- Link audit notices to the program card: audit firing is seeded (`certifications.ts:569-687`), so the UI must read the outcome, not predict a bookable date.
- The certified-sale outcome already resolves in `resolveCertificationSale` (`certifications.ts:978`); emit it as a typed settlement line.

## Accessibility

- The program comparison is a real table with row and column headers and keyboard sorting, not a grid of unlabelled cards.
- Premium and cost are dollars; percentages are labelled "premium" or "audit chance"; transition years are text ("Year 2 of 3") beside markers.
- Audit and suspension banners are announced (`role="status"` / `role="alert"`); reinstatement is a focus-trapped confirmation dialog.
- Reduced motion removes badge sparkle; the certified stamp remains as text.
- Binder rows are checkbox-style with attached/missing text, and the readiness score is announced after each attach.

## Player mental model and learnability

- **Prerequisites:** the student knows a premium price can exist for certified goods and can keep simple records in a binder.
- **Likely misconception:** "I can book the inspector when I'm ready." The office says plainly that audits are seeded and unannounced, with no dead-end button.
- **First success:** enroll in a short-transition program such as Local CSA, complete the binder rows and sell one certified lot at the premium.
- **Teaching order:** compare the six programs -> enroll -> keep records -> meet an audit -> sell certified or reinstate.
- **Safe practice:** the binder shows readiness and gaps before an audit can, so a student can prepare without risk.

## Usability risks

- **Claiming the premium without a valid certificate** - prevention: the market badge shows base price and certified premium separately and the sale path checks the certificate; recovery: suspension with the reason and a fix-and-explain reinstatement flow.
- **Failing an audit from a missing record** - prevention: the binder flags gaps with a readiness score; recovery: the audit result names the exact record and where to attach it.
- **Assuming transition is instant** - prevention: the timeline shows "Year 2 of 3"; recovery: the program card shows the next milestone.
- **Hunting for an inspector to hire** - prevention: the office copy explains random audits; recovery: no dead-end button exists to mislead.

## Emotional experience and pacing

- **Before:** ambition - the premium label looks worth the paperwork.
- **During:** discipline while keeping records and waiting out a multi-year transition.
- **After:** reward at a certified sale, or accountability after a failed audit with a recovery path.
- **Peak and ending:** the unannounced audit result is the peak; the certified sale badge is the ending. Remove the feeling that certification is paperwork for its own sake, and never let a suspension arrive without a reason and a way back.

## Juice and feedback moments

- **Transition marker advances** (level 1): the year marker fills with "Year 2 of 3" text; reduced motion: same text; sound: none.
- **Binder row attached** (level 1): the readiness score ticks up; reduced motion: same count; sound: none.
- **Audit result** (level 3): the card resolves to passed or failed with the exact gap; reduced motion: final state; sound: soft chime for pass, none for fail.
- **Certified sale** (level 2): the premium line appears beside the base price on the ticket; reduced motion: static line; sound: register chime, opt-in.

## Open questions

- Do students understand why Organic takes three years while Local CSA takes none?
- Is the audit probability understandable as a chance, or does it need a plain-language range?
- Should the binder be pre-filled from farm records, or is attaching each record a useful lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can compare programs and explain why one takes longer but pays more.
- [ ] Enrolling posts the per-acre cost once and starts a visible transition.
- [ ] There is no bookable inspector, and the UI explains seeded audits honestly.
- [ ] An incomplete record visibly fails an audit with the exact gap.
- [ ] A false premium claim leads to suspension, not silent cash.
- [ ] Reinstatement is possible through a clear fix-and-explain flow.
- [ ] A certified sale pays the premium only with a valid certificate.
- [ ] Transition memory persists across years for long programs.

## Core dependencies (out of scope)

- Audit randomness, premium market depth and the certification state machine are engine-owned; the UX surfaces their results.
- A bookable inspector interaction would require core/registry work; this prompt deliberately presents seeded audits instead.
- Whether the Local CSA program needs an outlet flag is a core/market question; the UI reflects the configured outlets.
- Detailed certification standards and record schemas are compliance content; the binder reads what exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-10-people-and-contractors.md`):
  - No delivered highlight clearly matches this report's surfaces. Area wave delivered: crew readiness + worker cards, counterparty standing, contractor shelf/peak marker, consult reply card, delegation board.
- **Still open** (this report's own Gaps):
  - No program comparison exists. The six definitions with transition years, audit probability, premium and fee per acre (`certifications.json`) are only readable through `get_certifications`; the desk's header is four count badges (`certification-desk.tsx:132-139`). - still open
  - The "Guided application" is the generic program wizard (`program-application-wizard.tsx:42-234`), not a certification flow; it does not show transition years, audit risk or the premium trade-off in a program card. - still open
  - No transition timeline: years completed and remaining appear, if at all, as a raw record field, and the desk's only hint is a sentence (`certification-desk.tsx:36-37`). - still open
  - No records binder: records are a flat list in the selected-record panel; `log_certification_record` is a specialist form with no row to attach from and no readiness score. - still open
  - No audit notice banner and no audit result card. Related deadlines are plain list rows (`certification-desk.tsx:321-346`) and a failed audit changes a status field the player must find. - still open
  - The office never explains that audits are random and unbookable, even though the tool metadata is explicit (`certification.ts:30-70`). - still open
  - No suspension banner: reinstatement is one quick-action button among many (`certification-desk.tsx:347-364`) with no reason, fix or fee shown. - still open
  - The premium is invisible at market outlets; the player cannot see base price versus certified premium before selling, and a withheld premium is only a tool-result detail (`market-channels.ts:1352-1362`). - still open
  - `glossary.ts` has no certification, transition or audit term, and the desk has no empty-state teaching. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
