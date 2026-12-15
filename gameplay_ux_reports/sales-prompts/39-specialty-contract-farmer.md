# Specialty contract programmes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/39-specialty-contract-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has the full programme machinery (terms table, document gates, cleanout evidence, isolation, off-type tolerance, clamped discounts, malting claim) and the delivery dialog names the specialty path, but the dashboard has no programme board, no terms panel, no lot passport with programme identity, and no guided way to sign a contract or file its documents.

## What the prompt asks for

- A programme board with premium, deadline, required documents and eligibility.
- A terms panel: specs, tolerance, isolation, cleanout hours, premium ceiling and what a failed lot pays.
- Preparation actions: file documents, clean the combine and bins, keep the crop isolated, take a sample.
- A lot passport that stamps programme identity and four gate rows (documents, cleanout, isolation, off-type), each with state, measured value, requirement and fix action.
- A cleanout wizard with hours per machine and bin against the requirement, and an evidence log.
- A settlement preview: premium capped at the ceiling, discount clamped at its maximum, net, and the commodity alternative side by side.
- A settlement ticket that stays in the dialog, with a link back to the passport.
- Plain-language rejection reasons on the passport, never a bare toast.
- Read-only gate measures: the player takes actions, never types a measured value.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme board / cards | no | partial | no | `get_specialty_terms` lists the published terms (`markets-specialty.ts:765`); no dashboard component shows programmes |
| Terms panel (specs, ceiling, failed-lot price) | no | partial | no | Terms live in `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:669-1036`) and are only readable through the tool |
| Sign a programme contract | no | partial | no | `sign_specialty_contract` is Manual-only (`markets-specialty.ts:372`); no guided action exists |
| File documents | no | partial | no | `file_specialty_document` is Manual-only (`markets-specialty.ts:560`) |
| Cleanout with evidence | no | partial | no | `cleanoutHoursLoggedFromRecords` and `cleanoutEvidenceStatus` (`specialty-contracts.ts:243-290`); work orders exist but no programme context |
| Isolation | partial | partial | no | `record_isolation` tool (`markets-specialty.ts:698`); only surfaced from the seed board (`seed-production-card.tsx:31-34`) and one suggestion (`suggestions.ts:362-380`) |
| Sample / off-type | partial | partial | no | Guided `Sample a lot` action (`action-catalog.ts:911-916`); `sample_lot` accepts a programme id (`action-fields.ts:770-780`) |
| Lot passport with programme identity and gate rows | no | no | no | The storage passport has no programme identity, protein or germination (`lot-quality.ts:375-540`); gates exist only in `specialtyIdentityGates` (`specialty-contracts.ts:1194-1270`) |
| Delivery with settlement preview | partial | partial | no | Guided `Deliver a specialty contract` (`action-catalog.ts:775-780`) with a dry-run ticket labelled `Specialty path` (`settlement-preview.ts:404-408`) |
| Failed-lot downgrade explained | partial | partial | no | Engine clamps the discount and never pays the premium (`specialty-contracts.ts:186-204`, `:333-350`); the ticket shows the lines but no reason |
| In-dialog ticket with link to the passport | partial | no | no | Generic receipt stage (`action-dialog.tsx:883-981`); there is no passport to link to |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The guided delivery action requires a `contract_id` and `lot_id`; the contract field has no programme picker, so a contract must already have been signed through a Manual tool.
- No component reads `signedSpecialtyContracts` as anything but a raw record row; the programme name, premium and documents stay inside the fields blob.
- The passport never shows the stamped programme identity, so the prompt's central lesson - identity is stamped on the lot, not claimed - cannot be taught.
- Gate measures are computed (`specialtyIdentityGates`) but never projected to the player as rows with values and requirements.
- The cleanout evidence rule (`0/0 is not evidence`) is engine-only; the UI cannot show `1 of 3 bins`.
- The settlement preview names the path but not the programme, the premium cap, the clamped discount, or the commodity alternative.
- A refusal keeps its reason in the tool details, but the dialog shows only the outcome banner; nothing stays on the lot afterwards.
- The premium ceiling and the failed-lot price are never visible before delivery.

## Proposed UX

- **Programme board (Market desk, a single collapsible card).** One row per open programme: crop icon, name, `premium up to $0.35/bu`, `delivery day 240`, a `documents required` chip and an eligibility badge (`you qualify` / `2 gates open`). The board is collapsed by default once a contract is signed.
- **Programme detail (one dialog).** A short terms table (premium, specs, off-type tolerance, isolation, cleanout hours, documents, delivery window, failed-lot price) and a `What this buyer checks` explainer. Primary verb `Sign contract`; once signed, `Prepare a lot`.
- **Lot passport (lot detail, one panel).** Header: crop, variety, quantity, unit, and a stamped chip `Malting programme · contract 42-17` (read-only, no edit control anywhere). Below it four gate rows: `Documents`, `Cleanout`, `Isolation`, `Off-type`, each `[Pass | Missing | At risk]`, the measured value, the requirement, and one fix button (`File document`, `Start cleanout`, `Choose another bin`, `Take a sample`).
- **Cleanout wizard.** Machines and bins as a short step list; whole hours per item with a running total `4 of 6 h`; each entry appends to an evidence log with day and source.
- **Settlement preview.** `Programme net $12,480` versus `As commodity $10,920`, premium `$0.35/bu capped at the ceiling`, discount `-$0.08/bu (clamped at -$0.40)`, and every gate with its value against its requirement; a gate predicted to fail is named here, not at the scale house.
- **Settlement ticket.** Stays in the dialog until dismissed: programme, lot, quantity, premium, discount, net, the commodity comparison and `Back to passport`.
- **Primary flow:** Market > Specialty -> programme -> sign -> passport -> prepare gates -> deliver -> preview -> confirm -> ticket.
- **Empty state:** `No specialty programmes are open for your crops right now. Elevator and direct sales are always available.`

## Data and server needs

- A typed programme view: programme id, name, crop scope, premium text and ceiling, delivery day, documents, obligations, traps, unit, recurring slots and shortfall penalty - the fields already on `SpecialtyProgrammeTerms` (`specialty-contracts.ts:525-558`).
- A passport view per lot: `programmeId`, `approvedSkuId`, `variety`, `isolationDistanceM/RequiredM`, `cleanoutHoursLogged/Required`, `cleanoutEvidence`, `offTypePct`, `refugeAcres/Total`, `stewardshipAuditPassed`, `sampleId`, `sampledDay` and the six gate booleans (`SpecialtyIdentityRecord`, `SpecialtyIdentityGates`, `specialty-contracts.ts:1156-1270`).
- Guided actions for `sign_specialty_contract` and `file_specialty_document` with programme and document pickers and bounded fields.
- Publish the failed-lot price and the clamped discount on the settlement preview (`failedLotPriceCents`, `clampSpecialtyDiscountCents`, `specialty-contracts.ts:186-204`, `:333-350`).
- Redaction: publish the premium ceiling and gate results; keep the buyer's internal grading draw hidden.

## Accessibility

- Keyboard path: Market board -> programme card -> detail -> document/cleanout actions -> deliver dialog -> confirm, with a visible focus ring and a focus trap in dialogs.
- Gate states use icon plus text (`Pass`, `Missing`, `At risk`), never colour alone.
- Numbers carry units and tabular figures; premiums and discounts are per bushel with a dollar total.
- The settlement comparison is a table with a text summary; no chart is needed to understand it.
- Reduced motion removes the ticket-stamp animation; the day advance is instant.
- Programme jargon (identity preserved, off-type, cleanout) has glossary entries.
- At 360 px the passport's gate rows stack value, requirement and fix button on their own lines, and the comparison scrolls inside its own table region.

## Player mental model and learnability

- **Prerequisites:** the student has harvested and sold once at the elevator, and can read a lot passport.
- **Likely misconception:** a premium programme can be claimed by relabelling a lot. Identity is stamped on the lot; preparation is what earns the premium.
- **First success:** file one document on a simple programme, deliver a conforming lot, and read the premium line on the settlement ticket.
- **Teaching order:** programme card and terms, document gate, cleanout evidence, isolation, off-type sample, settlement preview versus commodity.
- **Safe practice:** the first programme has one document; every gate row pairs its measured value with the requirement and a fix action; `Sell as commodity` is always one click away.

## Usability risks

- **Accepting 0/0 cleanout as evidenced** - prevention: the passport marks unevidenced cleanout `Missing`, never `Pass`; recovery: `Start cleanout` opens the work order.
- **Delivering with a red gate** - prevention: the passport predicts which gates would fail on delivery day; recovery: the downgraded ticket pays commodity less a discount and never shows the programme premium.
- **Missing the premium ceiling** - prevention: the premium is always shown capped at the published ceiling; recovery: the ticket notes when the cap applied.
- **Editing stamped identity** - prevention: the passport identity is read-only; recovery: there is no control to edit it, so the rule is learned by absence.
- **Trust risk: the premium preview read as settled before the lot is sampled** - prevention: the premium carries an estimate tag until the formal sample exists; recovery: the ticket shows the spec result that decided the final premium.
- **A downgraded ticket's discount read as zero** - prevention: the discount line always appears, even at 0c, with `capped at` noted when it hits the ceiling; recovery: the ticket repeats the reason and the commodity comparison.
- **The delivery quantity silently clamped to the contract** - prevention: the field max is the contract remainder and an over-entry names it; recovery: the quick pick fills the legal maximum.

## Emotional experience and pacing

- **Before:** the pull of a premium opportunity.
- **During:** purposeful preparation - bin cleaning, documents, sampling - with visible gate progress.
- **After:** pride on a premium ticket; an understandable lesson on a downgrade.
- **Peak and ending:** the settlement preview is the peak; the inbox ticket is the ending. Remove ambiguity: the deciding gate is always named.

## Juice and feedback moments

- **Gate row turns green** (level 2): the state icon flips to `Pass` with the measured value; reduced motion: instant icon swap; sound: none.
- **Cleanout wizard** (level 1): bins fill into the running total against the requirement; reduced motion: progress text; sound: none.
- **Settlement preview** (level 1): programme and commodity columns align with the discount clamped and noted; reduced motion: table only; sound: none.
- **Settlement ticket** (level 3, milestone): the ticket stamps into the inbox with the final numbers; reduced motion: static ticket; sound: a ticket stamp, opt-in.

## Open questions

- Is one document the right first gate, or does starting with cleanout teach the work better?
- Do students compare programme versus commodity prices before delivering?
- Is a ceiling note motivating or demotivating after a lot is already conforming?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every gate shows its measured value, the requirement and the action that fixes it before delivery.
- [ ] Delivery shows a settlement preview with premium, discount and net, and requires confirmation.
- [ ] A downgraded lot pays commodity less a discount, shows the reason and never displays the programme premium.
- [ ] Programme premium and commodity alternative are both visible before the player commits a lot.
- [ ] The settlement ticket and journal line reconcile exactly to the preview.
- [ ] The passport's identity is read-only: no control lets the player edit stamped identity or caller marks.
- [ ] A failed delivery leaves the lot saleable elsewhere and explains the next valid action.
- [ ] No raw tool name, JSON, lot id or programme id appears on the board, passport or ticket; the programme is named and the lot shown by crop, variety and quantity.
- [ ] Every gate measure on the passport is read-only and changes only through a named action (file, cleanout, resample, move bin).
- [ ] A test names the downgrade behaviour: an out-of-spec lot's ticket shows commodity less the clamped discount and never the programme premium.

## Core dependencies (out of scope)

- Exact programme terms, premium ceilings, tolerance percentages, isolation distance, cleanout hours and failed-lot pricing come from the engine and catalog (`specialty-contracts.ts:186-204`, `:525-1036`); the UI renders them as published values.
- Document filing and cleanout evidence are persisted in engine state (`specialty-contracts.ts:243-290`); multi-year programme contracts and buyer standing effects depend on the core contract model.
- Lab turnaround and sampling precision are engine rules; the UI only shows the requested sample and the returned result.
