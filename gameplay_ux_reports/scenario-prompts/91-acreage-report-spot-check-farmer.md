# Acreage-report and spot-check farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Programs desk has a real application wizard with a three-line plan preview, per-record timeline, spot-check and audit sections, NAV delta and related deadlines, and the FSA engine already computes base acres, planted evidence, filed acres, tolerance and a non-payable payment estimate, but none of that comparison reaches the player, and acreage filing, document closure, stacking and receivables are generic tool dialogs with no desk surface.

## What the prompt asks for

- An FSA card with base acres, APH, planted history, filed acres, elections, report and payment deadlines, stacking state and pending items.
- An acreage report wizard where crop, acres and year are bound to planted history, prefilled with the source shown, and reviewed against last year and against what is planted.
- Spot-check readiness in plain language: the 5% tolerance before payment day, which acres will be compared, and what happens when over or under.
- A documents checklist per program, with references, closure, and a clear refusal when one is missing.
- A stacking map showing conflicts before applying, and an election that can be corrected without losing filings.
- Receivables that separate FSA cash at payment from extended receivables, with the haircut applied to a real pending balance and a due date.
- A season comparison of an accurate filing path against a sloppy one.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| FSA card with base acres, APH, filed vs planted, deadlines | no | partial | no | `get_fsa_payment` returns baseAcres, plantedAcres, plantedSource, filedAcres, spot check and payment (`finance.ts:1817-1905`, `fsa.ts:60-153`); no component renders it as a card |
| Acreage report wizard bound to planted history | partial | partial | no | `ProgramApplicationWizard` walks program -> acres -> review (`program-application-wizard.tsx:37-236`); `file_acreage_report` is a generic form with only crop and filedAcres (`action-fields.ts:1038-1041`, `finance.ts:1923`) |
| Spot-check readiness with tolerance and acres behind it | partial | partial | no | `SpotCheckSection` prints whatever spot-check fields a record carries (`programs-desk.tsx:217-272`, `program-plan.ts:397-458`); it never compares filed with planted or computes a tolerance band |
| Documents checklist with references and closure | no | partial | no | `close_program_documents` is an engine tool (`programs.ts:1818`) with no checklist, no per-document row and no refusal surface |
| Stacking map with conflicts before applying | partial | partial | no | The wizard preview lists stacking warnings from records (`program-plan.ts:171-188`); `apply_grant` is a tool (`programs.ts:503`), and no map or conflict line exists |
| Receivables strip with haircut, net and due date | no | partial | no | `get_fsa_payment` returns a `receivableValuation` (`finance.ts:1830-1852`); nothing shows the pending balance, haircut and due date together |
| Deadline chips with their source | partial | partial | no | `TimelineSection` reads deadline fields on a record (`programs-desk.tsx:163-214`) and related deadlines list daysUntil and amount (`:508-535`, `:723-758`); no source is named |
| Cash at payment vs receivable, settled vs estimate | partial | partial | no | `FinancialsSection` prints payment and premium rows from record fields (`programs-desk.tsx:115-159`); no separation of cash and receivable |
| Warnings: report due, outside tolerance, document open, election conflict, receivable overdue | partial | partial | no | Deadline tones and warnings (`programs-desk.tsx:100-114`, `program-plan.ts:145-170`); no tolerance, document or receivable warning |
| Plain-language journal rejections | partial | partial | no | `PROGRAM_CONFLICT` and `ACREAGE_SPOT_CHECK_FAILED` are in `language.ts:101-122`; `ACREAGE_REPORT_MISSING` (`tool-codes.ts:147`) is not |
| Season comparison of accurate vs sloppy filing | no | no | no | The season recap has no program section (`season-recap.tsx:51-130`) |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **No FSA card.** Base acres, APH, planted evidence, filed acres and pending payment exist in the FSA readout but only as a tool response.
- **The wizard does not file acreage.** It opens a program application; `file_acreage_report` is a two-field form with no year, no planted-history prefill and no tolerance review (`action-fields.ts:1038-1041`).
- **The tolerance is never shown as a comparison.** The spot-check panel reads stored fields instead of `planted vs filed` with the percentage and acres behind it.
- **No planted-evidence source.** The player cannot see which record the engine treats as planted acres.
- **No document checklist.** Closure is an opaque tool call that resolves a transitive set (`programs.ts:1818-1880`), with no row per document and no named refusal.
- **No stacking map.** Warnings are prose in the wizard preview; there is no tile or conflict line, and no way to switch an election from the desk.
- **No receivables strip.** The valuation is a single number in a tool result.
- **Deadlines carry no source.** Two authorities that disagree would collapse into one anonymous chip.
- **No payment/withholding distinction.** The desk cannot say "withheld" versus "cancelled" because the payment state is not projected.
- **`ACREAGE_REPORT_MISSING` has no player copy** (`tool-codes.ts:147` versus `language.ts:101-122`).

## Proposed UX

- **Top of the Programs desk: the FSA card.** Base acres, APH band, a filed-versus-planted bar per crop, three deadline chips (election, report, payment) that turn amber inside a week, a stacking badge and a pending-payment line. Every chip names its source.
- **Acreage wizard:** one decision per step - crop (picker from planted crops), acres (prefilled from planted history with "from: Field 3 harvest lot" beside the number and a thousands separator), year (defaulted to the current program year), review. Each step has a reversible Back and a one-line "what this does".
- **Review step as a deal:** filed versus planted per crop, the percentage difference with the acres behind it ("1.1% - 2 acres of 182"), the tolerance band, the programs affected and the payment estimate with an estimate marker - together, never the acres alone at confirm.
- **Spot-check panel:** "Planted this year: 182 acres. Filed: 180. Difference: 1.1% - inside the 5% tolerance. The check uses payment-day evidence." plus a sortable table of crop, planted evidence source, filed acres, difference and status.
- **Documents checklist:** one row per required document with filed, closed or missing, a reference field and a close action; the Close button is disabled only with the missing document named beside it.
- **Stacking map:** program tiles connected when they stack, a conflict line with a reason between incompatible ones, and a radio pair for the election where the conflicting tile stays listed disabled with the conflict reason.
- **Receivables strip:** each pending payment with amount, haircut, net, due date and a settled-versus-estimate marker; the haircut is labelled "applied at payment" against the balance it will reduce.
- **Primary flow:** FSA card -> wizard -> review -> file -> spot-check panel -> close documents -> resolve stacking -> watch the receivable settle.

## Data and server needs

- Project the full `fsaPaymentReadout` (`fsa.ts:60-153`) into a programs desk slice: baseAcres, plantedAcres, plantedSource, filedAcres, tolerance band, election, documentsComplete, gross, sequestration, payment and receivable valuation.
- Publish the spot-check comparison (planted vs filed, percentage, acres behind it) from `FSA_SPOT_CHECK_CODE` (`programs.ts:286`) rather than reading stored record fields.
- Publish required documents and their closure state per program from `programDocumentClosure` (`programs.ts:1818-1880`), plus references.
- Publish stacking conflicts and the election pair with reasons (`ecosystem-markets.ts:502-604`, `programs.ts:475-584`).
- Publish the receivable's pending balance, haircut, net and due day from `fsaReceivableValuation` (`finance.ts:1830-1852`).
- Give `file_acreage_report` a year field, a planted-history source, and a dry-run preview; the engine already defaults the year (`finance.ts:1935-1945`).
- Add `ACREAGE_REPORT_MISSING` to `language.ts` beside the existing two program codes.

## Accessibility

- Full keyboard path: Programs desk -> FSA card -> wizard -> review -> confirm; focus is trapped and restored (`action-dialog.tsx:217-230`).
- No colour-only status: deadlines, tolerance, stacking and withholding each carry an icon and a word.
- Percentages always show the acres behind them: "1.1% (2 acres of 182)".
- The stacking map has a list view; the spot-check table is sortable and has a text summary.
- Reduced motion removes bar and map transitions; the numbers are final.
- 360 px: the FSA card, wizard steps and spot-check table stack to one column with no horizontal overflow; 44 px targets on wizard navigation and close-document actions.
- Axe must be clean on the Programs desk and inside the wizard; the tolerance band's accessible name includes the percentage and the acres.
- Where two deadline authorities disagree, both chips are keyboard-reachable and each carries its source in its name ("report deadline, day 259, per program calendar").
- 8th-grade copy with APH, base acres, tolerance, sequestration and haircut explained on first use.

## Player mental model and learnability

- **Prerequisites:** a government program pays based on what you planted and reported; reporting happens before payment; a checker may compare the report to the ground.
- **Likely misconception:** that filing more acres earns more money; the correction is the over-filing warning and the spot-check panel showing that excess acres can withhold payment.
- **First success:** file one report that matches planted history and see the payment estimate with a green tolerance band.
- **Teaching order:** what the program pays, then file a report, then see the tolerance comparison, then close documents, then stacking, then receivables.
- **Safe practice:** practice mode with a forgiving year; a report can be re-filed before the deadline; an election can be switched before it settles.

## Usability risks

- **Filed acres are assumed independent of planted acres** - prevention: the wizard prefills from history and shows the source next to the number; recovery: an edit that reopens the spot-check panel.
- **The tolerance is read as a hard pass** - prevention: "within tolerance today; the check uses payment-day evidence"; recovery: the evidence table.
- **A withheld payment looks like a lost payment** - prevention: the notice says "withheld", the amount and the recovery path; recovery: the FSA card's pending row.
- **Two dates are trusted as one** - prevention: every deadline names its source, and disagreeing authorities are shown as both with "confirm with your office"; recovery: the plan queue lists both until one is confirmed.
- **A missing planted figure is read as zero acres** - prevention: "planted history unavailable" and no prefill rather than 0; recovery: the field status read supplies the evidence.
- **Close documents is disabled with no visible reason** - prevention: the missing document or reference is named beside it; recovery: the row links to the field that needs it.
- **The haircut is read as a fee already charged** - prevention: "applied at payment" with the pending balance it will reduce; recovery: the settled line shows the net after it posts.
- **An over-filed report is only discovered at payment** - prevention: the filed-versus-planted difference is flagged at filing time; recovery: an edit action with the evidence shown.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then reassurance as the desk shows the picture in one place.
- **During:** steady diligence with a small tension spike on the spot-check panel.
- **After:** relief when the tolerance band is green and the payment lands; resolve when a withholding appears with a fix.
- **Peak and ending:** the peak is payment day with everything matching; the ending is the receivable strip settling and the season recap. Remove the helpless feeling: every refusal must name what to do.

## Juice and feedback moments

- **Report filed** (level 2): the filed marker stamps and the tolerance band settles to its colour and label; reduced motion: static marker and band; sound: a soft stamp, opt-in.
- **Spot check passes** (level 3): the payment line settles and the withheld row reads zero; reduced motion: final numbers; sound: a short confident chime, opt-in.
- **Stacking conflict** (level 2): the two tiles hold with a calm amber line and the reason; reduced motion: static line; sound: one low note, opt-in.
- **Deadline approaching** (level 1): the chip ticks from days to hours with a neutral tone; reduced motion: static chip; sound: none.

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
- [ ] No raw tool name, JSON, program id or document id appears on the Programs desk; programs read by name and year.
- [ ] Crop, acres and year are bounded, unit-labelled and defaulted (planted history, current program year); the reference text is bounded.
- [ ] The wizard review shows filed versus planted, the tolerance with acres, and the payment estimate marker together before confirm.
- [ ] Filing ends in an in-dialog receipt with `Do another`, and the payment line distinguishes withheld from cancelled.
- [ ] A conflicting election is disabled with its reason listed; a missing document refusal names the document.
- [ ] An unavailable planted figure is worded, never shown as 0 acres.
- [ ] The desk and wizard render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: filing 200 acres against 182 planted shows the tolerance difference before payment day, and a withheld payment keeps its recovery path.

## Core dependencies (out of scope)

- Tolerance rounding, planted-acres precedence, payment formulas, sequestration, haircuts and receivable rollover are engine math; the UI displays them.
- Which deadline authority is authoritative is an engine question; until it is settled the UI must show both without inventing agreement.
- Program eligibility gates (AGI, base acres, conservation) and stacking rules are engine truth.
- If the engine does not publish a projected payment before settlement, the card shows "estimate unavailable" rather than a made-up number.
