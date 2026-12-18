# Routine procedures - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/68-routine-procedures-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current tree still exposes the five skilled-hand verbs over `manage_livestock` (`src/_astro/src/game/action-catalog.ts:118-155`, `:481-491`), a welfare readout with named components and issues (`src/_astro/src/game/herd-plan.ts:1664-1690`) and an ordered sale gate (`src/_astro/src/game/herd-plan.ts:855-880`), and a shared in-dialog receipt stage (`src/_astro/src/components/game/action-dialog.tsx:1043-1112`). What is missing is the *procedure layer* the prompt asks for: a due-procedure card that names the procedure, species gate, per-head cost and welfare effect; a named-operator picker (no `operatorId` alias exists in `src/_astro/src/game/entity-options.ts:159-169`); any preview of complication chance or aftercare; a follow-up card; a bounded history; and a vet card (`call_vet` has no catalog verb at all). The generic head field is still `min 1` with no maximum (`src/_astro/src/game/action-fields.ts:846-856`), so the "bounded 1-to-herd-head" criterion is unmet.

## What the prompt asks for

- **See what is due:** procedure history, species eligibility, follow-ups, operator qualifications and the next action per herd.
- **Match skill to task:** which operator specialty and safety certification a procedure needs, shown before the attempt.
- **Perform with care:** dehorn, castrate, tag, trim hooves and do dental work with real per-head cost, complication risk and a record.
- **Follow through:** complications, treatment, withdrawal and follow-up deadlines as visible cards.
- **Work with the vet:** call the vet, pregnancy check, assist a birth and treat alongside routine work.
- **See the value:** welfare, production, sale access and price, plus a season comparison of skilled, skipped and complicated procedures.
- **Never hide:** that a complication is a chance, that records are capped, the withdrawal length and why a sale is blocked.
- **Receipt:** confirm ends in an in-dialog receipt with seal, head, costs, welfare change, withdrawal end day and any complication.
- **Deal on one screen:** a review stage restating head, operator, cost, risk, withdrawal and welfare, with Back preserving the selection.
- **Operator picker:** searchable rows grouped Available / Off shift / Uncertified, each row naming skill, specialty and certification.
- **Bounded head count:** whole number 1 to herd head, default the due head, per-head cost and running total shown.
- **Accessibility:** keyboard path, no colour-only status, units, tabular figures, 360 px bottom sheet, 44 px targets, axe-clean, Escape with focus return.

## Current UX support

Legend: yes = a named current surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Five skilled procedure verbs | yes | yes | partial | `action-catalog.ts:118-155` maps tag/dehorn/castrate/hoof/dental to `manage_livestock` at `:481-491` |
| Due-procedure card per herd | partial | partial | no | `herd-plan.ts:1656` lists 'Procedures' as a welfare component; herd cards in `animals-desk.tsx:3053-3101` show welfare band/components, no due list |
| Species eligibility shown before choice | no | partial | no | `language.ts:300` has a `WRONG_SPECIES` message; no gate on the care list (`action-catalog.ts:481-491`) |
| Named operator picker with skill/specialty/certification | no | partial | no | `operatorId` has no alias in `entity-options.ts:159-169`; worker rows exist in `worker-plan.ts` but not in this form |
| Bounded head count, per-head cost, running total | partial | partial | no | `action-fields.ts:846-856` gives `head` min 1, no max; preview costs are engine-owned |
| Complication chance & aftercare in preview | no | partial | no | `language.ts:293-299` explains skill/complication only after failure; no estimate line in preview |
| Follow-up card with countdown & treatment | partial | partial | no | `herd-plan.ts:1693-1699` `TreatmentClock` type; `animals-desk.tsx` renders withdrawal clocks, not procedure follow-ups |
| Procedure history & record cap | no | partial | no | `herd-plan.ts:1656` names the component; no bounded history table or cap disclosure on a desk |
| Vet card with fee and shared records | no | partial | no | `action-catalog.ts` has no `call_vet` verb; `language.ts` has no vet-visit preview copy |
| Welfare report with drivers and trend | partial | partial | no | `welfareReadout` (`herd-plan.ts:1664-1690`) publishes band/score/premium/components/issues; tile at `animals-desk.tsx:3053-3101` has no trend |
| Sale gate with welfare multiplier | partial | partial | no | `herd-plan.ts:855-880` ordered gate; premium shown as a chip at `animals-desk.tsx:3063-3067` |
| Season comparison of procedures | no | no | no | `season-recap.ts:210-213` has only a 'Herd value' money row |
| In-dialog receipt after confirm | yes | yes | no | `ReceiptStage` (`action-dialog.tsx:1043-1112`) gives seal, tool receipt and outcome banners |
| Escape/focus-safe dialog at 360 px | yes | yes | partial | focus trap `action-dialog.tsx:166`, dirty-Escape `:262-271`, bottom-sheet layout `:307-316` |

## Gaps

- **No procedure card.** The care list is six catalogue verbs (`action-catalog.ts:118-155`) with descriptions; the herd card `animals-desk.tsx:3053-3101` shows welfare band, score and premium but no due procedure, species gate, skill requirement or per-head cost.
- **Operator is a blind field.** `extraInputs: ['operatorId']` (`action-catalog.ts:490`) never reaches `buildEntityOptions`, whose alias pairs stop at `workerId` (`entity-options.ts:159-169`). A player cannot pick a named hand with visible skill, specialty and certification.
- **Skill gate discovered after the fact.** `language.ts:293-294` explains `SKILL_TOO_LOW` only on rejection; the dialog cannot show minimum skill against the chosen operator before confirm.
- **Head is unbounded.** `action-fields.ts:846-856` defines `head`/`headCount` as `min: 1, integer`, with no `max` derived from the herd; the "1 to herd head with running total" acceptance criterion cannot pass.
- **Complication is invisible before commitment.** The engine seeds a complication and follow-up, but no current preview or desk surface publishes a chance estimate or aftercare; the only player copy is the failure message at `language.ts:299`.
- **No follow-up or bounded history.** `TreatmentClock` exists (`herd-plan.ts:1693-1699`) but is used for treatments, not procedure records; the 20-record cap is never named on any desk.
- **No vet action.** `action-catalog.ts` exposes no `call_vet`; the vet's fee, report and shared treatment state cannot be previewed from Guided Farm.
- **Welfare is a chip, not a report.** `welfareReadout` (`herd-plan.ts:1664-1690`) has band, score, premium, components and issues, but the tile (`animals-desk.tsx:3053-3101`) shows no trend, no "which procedure moves this", and no text summary for any gauge.
- **No season comparison.** `season-recap.ts:210-213` reports only terminal herd value; skilled, skipped and complicated procedures are not separated.

## Proposed UX

Reuse the existing Office dialog shell (`office-dialog.tsx:264-293`) and the shared action dialog/receipt (`action-dialog.tsx:1043-1112`); add no new desk.

- **Herd care card** at the top of the Animals tab: one row per herd with species, head, welfare band and score, due procedures as named chips, open complications with a countdown, and one primary verb; sort by urgency, not id. Reuse `welfareReadout` (`herd-plan.ts:1664-1690`) so components and issues stay honest.
- **Procedure sheet (360 px bottom sheet):** list only species-eligible procedures; each row shows per-head cost, minimum skill, specialty/certification badge, a complication chance labelled "(estimate)", the welfare delta and the aftercare/withdrawal it may create. Species-ineligible rows are disabled with the species reason on the face.
- **Operator picker:** searchable rows grouped Available / Off shift / Uncertified, each naming skill, specialty and certification; add a `workerId`-family alias for `operatorId` in `entity-options.ts:159-169` so the generic control becomes a named picker. A disabled row states the missing certification and links to the existing Train a worker verb (`action-catalog.ts:685-689`).
- **Head stepper:** whole number 1 to the herd's head, default the due head; show "$/head x head = total" and cash after, updating live. This is a bounded field definition change in `action-fields.ts:846-856`, not an engine change.
- **Review stage:** herd, procedure, operator, head, per-head and total cost, complication estimate, possible withdrawal and welfare delta together; Back returns to the same herd and procedure rather than restarting.
- **In-dialog receipt:** seal, procedure, head treated, per-head/total cost, welfare change, withdrawal end day and complication yes/no with follow-up date; dismissed by the player, never replaced by a toast.
- **Follow-up card:** on the herd page and inbox — the complication in plain words, treatment, withdrawal countdown, next check day, Treat / Call vet buttons. Reuse `TreatmentClock` (`herd-plan.ts:1693-1699`).
- **Welfare report panel:** band, score, each driver or "not published", a short trend table and the procedures that move it; add a text summary to any gauge.
- **Vet card:** reason picker, published fee, what the report will contain, and the shared treatment/withdrawal state after the visit.
- **Empty state:** "No animals yet. Buy a herd, then the care card lists the first due procedure."
- **Primary flow:** care card -> procedure -> operator -> head -> review -> confirm -> receipt -> follow-up or welfare report.

## Data and server needs

- Project the bounded procedure records (procedure, day, complication, follow-up due day, withdrawal ticks, cost, records kept/cap) onto the herd observation; today `procedure` is only a welfare-component name (`herd-plan.ts:1656`).
- Add an `operatorId -> workerId` alias in `buildEntityOptions` (`entity-options.ts:159-169`) and publish each worker's specialty, certifications, availability and shift hours.
- Extend `PreviewResult.details` (server-side `src/_elysia/app/src/sessions/preview-details.ts:20-64` already bounds depth/keys and strips `seed`) with head, per-head cost, total, complication estimate, withdrawal days and welfare delta. Note the 40-key/4-depth cap: procedure detail must be intentionally small.
- Publish a welfare report object shaped as `welfareReadout` already parses (`herd-plan.ts:1664-1690`) plus a short history for the trend; keep absent drivers absent rather than zero.
- Publish the vet-visit fee and treatment record, and the procedure cap/records-kept count.
- Keep procedure catalog, species gates, skill gates, complication roll, welfare curve and the 20-record cap engine-owned; the UI never estimates a complication outcome or a future welfare index.
- Redaction: worker/certification data is operator-owned but not secret; no seed, model key or operator token may appear in a preview (the preview flattener already drops `seed` keys at `preview-details.ts:8`, `:30`).

## Accessibility

- Keyboard path: Office dialog -> Animals tab -> herd card -> care card -> procedure sheet -> operator -> head -> review -> confirm. The action dialog traps focus (`action-dialog.tsx:166`), restores it, traps Escape with a dirty-discard prompt (`:262-271`) and supports Ctrl/Cmd+Enter at preview (`:272-281`); herd tabs support arrow keys (`animals-desk.tsx:1961-1977`).
- Welfare band, withdrawal, complication and species gate carry a word and icon as well as a tone; the tone helpers at `animals-desk.tsx:813-815` are not the only carrier.
- Units always: head, $/head, total $, days, % and ticks, tabular figures for counts and money.
- Complication chance is written "6% (estimate)", never a bar alone; the welfare trend gets a text summary and a table toggle.
- Reduced motion removes the record stamp while settled values remain; sound is opt-in (`juice.ts:5-15`, `juiceClass` at `:18-34` caps Guided Farm at 2 and milestones at 3).
- 8th-grade copy: castration, dehorning, withdrawal and welfare index explained on first use; the glossary covers related terms (`glossary.ts`), procedure terms need entries.
- At 360 px the sheet is one column with a sticky confirm bar, 44 px steppers and operator rows, no horizontal overflow.
- Axe serious/critical clean; each control's accessible name matches its visible label (procedure, operator, head).

## Player mental model and learnability

- **Prerequisites:** animals need handling; some procedures happen once, some need aftercare; a sick or under-skilled attempt can go wrong.
- **Likely misconception:** "A procedure is a one-click upgrade and any hand can do it." The sheet shows the skill gate, the complication estimate and the follow-up path; the skill gate is named before commitment, not only in `language.ts:293`.
- **First success:** a clean procedure by a skilled operator, record stamped, welfare chip improved.
- **Teaching order:** inspect the herd -> assign a skilled hand -> perform a simple tag -> handle a complication -> call the vet -> read the sale gate.
- **Safe practice:** practice herd; review previews cost and risk; a complication is recoverable with treatment, so failure teaches rather than punishes.

## Usability risks

- **Under-skilled operator assigned** - prevention: operator row shows skill against the requirement and confirm stays disabled with the reason; recovery: the Train a worker path (`action-catalog.ts:685-689`) is one link away.
- **Complication missed** - prevention: follow-up card in inbox and on herd card with a countdown; recovery: treat or call the vet from the card.
- **Routine procedure confused with treatment** - prevention: care card separates "routine" from "health" and explains each; recovery: the vet card owns illness.
- **Chance read as a promise of safety** - prevention: label it "(estimate)" and show aftercare; recovery: the follow-up is already on the receipt.
- **Procedure row disabled with no visible reason** - prevention: each row names the failing gate (species, certification, cap) on its face; recovery: the row links to the training path, species list or cap explanation.
- **Trust risk: a record disappears at the cap** - prevention: show "20 of 20 records kept; the oldest retires first" before the next procedure; recovery: the receipt for the retired record stays inspectable in the journal.
- **Unpublished welfare driver reads as zero** - prevention: a driver the engine does not publish shows "not published", never 0 (`welfareReadout` only includes present values, `herd-plan.ts:1671-1677`); recovery: the report lists exactly what is published.

## Emotional experience and pacing

- **Before:** tenderness and responsibility - these are living animals, not a resource bar.
- **During:** focused competence - restraint, skill, record; decision surface stays at juice level 1 (`juice.ts:11-15`).
- **After:** satisfaction when the welfare report rises; concern when a complication appears.
- **Peak and ending:** the peak is a herd sold healthy at a good price; the ending is the season welfare report. Remove callousness: copy treats animals with respect and never euphemises castration or dehorning.

## Juice and feedback moments

- **Procedure completes** (level 2): the record stamps with its bounded entry and the welfare chip improves; reduced motion: static record; sound: a soft warm tone, opt-in.
- **Complication appears** (level 2): a calm amber follow-up card with the countdown; reduced motion: static card; sound: one low note, opt-in.
- **Vet report returns** (level 1): the report row lands with treatment and withdrawal; reduced motion: static row; sound: none.
- **Healthy herd sale** (level 3, earned): the sale ticket shows the welfare multiplier and settles; reduced motion: final ticket; sound: a quiet warm chime, opt-in.

## Open questions

- Should the player see individual animals or an aggregate herd for routine procedures, and at what detail level?
- How much procedure detail is teachable before it becomes medical jargon for an 8th-grade reader?
- Should a complication ever be fatal, or always recoverable at a stated cost?

## Acceptance criteria

- [ ] A student can complete a procedure without reading JSON or a tool name.
- [ ] The review shows head, operator, cost, complication estimate, withdrawal and welfare together before confirm.
- [ ] Confirm ends in an in-dialog receipt that stays until dismissed, not a toast.
- [ ] A procedure shows the species gate, the skill and certification requirement and the per-head cost.
- [ ] An under-skilled rejection names the training or certification path.
- [ ] A complication creates a visible follow-up with a countdown and a treatment path.
- [ ] Procedure records are bounded and the cap is explained when reached.
- [ ] Withdrawal blocks the sale and links to the countdown (`herd-plan.ts:855-880`).
- [ ] The welfare report shows its drivers and the procedures that move them.
- [ ] An unpublished complication outcome or future welfare index shows an honest unavailable state.
- [ ] No raw tool name, JSON or herd/worker id appears on the sheet; the operator comes from a labelled picker.
- [ ] Head is a bounded whole number (1 to herd head), unit-labelled, defaulted, and the total updates from it.
- [ ] The complication chance is labelled "(estimate)" and an unpublished welfare driver reads "not published", never 0.
- [ ] At 360 px the sheet has no horizontal overflow and 44 px targets; Escape closes with focus back on the herd card; axe is serious/critical clean.

## Core dependencies (out of scope)

- Procedure catalog, species eligibility, skill gates, complication outcomes and the 20-record cap are engine models (`src/farmbench/engine/routine-husbandry.ts`); the UI displays their outputs and never invents a complication.
- Operator specialty and safety-certification authority is the engine's (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts`); the UI only renders what is published.
- Welfare index, sale multipliers, treatment and withdrawal are engine rules; a future welfare value the engine does not publish stays unavailable rather than estimated.
- Vet-visit effects and treatment records are engine settlement. No engine, scoring or catalog change is proposed here.
