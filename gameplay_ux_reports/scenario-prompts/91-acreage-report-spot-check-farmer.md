# Acreage-report and spot-check farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk inspects program records with a timeline, spot-check line, financial rows and NAV delta, and the relevant tools exist, but there is no always-visible FSA card, acreage wizard, tolerance readiness panel, documents checklist, stacking map or receivables strip.

## What the prompt asks for

- See the whole program picture: base acres, APH, planted history, filed acres, the election, report and payment deadlines, stacking state and what is pending.
- File acreage reports that match the ground: crop, acres and year bound to planted history, with a confirmation showing the difference from last year and from what is planted.
- Survive the spot check: the 5% tolerance in plain language before payment day, which acres will be compared, and what happens if over or under.
- Close every document: required documents per program, closure with references, and a clear refusal when one is missing.
- Keep programs compatible: stacking conflicts before applying, and an election corrected without losing what was filed.
- Understand the money: FSA cash at payment separated from extended receivables, with the haircut applied to a real pending balance and a due date visible.
- Learn from the season: an accurate filing path compared with a sloppy one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| FSA card always visible with base acres, APH, planted history, filed acres, election, deadlines, stacking state | partial | partial | no | Records render a generic field list with financial, timeline, spot-check, audit and NAV sections (`programs-desk.tsx:595-680`, `program-plan.ts:200-457`); `get_fsa_payment` returns baseAcres, plantedAcres, plantedSource, filedAcres, eligibilityReasons and documentsComplete (`finance.ts:1740-1790`, `fsa.ts:33-70`) but no card projects them; deadlines are a flat list in `office-dialog.tsx:629-655` |
| Acreage report wizard bound to planted history with a difference confirmation | partial | partial | no | `file_acreage_report` validates crop, year and the report deadline (`finance.ts:1810-1870`); the guided application wizard (`program-application-wizard.tsx:56-150`) prefills a program id, not acres, and never shows planted versus filed |
| Spot-check readiness: 5% tolerance in plain language, compared acres, over/under status | partial | no | no | `spotCheckStatus` reads whatever spot-check fields a record carries (`program-plan.ts:407-457`, rendered at `programs-desk.tsx:208-263`); the real `acreageSpotCheck` result (`programs.ts:895-935`, `fsa.ts:120`) appears only in `get_fsa_payment` data (`finance.ts:1777`) and is never shown; the tolerance is `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`programs.ts:896`) |
| Document closure with a refusal by name | partial | partial | no | `close_program_documents` resolves the transitive closure and refuses missing documents (`programs.ts:1818-1900`); it opens as a generic form; no checklist or per-document row |
| Stacking conflicts shown before applying, election switchable | partial | partial | no | `apply_grant` returns `conflictsWith` (`programs.ts:571-580`, `753-796`); `programPlan` warns heuristically by shared field or same record kind (`program-plan.ts:160-180`); no stacking map and no election switch UI |
| Money: cash at payment versus receivables, haircut on a real balance, due date | partial | partial | no | `programFinancials` groups payment, AGI, limit, premium and clawback and marks a derived remaining as estimate (`program-plan.ts:255-304`); `fsaReceivableValuation` is returned by `get_fsa_payment` (`finance.ts:1758-1770`); the Finance desk has no receivable, haircut or spot-check surface (grep found none in `finance-desk.tsx`) |
| Deadline chips that turn amber inside a week | partial | partial | no | `dayTone` uses a 14-day warning band, not one week, and only for the selected record (`programs-desk.tsx:91-104`, `154-206`) |
| Learn from the season: accurate versus sloppy filing | partial | no | no | `season-recap.tsx:50-165` is a generic money/score recap with no filing comparison |

Legend: yes = the surface exists and is specific to the requirement; partial = a generic or inferred version exists; no = no player-facing surface.

## Gaps

- No FSA card. The Programs desk is a record browser; the closest thing to an overview is four count chips (Applications, Certifications, Leases, Open deadlines) at `programs-desk.tsx:520-526`.
- No planted-versus-filed bar per crop and no base acres or APH headline, although `get_fsa_payment` already returns them (`finance.ts:1740-1790`).
- No acreage wizard. `file_acreage_report` (`finance.ts:1810`) is a raw schema form; nothing prefills acres from planted history with the source shown, and nothing compares last year's filed acres.
- No spot-check readiness panel. The tolerance, the acres behind it and the evidence source exist in `acreageSpotCheck` (`programs.ts:895-935`) but only inside a tool result; the desk's Spot check section shows day, result and note from record fields (`programs-desk.tsx:208-263`).
- The spot-check status is not distinguished from a hard pass: `spotCheckStatus` has `passed`/`failed` but nothing says the check uses payment-day evidence or that being inside tolerance today is provisional (`program-plan.ts:396-457`).
- No documents checklist. `close_program_documents` can refuse by name (`programs.ts:1823`), but the refusal appears as a tool error, not a row with a reference field and a close action.
- No stacking map. Conflicts are only visible after an `apply_grant` rejection with `conflictsWith` (`programs.ts:571-580`), and the desk wizard's pre-warning is a heuristic on shared fields or record kinds (`program-plan.ts:160-180`).
- No receivables strip and no haircut display; `fsaReceivableValuation` is computed server-side (`finance.ts:1762-1768`) and never rendered.
- Deadline provenance is not shown: the timeline derives labels from field-name regexes (`program-plan.ts:313-344`) and can show a day with no source authority, while the prompt requires naming the source and showing two authorities when they disagree.
- The payment estimate is not marked as an estimate in the desk; `programFinancials` marks only the derived "remaining" row (`program-plan.ts:292-301`).
- No completion path for an election correction: switching ARC and PLC is a tool call with no UI that preserves filed acres.
- `suggestions.ts` has no program suggestion - no deadline warning, no spot-check risk, no document due - only the generic deadline card at `suggestions.ts:316-331`.

## Proposed UX

- **Programs desk, top to bottom:** an FSA card that is always visible, then the Acreage report wizard, Spot-check readiness, Documents checklist, Stacking map and Receivables strip - six panels, each with a primary verb, not a wall of tables.
- **FSA card:** crop selector, base acres, APH band, a filed-versus-planted bar per crop with the evidence source, the ARC/PLC election, and three deadline chips (election, report, payment) that turn amber inside a week and name their source ("report deadline: day 259").
- **Acreage wizard:** one decision per step - crop, acres prefilled from planted history with "from field history: 182 ac" beside the number, year, review - each step with a reversible Back and a one-line "what this does". The review shows filed versus planted, the percentage difference, the programs affected and the estimated payment or withholding.
- **Spot-check readiness panel:** "Planted this year: 182 acres. Filed: 180. Difference: 1.1% (2 acres) - inside the 5% tolerance today; the check uses payment-day evidence." A table of crop, planted evidence source, filed acres, difference and status, plus a plain over/under explanation.
- **Documents checklist:** one row per required document with filed, closed or missing, a reference field and a close action; the refusal names the missing document inline.
- **Stacking map:** program tiles connected where they can stack, a conflict line with its reason between incompatible ones, and an election switch that shows what is already filed before changing it.
- **Receivables strip:** each pending payment with amount, haircut, net, due date and a settled-versus-estimate marker.
- **Empty state:** "No acreage filed yet. Start with the crop you planted; the wizard prefills from your field history."

## Data and server needs

- Add an `FsaDeskView` to `protocol.ts`/`DeskViews`: per-crop base acres, APH, planted acres and source, filed acres, election, deadlines with sources, documents with state, stacking conflicts, receivables with haircut and due day, and the spot-check result.
- Project `fsaPaymentReadout` (`fsa.ts:71-190`) into the desk instead of leaving it inside the `get_fsa_payment` tool result (`finance.ts:1740`).
- Expose `file_acreage_report` (`finance.ts:1810`), `apply_grant` (`programs.ts:503`), `close_program_documents` (`programs.ts:1818`) and `get_fsa_payment` (`finance.ts:1704`) as structured desk data and curated catalog entries.
- Return the spot-check result before payment day: filed, planted, variance acres and percent, tolerance and pass flag from `acreageSpotCheck` (`programs.ts:895-935`).
- Publish deadline authority per deadline so the chip can name its source; where two authorities disagree, return both.
- If the engine does not publish a projected payment before settlement, return an explicit "estimate unavailable" instead of a made-up number.

## Accessibility

- Full keyboard path: Programs desk -> FSA card -> wizard -> review -> confirm; focus is trapped and restored.
- No colour-only status: deadlines, tolerance, stacking and withholding each carry an icon and a word.
- Percentages always show the acres behind them: "1.1% (2 acres of 182)".
- The stacking map has a list view; the spot-check table is sortable and has a text summary.
- Reduced motion removes the bar and map transitions; the numbers are final.
- Eighth-grade copy; "APH", "base acres", "tolerance", "sequestration" and "haircut" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** a government program pays based on what you planted and reported; reporting happens before payment; a checker may compare the report to the ground.
- **Likely misconception:** that filing more acres earns more money. The correction is the over-filing warning and the spot-check panel showing that excess acres can withhold payment.
- **First success:** file one report that matches planted history and see the payment estimate with a green tolerance band.
- **Teaching order:** what the program pays, then file a report, then see the tolerance comparison, then close documents, then stacking, then receivables.
- **Safe practice:** practice mode with a forgiving year; a report can be re-filed before the deadline; an election can be switched before it settles.

## Usability risks

- **Filed acres are assumed independent of planted acres** - prevention: the wizard prefills from history and shows the source next to the number; recovery: an edit that reopens the spot-check panel.
- **The tolerance is read as a hard pass** - prevention: the panel says "within tolerance today; the check uses payment-day evidence"; recovery: the evidence table.
- **A withheld payment looks like a lost payment** - prevention: the notice says "withheld", the amount and the recovery path; recovery: the FSA card's pending row.
- **Two dates are trusted as one** - prevention: every deadline names its source, and disagreeing authorities are shown as both with a "confirm with your office" note rather than silently reconciled.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then reassurance as the desk shows the picture in one place.
- **During:** steady diligence, with a small tension spike on the spot-check panel.
- **After:** relief when the tolerance band is green and the payment lands; resolve when a withholding appears with a fix.
- **Peak and ending:** the peak is payment day with everything matching; the ending is the receivable strip settling and the season recap. Remove the helpless feeling: every refusal must name what to do.

## Juice and feedback moments

- **Report filed** (level 2): the filed marker stamps and the tolerance band settles to its colour and label; reduced motion: static marker and band; sound: a soft stamp, opt-in.
- **Spot check passes** (level 3): the payment line settles and the withheld row reads zero; reduced motion: final numbers; sound: a short confident chime, opt-in.
- **Stacking conflict** (level 2): the two tiles hold with a calm amber line and the reason; reduced motion: static line; sound: one low note, opt-in.
- **Deadline approaching** (level 1): the deadline chip ticks from days to hours with a neutral tone; reduced motion: static chip; sound: none.

## Open questions

- Is the 5% tolerance more clearly taught as a percentage, as acres, or as a money range?
- Should the spot-check panel show the exact planted evidence by default, or only after the student asks "why"?
- Do students understand a receivable as money owed later, or does it need a calendar metaphor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The FSA card shows filed versus planted acres per crop before any report is filed.
- [ ] The spot-check panel shows the tolerance as a percentage with the acres behind it and the evidence source.
- [ ] An over-filed or under-filed report is flagged before payment day, not only at payment.
- [ ] Document closure lists each required document and refuses a missing one by name.
- [ ] A stacking conflict is shown before the application, with the conflicting programs named.
- [ ] Payments distinguish cash-at-payment from receivables, and a haircut shows the balance it applies to.
- [ ] Every deadline names its source, and conflicting deadline authorities are shown as both, never silently reconciled.
- [ ] Each stage (orientation, filing, spot check, closure, stacking, receivables) has a player-facing surface with an enabling action.

## Core dependencies (out of scope)

- Tolerance rounding, planted-acres precedence, payment formulas, sequestration, haircuts and receivable rollover are engine math; the UI displays them.
- Which deadline authority is authoritative is an engine question; until it is settled the UI must show both without inventing agreement.
- Program eligibility gates (AGI, base acres, conservation) and stacking rules are engine truth.
- If the engine does not publish a projected payment before settlement, the card shows "estimate unavailable" rather than a made-up number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - No FSA card. The Programs desk is a record browser; the closest thing to an overview is four count chips (Applications, Certifications, Leases, Open deadlines) at `programs-desk.tsx:520-526`.
  - No planted-versus-filed bar per crop and no base acres or APH headline, although `get_fsa_payment` already returns them (`finance.ts:1740-1790`).
  - No acreage wizard. `file_acreage_report` (`finance.ts:1810`) is a raw schema form; nothing prefills acres from planted history with the source shown, and nothing compares last year's filed acres.
  - No spot-check readiness panel. The tolerance, the acres behind it and the evidence source exist in `acreageSpotCheck` (`programs.ts:895-935`) but only inside a tool result; the desk's Spot check section shows day, result and note from record fields (`programs-desk.tsx:208-263`).
  - The spot-check status is not distinguished from a hard pass: `spotCheckStatus` has `passed`/`failed` but nothing says the check uses payment-day evidence or that being inside tolerance today is provisional (`program-plan.ts:396-457`).
  - No documents checklist. `close_program_documents` can refuse by name (`programs.ts:1823`), but the refusal appears as a tool error, not a row with a reference field and a close action.
  - No stacking map. Conflicts are only visible after an `apply_grant` rejection with `conflictsWith` (`programs.ts:571-580`), and the desk wizard's pre-warning is a heuristic on shared fields or record kinds (`program-plan.ts:160-180`).
  - No receivables strip and no haircut display; `fsaReceivableValuation` is computed server-side (`finance.ts:1762-1768`) and never rendered.
  - Deadline provenance is not shown: the timeline derives labels from field-name regexes (`program-plan.ts:313-344`) and can show a day with no source authority, while the prompt requires naming the source and showing two authorities when they disagree.
  - The payment estimate is not marked as an estimate in the desk; `programFinancials` marks only the derived "remaining" row (`program-plan.ts:292-301`).
  - No completion path for an election correction: switching ARC and PLC is a tool call with no UI that preserves filed acres.
  - `suggestions.ts` has no program suggestion - no deadline warning, no spot-check risk, no document due - only the generic deadline card at `suggestions.ts:316-331`.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
