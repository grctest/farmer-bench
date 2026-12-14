# Routine procedures (dehorn, castrate, tag, hoof trim, dental) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/68-routine-procedures-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine prices, gates and records every routine procedure and the herd page already shows withdrawal clocks and a sale block, but the Guided Farm has no herd care card, procedure history, skill badge, complication follow-up or welfare report, and the procedure verbs are not in the action catalog at all.

## What the prompt asks for

- **See what is due:** procedure history, species eligibility, follow-ups, operator qualifications and the next action per herd.
- **Match skill to task:** show the operator specialty and safety certification a procedure needs before it is attempted.
- **Perform with care:** dehorn, castrate, tag, trim hooves and do dental work with the real per-head cost, complication risk and record.
- **Follow through:** handle complications, treatment, withdrawal and follow-up deadlines.
- **Work with the vet:** call the vet, run a pregnancy check, assist a birth and treat alongside routine work.
- **See the value:** welfare, production, sale access and price, and a season comparison of skilled, skipped and complicated procedures.
- **Screens and panels:** herd care card, procedure dialog, skill badge, follow-up card, welfare report, vet card, sale gate, empty state.
- **Warnings:** under-skilled operator, missing certification, species mismatch, procedure cap reached, open withdrawal, complication that needs the vet.
- **Never hide:** that a complication is a chance rather than a certainty, that records are capped, the withdrawal length, or why a sale is blocked.
- **Accessibility:** full keyboard path, icon plus word, units, a text welfare trend, reduced motion, 8th-grade copy with "castration", "withdrawal" and "welfare index" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Procedure catalog, cost and species eligibility | no | partial | partial | `ROUTINE_PROCEDURES` (`routine-husbandry.ts:38-102`); species refusal `SPECIES_NOT_ALLOWED` (`:234`) and swine detail (`registry-livestock-husbandry.ts:1384-1392`) |
| Operator skill, specialty and certification gate | no | partial | no | `minSkill`/`SKILL_TOO_LOW` (`routine-husbandry.ts:237`), `stockperson` specialty and `livestock_safety` cert (`:121-122`, `:165-180`, `:243`) |
| Perform a procedure with cost and record | no | yes | partial | `manage_livestock` dispatch (`registry-livestock-husbandry.ts:1372-1420`, `:1593-1597`); per-head cost (`routine-husbandry.ts:258-261`) |
| Procedure history and record cap | no | partial | partial | Capped at `MAX_PROCEDURES_PER_HERD = 20` (`routine-husbandry.ts:183`, `:256-257`); only raw linked records in History (`animals-desk.tsx:745-751`) |
| Complication, treatment and withdrawal | partial | partial | partial | Seeded complication, 14-day withdrawal, half-cost extra fee (`routine-husbandry.ts:273-300`); generic clocks (`animals-desk.tsx:711-721`; `herd-plan.ts:281-329`) |
| Follow-up card with countdown and recovery path | no | no | no | `followUpDueDay` is persisted (`routine-husbandry.ts:292-297`) but not projected in `HerdDetailView` (`observe.ts:1364-1379`) |
| Welfare report with drivers and trend | no | partial | partial | Score/band/premium (`livestock-welfare.ts:54-55`, `:198-223`); `welfare` action is not on the Animals desk (`animals-desk.tsx:46-49`; `action-catalog.ts:727-739`) |
| Vet card and shared treatment state | no | partial | partial | Vet, pregnancy-check and assist-birth handlers (`registry-livestock-husbandry.ts:1583-1592`); no card or shared state view |
| Sale gate naming the withdrawal | partial | partial | partial | `SaleBlockBanner` (`animals-desk.tsx:299-313`, `:954-962`); `saleBlock` (`herd-plan.ts:625-652`) |
| Empty "no animals yet" state | partial | n/a | n/a | "No herds on the farm yet." (`animals-desk.tsx:934-935`) but no next-step care copy |
| Season comparison of procedures | no | no | no | Generic `SeasonRecap` (`season-recap.tsx:50`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- **No procedure surface in Guided Farm.** The action catalog's animal entries (`action-catalog.ts:208-410`) have no dehorn, castrate, tag, hoof-trim or dental verb, so the Guided care wizard (`animal-care-wizard.tsx:25-36`) and the herd card's action row (`animals-desk.tsx:976-990`) can never offer them. The player must find `manage_livestock action=dehorn` in the manual tool picker.
- **No skill badge or training path.** The specialty and certification live only in engine code (`routine-husbandry.ts:121-122`); the workforce panel and the care wizard do not mention them, so a `SKILL_TOO_LOW` or `OPERATOR_NOT_QUALIFIED` refusal (`:237`, `:243`) arrives without the training route the prompt requires.
- **No follow-up card.** A complication writes a treatment, a withdrawal and `followUpDueDay` (`routine-husbandry.ts:273-300`), but the herd detail projection omits procedures (`observe.ts:1364-1379`), so the only trace is a generic withdrawal row in the Health tab. Nothing shows "complication, treat or call the vet by day N".
- **No procedure history list.** The History tab dumps every linked record with all fields (`animals-desk.tsx:745-751`), so the record cap (`routine-husbandry.ts:183`) is never explained when the oldest record rolls off.
- **Welfare report unreachable.** `get_welfare_report` is filtered out of the Animals desk by its tool pattern (`animals-desk.tsx:46-49`) and only the certification desk mentions welfare (`certification-desk.tsx:15-18`); the herd page shows a condition gauge (`animals-desk.tsx:690`) that prefers health over the welfare score (`herd-plan.ts:486-521`).
- **Procedure score and sale multiplier are published but invisible.** The observation builds a per-herd `procedureScore` and `procedureSaleMultiplier` (`observe.ts:518-529`, `:551`, `:632`), but no protocol view or desk consumes them.
- **Complication chance is never labelled an estimate.** The rates are engine constants (`routine-husbandry.ts:46`, `:55`, `:64`, `:81`, `:90`) that the tool form does not project; the player sees only the deterministic cost.
- **Vet work is a generic form.** `call_vet`, `pregnancy_check` and `assist_birth` open in the same schema form as any other action, with no fee card, report or shared treatment state (`registry-livestock-husbandry.ts:1583-1592`).
- **Action crowding.** The herd card keeps only three actions (`animals-desk.tsx:802-805`) and the record page sixteen (`:899`), so husbandry verbs are buried behind herd-status and sale.
- **Glossary gap.** `withdrawal` is defined (`glossary.ts:149-155`) but castration, dehorning, welfare index and aftercare are not.

## Proposed UX

- **Procedures tab on the herd page** (alongside Home, Feed, Health, Breeding, Sell, History): a bounded table of the last procedures with procedure name, day, operator, cost, complication badge and a "follow-up due day N" row; the cap is stated in the footer ("20 records kept; the oldest rolls off").
- **Care card on the herd board** whenever something is due: one row per due procedure with species glyph, a plain name, the estimated cost per head, the operator's skill against the minimum, and one primary verb ("Perform", "Assign a hand", or "Postpone with reason").
- **Skill badge** next to the operator picker: `Stockperson` specialty chip and `Livestock safety` certification chip, green when qualified, amber with "Training path" when not; the path opens the workforce panel filtered to the herd's procedure.
- **Procedure dialog:** species gate, head count, operator, per-head cost times head, "Complication chance: 6% (estimate - a seeded roll at Night)" and "Aftercare: 14-day withdrawal if it happens", plus the welfare effect ("Welfare +1") and the sale multiplier if it changes.
- **Follow-up card** on the Health tab and in the inbox: "Complication from castration on day 122 - 14-day withdrawal, follow-up due day 136", with "Treat" and "Call the vet" buttons and the recovery path.
- **Welfare report panel:** the index as a gauge with the band word, the drivers as rows (space, housing, health, bedding, SCC, care, procedures, facilities) and the procedures that would move each, plus a text trend ("Welfare 62, down 4 since day 90").
- **Vet card:** the reason, the fee, the expected report and the shared withdrawal state, with a link to the Health board.
- **Primary flow:** open Animals -> herd card -> Procedures tab -> due row -> assign a skilled operator -> preview -> confirm -> the record lands and the welfare gauge moves -> advance Night -> a complication appears as a follow-up -> treat or call the vet -> the sale gate reopens when the withdrawal lapses.
- Empty state: "No animals yet. Buy a herd, then the care card lists the first due procedure."

## Data and server needs

- Project a procedure catalog view (id, label, cost, min skill, species, welfare delta, complication rate band, withdrawal days) into `TurnContext`, or expose it through a read tool such as `get_herd_health_status`; today it is engine-only (`routine-husbandry.ts:38-102`).
- Add `procedures` (bounded, with id, procedureId, day, operator, complication, followUpDueDay, withdrawalTicks) and `welfare.issues` to `HerdDetailView` (`observe.ts:1364-1379`) so the tab and follow-up can be drawn without importing engine types.
- Surface `procedureScore` and `procedureSaleMultiplier` (`observe.ts:518-529`) in `SalesDeskView` or the herd detail, typed in `protocol.ts` (`DeskViews`, `protocol.ts:928-960`).
- Type the `culls`, `auctions`, `disposal` and `credentials` slices or add a purpose-built health slice; `credentials` currently carries welfare rows as `unknown`.
- Add a follow-up alert id `procedure:{herd}:{record}` to the observation alerts so the inbox and suggestion strip can route it.
- Include the operator qualification and remaining withdrawal in the refusal `data` (the handler already names the procedure; add the training path id).

## Accessibility

- Keyboard: herd board -> herd page -> Procedures tab -> procedure dialog -> preview -> confirm, with focus trapped in the dialog (`action-dialog.tsx:64`) and restored to the row on close; the tablist already supports arrow/Home/End (`animals-desk.tsx:608-626`).
- Every risk (skill, certification, complication, withdrawal, cap) carries an icon and a word, never colour alone; the existing `RiskBadge` is the pattern.
- Units always: head, $/head, $ total, days, %; tabular figures for counts and money (`animals-desk.tsx:179`).
- The complication chance and the welfare trend have text equivalents; a trend table toggle follows the prompt.
- Reduced motion removes the record stamp; the settled values remain. Sound is opt-in.
- Copy: 8th-grade; "castration", "dehorning", "withdrawal" and "welfare index" get first-use plain-language explanations, linked to the glossary.

## Player mental model and learnability

- **Prerequisites:** animals need handling and care; a procedure costs money and some need a skilled person; a complication can delay a sale.
- **Likely misconception:** "a procedure is a one-click upgrade and any worker can do it." The skill gate, the complication follow-up and the welfare report must show otherwise before the first confirmation.
- **First success:** a clean ear-tag on a small herd, performed by a qualified hand, with the record visible and the welfare gauge unchanged or up.
- **Teaching order:** inspect -> assign a skilled operator -> perform the simple tag -> read the record -> handle a complication -> call the vet -> read the sale gate.
- **Safe practice:** practice mode with one herd; the preview is free; a complication is recoverable with treatment; the dialog labels the chance as an estimate.

## Usability risks

- **An under-skilled operator is assigned** - prevention: the dialog shows skill against the minimum and disables Confirm until it passes; recovery: the training path is one link away.
- **A complication is missed** - prevention: the follow-up card sits in the inbox and on the herd card with a day countdown; recovery: Treat or Call the vet from the same card.
- **A procedure is read as a treatment** - prevention: the care card separates "Routine" from "Health" with a one-line explanation of each; recovery: the vet card owns illness.
- **Trust risk: the complication chance is read as a promise of safety** - prevention: label it an estimate, show the aftercare and the withdrawal length, and never imply a guarantee; recovery: the outcome card states the roll result and the next step.

## Emotional experience and pacing

- **Before:** tenderness and a little responsibility - these are living animals.
- **During:** focused competence - restraint, skill, record, with the cost and the chance in view but not shouting.
- **After:** satisfaction when the welfare report rises; a sober beat when a complication appears, never shame.
- **Peak and ending:** the peak is a herd sold healthy at a good price with a clean procedure history; the ending is the season welfare report. Remove callousness: copy treats animals as animals, never as a resource bar.

## Juice and feedback moments

- **Procedure record stamps** (level 2): the row lands with its bounded entry and the welfare chip nudges; reduced motion: static row; sound: one soft, warm tone, opt-in.
- **Complication appears** (level 2): a calm amber card with the follow-up and countdown; reduced motion: static card; sound: one low note, opt-in.
- **Vet report returns** (level 1): the report row lands with treatment and withdrawal; reduced motion: static row; sound: none.
- **Healthy herd sale** (level 3, milestone): the sale ticket shows the welfare multiplier and settles; reduced motion: final ticket; sound: a quiet warm chime, opt-in.

## Open questions

- Should the player see individual animals or the aggregate herd for procedures at standard detail?
- How much procedure detail is teachable before it becomes medical jargon a student skips?
- Should a complication ever be fatal, or always recoverable with cost and a withdrawal?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A procedure shows the species gate, the skill and certification requirement, and the per-head cost.
- [ ] An under-skilled refusal names the training or certification path.
- [ ] A complication creates a visible follow-up with a countdown and a treatment path.
- [ ] Procedure records are bounded and the cap is explained when reached.
- [ ] Withdrawal blocks the sale and links to the countdown.
- [ ] The welfare report shows its drivers and the procedures that move them.
- [ ] Any value the engine does not publish - an exact complication outcome, a future welfare index - shows an honest unavailable state.

## Core dependencies (out of scope)

- Procedure catalog values, species eligibility and complication outcomes are engine models (`routine-husbandry.ts:38-102`, `:273-300`); the UI displays their outputs.
- Operator skill, specialty and certification rules are engine authority (`:121-180`).
- Welfare index, sale multiplier, treatment and withdrawal are engine rules (`livestock-welfare.ts:234-240`).
- If the engine does not publish a complication outcome or a future welfare value, the UI shows an honest unavailable state rather than estimating one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - **No procedure surface in Guided Farm.** The action catalog's animal entries (`action-catalog.ts:208-410`) have no dehorn, castrate, tag, hoof-trim or dental verb, so the Guided care wizard (`animal-care-wizard.tsx:25-36`) and the herd card's action row (`animals-desk.tsx:976-990`) can never offer them. The player must find `manage_livestock action=dehorn` in the manual tool picker.
  - **No skill badge or training path.** The specialty and certification live only in engine code (`routine-husbandry.ts:121-122`); the workforce panel and the care wizard do not mention them, so a `SKILL_TOO_LOW` or `OPERATOR_NOT_QUALIFIED` refusal (`:237`, `:243`) arrives without the training route the prompt requires.
  - **No follow-up card.** A complication writes a treatment, a withdrawal and `followUpDueDay` (`routine-husbandry.ts:273-300`), but the herd detail projection omits procedures (`observe.ts:1364-1379`), so the only trace is a generic withdrawal row in the Health tab. Nothing shows "complication, treat or call the vet by day N".
  - **No procedure history list.** The History tab dumps every linked record with all fields (`animals-desk.tsx:745-751`), so the record cap (`routine-husbandry.ts:183`) is never explained when the oldest record rolls off.
  - **Welfare report unreachable.** `get_welfare_report` is filtered out of the Animals desk by its tool pattern (`animals-desk.tsx:46-49`) and only the certification desk mentions welfare (`certification-desk.tsx:15-18`); the herd page shows a condition gauge (`animals-desk.tsx:690`) that prefers health over the welfare score (`herd-plan.ts:486-521`). - likely addressed - verify
  - **Procedure score and sale multiplier are published but invisible.** The observation builds a per-herd `procedureScore` and `procedureSaleMultiplier` (`observe.ts:518-529`, `:551`, `:632`), but no protocol view or desk consumes them. - likely addressed - verify
  - **Complication chance is never labelled an estimate.** The rates are engine constants (`routine-husbandry.ts:46`, `:55`, `:64`, `:81`, `:90`) that the tool form does not project; the player sees only the deterministic cost.
  - **Vet work is a generic form.** `call_vet`, `pregnancy_check` and `assist_birth` open in the same schema form as any other action, with no fee card, report or shared treatment state (`registry-livestock-husbandry.ts:1583-1592`).
  - **Action crowding.** The herd card keeps only three actions (`animals-desk.tsx:802-805`) and the record page sixteen (`:899`), so husbandry verbs are buried behind herd-status and sale.
  - **Glossary gap.** `withdrawal` is defined (`glossary.ts:149-155`) but castration, dehorning, welfare index and aftercare are not. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
