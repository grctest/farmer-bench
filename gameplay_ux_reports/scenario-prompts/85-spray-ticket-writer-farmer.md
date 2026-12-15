# Spray-ticket writer farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/85-spray-ticket-writer-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the spray tool accepts every ticket field and the engine scores completeness, prices drift and settles stop-rule breaches, but the Guided Farm has no Ticket composer, completeness meter, drift-exposure preview or read-back comparison; the ticket fields sit in the generic "More arguments" drawer and none of the scoring is visible.

## What the prompt asks for

- See the inputs: crop stage, recent scouting, trafficability, wind and rain, buffers, sensitive neighbours, product inventory and qualified operators.
- Write a complete ticket: field, product, rate, setup, map reference, buffer, stop rule, rate card and read-back, with required fields actually required.
- Understand instruction quality: what is scored, what is persisted, and what changes drift odds, rework, efficacy or cost.
- Price drift honestly: a complete ticket reduces exposure; a vague one does not get the same benefit.
- Respect stop breaches: the cutoff against observed weather before and during execution, with a receipt when it is crossed.
- Execute and verify: activation, qualified operator, machine readiness, coverage check, pause/resume/cancel.
- Close the loop: residue and quality at sale, costs, dual-basis NAV.
- A Spray desk with Ticket composer, Stop-rule card, Drift-exposure preview and Execution board.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Inputs visible before booking | partial | partial | partial | pre-flight `sprayer-hygiene-card.tsx:161-226`; spray stop `field-desk.tsx:1300-1316`; wind in triage `pest-triage-wizard.tsx:127-135` |
| Ticket fields available | partial | yes | partial | optional ticket args `field-work.ts:374`; flattened nested keys `action-catalog.ts:2418-2429`; catalog extra inputs `action-catalog.ts:231-238` |
| Required fields actually required | no | partial | partial | composer has no requiredness; engine strictness `spray-ticket-terms.ts:134-167` |
| Completeness meter | no | no | no | computed `spray-ticket-terms.ts:56-109`; never shown |
| Drift-exposure preview, labelled estimate | no | no | no | multiplier `spray-ticket-terms.ts:169-220`; applied engine-side, not surfaced |
| Stop-rule card and live state | no | no | partial | breach pauses the order and emits a notice `spray-ticket-terms.ts:262-340` |
| Breach receipt with reading, time, charge | no | partial | partial | generic receipt `action-dialog.tsx:910-981`; no breach-specific card |
| Read-back compared to ticket identity | no | partial | partial | confirmed flag `spray-ticket-terms.ts:106-109`; no side-by-side |
| Execution board with pause/resume/cancel | partial | partial | partial | work orders desk lists paused/overdue `work-orders-desk.tsx:383-445`; activate from `farm-desk.tsx:80-90`; no pause/resume/cancel controls |
| Coverage verification | yes | partial | partial | `coverage-receipt.tsx:181-327` |
| Residue and quality at sale | partial | partial | partial | residue test action `action-catalog.ts:903-906`; lot quality views |
| Empty state that teaches | no | n/a | n/a | no Spray desk exists |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no Spray desk. The spray is a catalog action (`action-catalog.ts:231-238`) that opens the generic `ActionDialog` form.
- The ticket fields (`mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack`) are optional schema arguments rendered as flattened child inputs under "More arguments" (`action-catalog.ts:2418-2429`; `action-dialog.tsx:623-692`); nothing names them as the ticket, groups them or tracks completeness.
- The engine scores completeness over five precision fields (`spray-ticket-terms.ts:35-41, 56-109`), but no view renders it.
- Drift is priced by the ticket - complete plus read-back halves complaint odds, a specified ticket keeps three quarters, vague tickets draw rework hours (`spray-ticket-terms.ts:44-50, 169-220`) - and the player is never told which band their ticket is in.
- The stop-rule breach pauses the order and writes a notice, but there is no card showing the threshold, the current reading, "will pause" versus "will continue", and no receipt with the crossing reading and charge (`spray-ticket-terms.ts:262-340`).
- The read-back is a `confirmed` flag (`spray-ticket-terms.ts:106-109`); the prompt's side-by-side identity and day comparison does not exist.
- No qualified-operator panel on the ticket: certifications appear as generic worker fields (`action-fields.ts:170-175`) and the spray requirement is only in the tool description (`field-work.ts:374`).
- The execution board is split: the Work Orders desk lists paused/overdue orders (`work-orders-desk.tsx:383-445`), the coverage receipt shows zone progress (`coverage-receipt.tsx:98-160`), and pause/resume/cancel are not exposed as one coherent board.
- Instruction text is advisory in the strict-policy path (`spray-ticket-terms.ts:150-167`); the UI never says so, which the prompt explicitly forbids hiding.
- The estimated drift band does not exist, so nothing distinguishes an estimate from the settled drift term after the pass.
- The empty state cannot teach because there is no desk to hold it.

## Proposed UX

- **Spray desk, Ticket composer:** grouped fields - What (field, product, rate, unit), Where (zone, map reference), How much (acres, `rate x acres = product needed`), Safety (buffer, stop rule, rate card, read-back) - with a completeness meter and each missing field named in place. The label card is a collapsible side panel, not a second screen.
- **Completeness meter:** five segments (Map, Buffer, Stop rule, Rate card, Read-back) that fill as fields are entered; the drift band ("halves complaint odds" / "three quarters" / "vague - rework risk") updates with it.
- **Drift-exposure preview:** buffer, wind, downwind deposition estimate and a band, explicitly labelled Estimate, with the basis cited.
- **Stop-rule card:** thresholds, current reading, and a clear "will pause" or "will continue" state before booking; after activation, the last reading and the pause state.
- **Read-back confirmation:** ticket id, field, product, rate and day side by side with what the applicator read; a mismatch highlights the differing row and blocks activation until corrected.
- **Execution board:** machine, operator, start time, coverage so far, cost, and pause/resume/cancel controls with the ticket preserved.
- **Breach receipt:** crossing time, observed weather, the charge and any complaint, attributed to the pass, never the worker.
- **Primary flow:** field card -> scout -> open ticket -> fill until complete -> preview -> book -> activate -> watch stop rule -> coverage verify.
- **Progressive disclosure:** the composer keeps only What and How much open; Where and Safety collapse once complete, with their status summarized.

## Data and server needs

- `sprayTicketCompleteness`, `sprayTicketInstructionScore` and `sprayTicketDriftMultiplier` already exist (`spray-ticket-terms.ts:56-220`); project them into the turn context for the open draft or the last pass.
- `sprayTicketsForAudit` and `sprayTicketAuditLift` summarize tickets per order (`spray-ticket-terms.ts:352-399`); a per-order row (fields present, complete, read-back confirmed) would drive the board and the season book.
- The work order view already carries committed zones, coverage runs, invariants and `pausedReason` (`protocol.ts:4105-4114`); the execution board can be built from it.
- The stop-rule breach reason is emitted with an enabling tool; carry the reading and the charge in the same notice payload for the receipt.
- Residue and quality at sale already exist on the lot and sale side; the ticket book needs a link from pass to lot.

## Accessibility

- The completeness meter names each missing field; no colour-only red field.
- Rates show units (L/acre), money is tabular, and estimates are labelled.
- The composer is keyboard-complete with field-level errors announced.
- The read-back comparison is a two-column text table.
- Reduced motion removes coverage animations while the numbers settle immediately.
- 360 px: the grouped fields, stop-rule card and read-back table stack to one column without horizontal overflow; 44 px targets on Book, Activate and pause/resume; axe has no serious/critical violations on the desk and with the composer open; the completeness meter's accessible name lists the same missing fields it shows.

## Player mental model and learnability

- **Prerequisites:** a ticket tells someone else what to do.
- **Likely misconception:** a blank ticket is harmless, or the read-back is a formality. The drift term and identity check must be shown before the first pass.
- **First success:** writing a complete ticket and seeing a clean pass with no breach.
- **Teaching order:** fill the required fields -> read back -> book -> execute -> verify.
- **Safe practice:** practice mode; tickets can be edited before activation and a cancelled pass keeps its record.

## Usability risks

- **A vague ticket looks fine** - prevention: the completeness meter and named missing fields; recovery: fill them.
- **A breach is discovered only at the end** - prevention: the stop-rule state is visible during execution; recovery: pause and rebook.
- **The instruction grade is assumed to matter** - prevention: "advisory" is labelled when it is, and the drift term is shown when it changes.
- **The buffer is copied wrong** - prevention: a map-derived default with the source shown; recovery: recompute from the map.
- **A breach charge is read as a fine for the worker** - prevention: the receipt attributes it to the pass, not the person.
- **A missing optional field reads as zero** (no buffer typed showing 0 m) - prevention: blank fields say "not set" and the map default is offered, never assumed; recovery: the field names its source once filled.
- **The Book button is disabled with no visible reason** - prevention: the missing required field is named beside the button; recovery: the link focuses that field.
- **The estimated drift band is read as a settled exposure** - prevention: the band carries the word Estimate and its range, and the receipt shows the settled term when the pass runs.

## Emotional experience and pacing

- **Before:** focus - the field is waiting and the wind is moving.
- **During:** careful writing and the tension of watching the stop rule.
- **After:** pride in a clean pass; a lesson in a priced breach.
- **Peak and ending:** the peak is a pass stopped just in time; the ending is the season ticket book. Remove pointless paperwork: every field must visibly change what the pass costs or does.

## Juice and feedback moments

- **Ticket completes** (level 2): the completeness meter closes and the Book button enables; reduced motion: static meter; sound: none.
- **Pass executes** (level 2): coverage fills along the field and the cost settles; reduced motion: final coverage; sound: a soft engine pass, opt-in.
- **Breach priced** (level 2): a calm receipt card shows the reading and charge; reduced motion: static card; sound: one low tone, opt-in.

## Open questions

- How much field detail belongs on one ticket screen?
- Should a blank ticket be blocked outright, or allowed with a higher priced risk?
- How do we teach stop rules without making the player afraid to ever spray?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The composer names each missing field and shows completeness before booking.
- [ ] Drift exposure is labelled an estimate and changes with ticket completeness.
- [ ] A stop-rule breach produces a receipt with the reading, time and charge.
- [ ] The read-back is compared to the ticket identity and day.
- [ ] If instruction text is advisory, the UI says so instead of showing a fake grade.
- [ ] Coverage verification compares planned and applied values.
- [ ] No raw tool name, JSON, ticket id or machine id appears on the composer; the ticket is referenced by field, product and day, and the id is secondary text in the receipt.
- [ ] Rate, buffer, stop thresholds and acres are bounded, unit-labelled and defaulted from the label and the map with the source shown.
- [ ] The composer shows the field, product, qualification and current conditions beside each choice, and the deal - rate x acres, drift band, cost - before booking.
- [ ] Booking and execution each end in a receipt with `Do another`; a breach receipt carries the reading, time and charge.
- [ ] A blank optional field reads "not set", never 0; the drift band is labelled estimate with its range.
- [ ] The composer renders at 360 px without horizontal overflow and passes axe with no serious/critical violations.
- [ ] A test names the behaviour: booking with a missing buffer names the field, prices the higher drift band and never shows it as zero metres.

## Core dependencies (out of scope)

- Ticket parsing, completeness scoring and drift multipliers are engine rules (`spray-ticket-terms.ts`).
- Stop-rule weather and breach pricing are engine/weather settlement (`spray-ticket-terms.ts:241-340`).
- Scheduler execution, coverage, efficacy and residue sale gates are engine truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
