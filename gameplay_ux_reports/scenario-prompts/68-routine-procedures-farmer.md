# Routine procedures - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/68-routine-procedures-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the routine-procedure verbs (tag, dehorn, castrate, trim hooves, dental check) exist in the Guided care wizard with a herd picker and a preview, and the herd page already shows welfare parts, withdrawal clocks and an ordered sale gate, but there is no procedure card with a species gate, per-head cost, complication estimate and aftercare, no operator picker that shows specialty and certification, no complication follow-up card, no bounded procedure history, and no welfare trend.

## What the prompt asks for

- **See what is due:** procedure history per herd, species eligibility, follow-ups, operator qualification and one next action.
- **Match skill to task:** the operator specialty and safety certification a procedure needs, before it is attempted.
- **Perform with care:** dehorn, castrate, tag, trim hooves and do dental work with the real per-head cost, complication risk and a record.
- **Follow through:** complications, treatment, withdrawal and follow-up deadlines.
- **Work with the vet:** a paid vet visit, pregnancy check, birth assistance and shared treatment records.
- **See the value:** welfare, production, sale access and price, plus a season comparison of skilled, skipped and complicated procedures.
- **Never hide:** that a complication is a chance, that records are capped, the withdrawal length, and why a sale is blocked.
- An in-dialog receipt after confirm, and a review stage that keeps the herd and the selection when Back is pressed.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Due-procedure card per herd | partial | partial | no | `CareDueCard` renders `readiness.herdCare` (`animals-desk.tsx:2135-2177`, `herd-plan.ts:99-137`); no procedure name, skill or cost |
| Procedure verbs (tag, dehorn, castrate, hoof trim, dental) | yes | yes | no | `ROUTINE_PROCEDURE_VERBS` (`action-catalog.ts:114-151`) mapped to `manage_livestock` with `operatorId` (`:477-487`) |
| Species eligibility | no | partial | no | Engine `procedureAllowsSpecies` (`routine-husbandry.ts:107-115`, `:233-235`); the wizard lists every procedure for every herd (`animal-care-wizard.tsx:31-33`); only a `WRONG_SPECIES` message (`language.ts:296`) |
| Operator skill, specialty and certification picker | partial | partial | no | `operatorId` is an extra input (`action-catalog.ts:486`) but has no entity-option alias (`entity-options.ts:159-209`); worker readout has specialty (`worker-plan.ts:13-60`); engine gates (`routine-husbandry.ts:118-122`, `:236-244`) |
| Head count bounded by the herd, per-head cost, running total | partial | partial | no | Cost is `procedure.costCents x head` in the engine (`routine-husbandry.ts:259-262`); `head` is a generic integer with `min 1` and no max (`action-fields.ts:819-822`) |
| Complication chance, aftercare and withdrawal | no | partial | no | Rates 1-8% and a 14-day withdrawal (`routine-husbandry.ts:39-101`, `:185`, `:273-277`); none of it is projected |
| Follow-up card with countdown and treatment | no | partial | no | Follow-up day and treatment are recorded (`routine-husbandry.ts:278-300`); the herd page shows `TreatmentClockList` only (`animals-desk.tsx:862-875`) |
| Procedure history and record cap | no | partial | no | `MAX_PROCEDURES_PER_HERD = 20` (`routine-husbandry.ts:183`, `:255-258`); records are not projected, only used for a sale multiplier (`observe.ts:556-564`) |
| Vet card with fee and shared records | no | no | no | `call_vet` exists in the engine (`registry-livestock-husbandry.ts:1588`) but not in the dashboard catalog; vet care costs $150 (`care.ts:121-127`) |
| Welfare report with drivers and trend | partial | partial | no | Chip and parts on the herd board (`animals-desk.tsx:2960-2981`, `:3002-3024`; `herd-plan.ts:1661-1690`); `get_welfare_report` action (`action-catalog.ts:1132-1137`) opens with no herd prefill |
| Sale gate with the welfare multiplier | partial | partial | no | `SaleGateBanner` plus `saleGate` (`herd-plan.ts:853-914`); the welfare premium is a chip, not a gate row |
| Season comparison of procedures | no | no | no | `season-recap.ts:163-177` has a herd-value row only |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- No herd care card: `CareDueCard` prints a due list and the raw `enablingTool` string (`animals-desk.tsx:2165-2169`), with no procedure name, skill requirement, per-head cost or welfare effect.
- The care wizard is a two-step generic form - herd, then every available animal operation (`animal-care-wizard.tsx:31-37`, `:93-159`); it does not filter by species, show the operator requirement, or offer a head count.
- `operatorId` is a blind field: no `workerId`-style alias maps it to `workerOptions` (`entity-options.ts:159-209`), so a player cannot pick a named hand with their specialty and certification from the procedure form.
- The skill gate is discovered after the fact: the preview says a skilled operator is required (`season-plan.ts:317-321`) and the engine may refuse with `SKILL_TOO_LOW` (`language.ts:289-290`), but the dialog cannot show the minimum against the chosen operator.
- Complication risk is invisible before commitment and its outcome is not surfaced as a follow-up: the engine seeds a complication, posts 50% extra cost, starts a 14-day withdrawal and sets a follow-up day (`routine-husbandry.ts:273-300`), but nothing in the UI names that follow-up.
- Procedure records are bounded at 20 and dropped oldest-first (`routine-husbandry.ts:183`, `:255-258`); the cap is never explained and the history tab shows only generic linked records (`animals-desk.tsx:2022-2028`).
- No vet card: `call_vet` is an engine action but has no catalog verb, fee preview or treatment-record link in the dashboard.
- The welfare report is a chip and a parts line, not a report: no trend, no driver table, no "which procedure moves this", and no text summary for the gauge (`animals-desk.tsx:2960-3024`).
- There is no season comparison of procedures by welfare, cost or complication; the recap shows terminal herd value only (`season-recap.ts:163-177`).

## Proposed UX

- **Herd care card (Animals desk, above the herd board):** one row per herd with species, head, welfare band and score, due procedures as named chips ("Hoof trim - due"), open complications with a countdown, and one primary verb; sorted by urgency, not by id.
- **Procedure sheet (a bottom sheet at 360 px):** only species-eligible procedures; each row shows per-head cost, minimum skill, specialty/certification badge, complication chance labelled "estimate", welfare delta and the aftercare/withdrawal it may create.
- **Operator picker:** searchable rows grouped Available / Off shift / Uncertified, each naming skill, specialty and certification; a disabled row carries its reason ("needs livestock_safety certification") and a link to the crew training path.
- **Head stepper:** whole number 1 to the herd's head, default the due head, with "$/head x head = total" and the cash after the procedure updating beside it.
- **Review stage:** herd, procedure, operator, head, per-head and total cost, complication estimate, possible withdrawal and welfare delta together; Back returns to the same herd and procedure.
- **In-dialog receipt:** seal, herd, procedure, head treated, per-head and total cost, welfare change, withdrawal end day, complication yes/no with its follow-up date; dismissed by the player.
- **Follow-up card:** on the herd page and inbox - the complication in plain words, the treatment recorded, the withdrawal countdown, the next check day, and Treat / Call vet buttons.
- **Welfare report panel:** index with band, each driver with its value or "not published", a short trend table and the procedures that would move it; the gauge gets a text summary.
- **Vet card:** reason picker, published fee, what the report will contain, and the shared treatment/withdrawal state after the visit.
- **Sale gate:** add a welfare row with the multiplier and a plain explanation, so the healthy-herd premium is visible where the sale is decided.
- **Empty state:** "No animals yet. Buy a herd, then the care card lists the first due procedure."
- **Primary flow:** care card -> procedure -> operator -> head -> review -> confirm -> receipt -> follow-up or welfare report.

## Data and server needs

- Project the bounded procedure records (id, procedure, day, complication, follow-up due day, withdrawal ticks, cost) onto `HerdView`; today `procedures` is read only for the sale multiplier (`observe.ts:556-564`).
- Add a `workerId`-family alias for `operatorId` in `buildEntityOptions` (`entity-options.ts:159-209`), and project each worker's specialty, certifications, availability and shift hours.
- Extend `PreviewResult.details` for procedures with head, per-head cost, total, complication estimate, withdrawal days and welfare delta.
- Project a welfare report object (band, score, premium, drivers, issues) with the shape `welfareReadout` already parses (`herd-plan.ts:1661-1690`), plus a short history for the trend.
- Project the vet-visit fee and treatment record from `call_vet`, and the procedure cap and records kept.
- Keep the procedure catalog, skill gates, complication roll and welfare curve engine-owned; the UI displays their outputs and never estimates a complication outcome.

## Accessibility

- Keyboard path: herd board -> care card -> procedure sheet -> operator -> head -> review -> confirm; the action dialog already traps focus and restores it (`action-dialog.tsx:137`, `:225-228`), and herd tabs support arrow keys (`animals-desk.tsx:1853-1871`).
- Every state carries a word as well as a tone: welfare band, withdrawal, complication and species gate.
- Units always: head, $/head, total $, days, % and ticks, in tabular figures.
- The complication chance is written "6% (estimate)", never a colour or a bar alone; the welfare trend has a text summary and a table toggle.
- Reduced motion removes the record stamp while the settled values remain; sound is opt-in (`juice.ts:6-21`).
- 8th-grade copy: castration, dehorning, withdrawal and welfare index explained on first use; the glossary covers withdrawal (`glossary.ts:173-177`) but not the procedures.
- At 360 px the procedure sheet is one column with a sticky confirm bar, 44 px steppers and operator rows, and no horizontal overflow.
- Axe serious/critical clean; each control's accessible name matches its visible label (procedure, operator, head).

## Player mental model and learnability

- **Prerequisites:** animals need handling; some procedures happen once and some need aftercare; a sick or under-skilled attempt can go wrong.
- **Likely misconception:** "A procedure is a one-click upgrade and any hand can do it." The sheet shows the skill gate, the complication estimate and the follow-up path.
- **First success:** a clean procedure by a skilled operator, with the record stamped and the welfare chip improved.
- **Teaching order:** inspect the herd, assign a skilled hand, perform a simple tag, handle a complication, call the vet, then read the sale gate.
- **Safe practice:** practice herd; the review previews cost and risk; a complication is recoverable with treatment.

## Usability risks

- **An under-skilled operator is assigned** - prevention: the operator row shows skill against the requirement and confirm stays disabled; recovery: the training path is one link away.
- **A complication is missed** - prevention: the follow-up card appears in the inbox and on the herd card with a countdown; recovery: treat or call the vet from the card.
- **A routine procedure is confused with a treatment** - prevention: the care card separates "routine" from "health" and explains each; recovery: the vet card owns illness.
- **The complication chance is read as a promise of safety** - prevention: label it an estimate and show aftercare; recovery: the follow-up is already on the receipt.
- **A procedure row is disabled with no visible reason** - prevention: each row names the failing gate (species, certification, cap); recovery: the row links to the training path, species list or cap explanation.
- **Trust risk: a record disappears at the cap** - prevention: show "20 of 20 records kept; the oldest retires first" before the next procedure; recovery: the history keeps the retired record's receipt.

## Emotional experience and pacing

- **Before:** tenderness and a little responsibility - these are living animals.
- **During:** focused competence - restraint, skill, record.
- **After:** satisfaction when welfare rises; concern when a complication appears.
- **Peak and ending:** the peak is a herd sold healthy at a good price; the ending is the season welfare report. Remove the feeling of callousness: the copy treats animals with respect, never as a resource bar.

## Juice and feedback moments

- **Procedure completes** (level 2): the record stamps with its bounded entry and the welfare chip improves; reduced motion: static record; sound: a soft, warm tone, opt-in.
- **Complication appears** (level 2): a calm amber follow-up card with the countdown; reduced motion: static card; sound: one low note, opt-in.
- **Vet report returns** (level 1): the report row lands with treatment and withdrawal; reduced motion: static row; sound: none.
- **Healthy herd sale** (level 3): the sale ticket shows the welfare multiplier and settles; reduced motion: final ticket; sound: a quiet, warm chime, opt-in.

## Open questions

- Individual animals or an aggregate herd for procedures - which is teachable at standard detail?
- How much procedure detail is useful before it becomes medical jargon?
- Should a complication ever be fatal, or always recoverable at a cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A procedure shows the species gate, skill and certification requirement and per-head cost.
- [ ] An under-skilled rejection names the training or certification path.
- [ ] A complication creates a visible follow-up with a countdown and a treatment path.
- [ ] Procedure records are bounded and the cap is explained when reached.
- [ ] Withdrawal blocks the sale and links to the countdown.
- [ ] The welfare report shows its drivers and the procedures that move them.
- [ ] An unpublished complication outcome or future welfare index shows an honest unavailable state.
- [ ] No raw tool name, JSON or herd/worker id appears on the sheet; the operator comes from a labelled picker.
- [ ] Head is a bounded whole number (1 to herd head), unit-labelled, defaulted, and the total updates from it.
- [ ] The complication chance is labelled an estimate.
- [ ] The review shows head, operator, cost, risk, withdrawal and welfare together, and the confirm ends in an in-dialog receipt.
- [ ] At 360 px the sheet has no horizontal overflow and 44 px targets; Escape closes with focus back on the herd card.

## Core dependencies (out of scope)

- Procedure catalog, species eligibility, skill gates, complication outcomes and the 20-record cap are engine models (`routine-husbandry.ts:39-101`, `:183`, `:213-360`); the UI displays their outputs.
- Operator specialty and safety certification authority is the engine's (`routine-husbandry.ts:118-122`, `:236-244`).
- Welfare index, sale multipliers, treatment and withdrawal are engine rules; a future welfare value the engine does not publish stays unavailable rather than estimated.
- Vet-visit effects and treatment records are engine settlement.
