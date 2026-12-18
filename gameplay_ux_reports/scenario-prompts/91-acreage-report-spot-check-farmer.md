# Acreage-report and spot-check farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Programs desk has a Guided application wizard and a Spot Check section that reports a due day, days left, a note and a pass/fail label from persisted record fields, with honest empty states; `file_acreage_report` is a Guided Farm action with curated field hints. But the report is filed through a generic form with no planted-history prefill shown on screen, and there is no FSA card with filed-vs-planted per crop, no 5% tolerance expressed as a percentage with the acres behind it, no document checklist, no stacking map, and no receivables strip separating cash at payment from a haircut on a pending balance. The spot check is a status card, not a readiness panel.

## What the prompt asks for

- An FSA card: base acres, APH, planted history, filed acres, election/report/payment deadlines, stacking state and pending items.
- An acreage wizard: crop, acres and year bound to planted history, with a review step showing the difference from last year and from what is planted.
- A spot-check readiness panel explaining the 5% tolerance in plain language, with the acres behind the percentage and the evidence source.
- Document closure: required documents per program, references, and a refusal naming a missing document.
- A stacking map showing conflicts before applying, with an election corrected without losing what was filed.
- Money: FSA cash at payment separated from extended receivables, with a haircut applied to a real pending balance and a due date.
- A season recap comparing accurate and sloppy filing paths.
- Receipts with `Do another` and a payment line saying "withheld", not "cancelled".
- Every deadline names its source; two disagreeing authorities are shown as both, never silently reconciled.
- No raw program/document id as a primary label; an unavailable planted figure says so, never 0 acres.

## Current UX support

Legend: yes = named surface; partial = generic/flat; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| FSA card with base acres / APH / filed vs planted | no | partial | no | no FSA card in `src/_astro/src/components/game/programs-desk.tsx` |
| File acreage report | partial | partial | partial | `file_acreage_report` `src/_astro/src/game/action-catalog.ts:1535-1540`; hints `src/_astro/src/game/action-fields.ts:1065` |
| Planted-history prefill with source shown | no | no | no | wizard acres is a plain input `src/_astro/src/components/game/program-application-wizard.tsx:59-80` |
| Review step restates every value | partial | no | no | `PreviewPanel` `src/_astro/src/components/game/program-application-wizard.tsx:107-120` |
| Spot-check due day / days left / note / result | partial | partial | no | `src/_astro/src/components/game/programs-desk.tsx:212-268`; `src/_astro/src/game/program-plan.ts:410-450` |
| 5% tolerance as percentage with acres and evidence | no | no | no | no tolerance figure in `program-plan.ts` |
| Document checklist and closure | no | no | no | no document component in `programs-desk.tsx` |
| Stacking map with conflicts named | no | no | no | no stacking component |
| Receivables strip with haircut and due date | partial | partial | no | `programFinancials` `src/_astro/src/game/program-plan.ts:258-365`; no strip |
| Deadlines with a named source | partial | no | no | flat deadline lines `src/_astro/src/components/game/office-dialog.tsx:997-1021` |
| Guided application wizard | partial | no | no | `src/_astro/src/components/game/program-application-wizard.tsx:38-120` |
| Season accurate-vs-sloppy recap | no | no | no | no programs section in `src/_astro/src/components/game/season-recap.tsx` |
| In-dialog receipt with `Do another` | partial | partial | partial | `src/_astro/src/components/game/action-dialog.tsx:1043-1133` generic |
| No raw program/document id as primary label | no | no | no | programs list buttons print `record.id` and `record.kind` `src/_astro/src/components/game/programs-desk.tsx:619-640` |

## Gaps

- `spotCheckStatus` (`src/_astro/src/game/program-plan.ts:410-450`) scans arbitrary record fields by regex for due/day/percent/pass/fail; it cannot express "182 planted, 180 filed, 1.1% inside 5% tolerance" because planted acres and the tolerance are not projected.
- There is no FSA card. `ProgramsDesk` shows application/certification/lease counts and open deadlines (`src/_astro/src/components/game/programs-desk.tsx:449-554`), not base acres, APH or filed-vs-planted bars.
- The acreage action is opened from a generic quick action or More Tools; `file_acreage_report` has hints only for `acres` and `year` (`src/_astro/src/game/action-fields.ts:1065`), with no visible planted-history prefill or source.
- No document checklist exists; `close_program_documents`, `apply_grant` and `get_fsa_payment` have zero Guided Farm catalog entries.
- No stacking map; an election conflict cannot be seen before applying.
- No receivables strip: `programFinancials` (`src/_astro/src/game/program-plan.ts:258-365`) exists but is not shown as pending balance / haircut / net / due date with an estimate marker.
- Deadlines are flat lines with `in Nd` and an amount (`src/_astro/src/components/game/office-dialog.tsx:997-1021`); no source name, and two disagreeing authorities cannot be shown together - the prompt's "one date, one field" criterion is unmet.
- Programs rows print raw ids as buttons (`src/_astro/src/components/game/programs-desk.tsx:619-640`).
- The receipt is generic (`src/_astro/src/components/game/action-dialog.tsx:984-1007, 1043-1133`) and cannot say "withheld" vs "cancelled" or show the payment estimate marker.
- No season recap comparing accurate vs sloppy filing.

## Proposed UX

- **FSA card** at the top of the Programs desk: base acres, APH band, a filed-vs-planted bar per crop, and three deadline chips (election, report, payment) that carry a source in their accessible name (`report deadline, day 259, per program calendar`). If two authorities disagree, show both chips with a "confirm with your office" note rather than picking one.
- **Acreage wizard** reusing `ChoreWizard`: one decision per step (crop, acres prefilled from planted history with the source shown and a thousands separator, year, review); Back is reversible and review restates every value and the difference from last year.
- **Spot-check readiness panel**: `Planted this year: 182 acres. Filed: 180. Difference: 1.1% - inside the 5% tolerance.` with a table of crop, planted evidence source, filed acres, difference and status, and a plain-language tolerance explanation. Mark the comparison as based on today's evidence, with payment-day evidence named separately.
- **Documents checklist**: one row per required document with filed / closed / missing, a bounded reference field and a Close action that names a missing document in its refusal.
- **Stacking map** as program tiles with conflict lines and a reason on each line, plus a list view; a conflicting election stays listed disabled with the reason.
- **Receivables strip**: pending balance, haircut shown as "applied at payment", net and due date, with estimate/settled markers; never fold cash at payment into receivables.
- **Receipt**: crop, acres filed, planted evidence, tolerance comparison, programs affected and payment estimate/withholding, with `Do another`; the FSA card and spot-check panel update on the same screen.
- **Season recap** section comparing an accurate filing path with a sloppy one.
- **Reused building blocks**: Office dialog, Shop, Records, More Tools, plan queue, suggestions, inbox, farm map, holdings, crew panel, weather, action dialog, schema-driven forms, entity pickers, AI cockpit.

## Data and server needs

- Publish an FSA projection with base acres, APH, planted history, filed acres per crop, election/report/payment deadlines with a source label, and stacking state in `DeskViews` (`src/_elysia/app/src/protocol.ts:2804-2819`).
- Publish the tolerance percentage, the planted acres behind it and the evidence source; never compute a UI tolerance. If no projected payment is available, say "estimate unavailable".
- Expose `close_program_documents`, `apply_grant` and `get_fsa_payment` in the Guided Farm catalog, and keep the receipt's withheld/cancelled distinction engine-authored.
- Publish receivables with pending balance, haircut, net, due day and settled/estimate marker; the haircut shows the balance it applies to.
- Where two deadline authorities disagree, publish both with their source labels rather than reconciling them in the server view (`src/_elysia/app/src/redact.ts:47-95`).
- Program and document names are published labels; ids stay secondary text.

## Accessibility

- Keyboard: Programs desk → FSA card → wizard → review → confirm; focus trapped and restored (`src/_astro/src/components/game/office-dialog.tsx:643`).
- No colour-only status: deadlines, tolerance, stacking and withholding carry an icon and word.
- Percentages always show acres behind them: "1.1% (2 acres of 182)".
- Stacking map has a list view; spot-check table is sortable with a text summary.
- Reduced motion removes bar/map transitions (`src/_astro/src/styles/global.css:216`); numbers are final.
- 360 px: FSA card, wizard steps and spot-check table stack to one column; 44 px wizard and close targets; tolerance name includes percentage and acres; axe clean.
- An unavailable planted figure says "planted history unavailable" and refuses to prefill, never zero acres.

## Player mental model and learnability

- **Prerequisites:** a government program pays based on what you planted and reported; reporting happens before payment; a checker may compare the report to the ground.
- **Likely misconception:** filing more acres earns more money. The over-filing warning and spot-check panel correct it.
- **First success:** file one report matching planted history and see the payment estimate with a green tolerance band.
- **Teaching order:** what the program pays → file a report → tolerance comparison → close documents → stacking → receivables.
- **Safe practice:** practice mode; re-file before deadline; switch an election before it settles.

## Usability risks

- **Filed acres assumed independent of planted acres** - prevention: wizard prefills from history with source shown; recovery: edit reopens the spot-check panel.
- **The tolerance read as a hard pass** - prevention: say "within tolerance today; the check uses payment-day evidence"; recovery: evidence table.
- **Trust risk: a withheld payment looks lost** - prevention: say "withheld", show amount and recovery path; recovery: FSA card pending row.
- **Two dates trusted as one** - prevention: name each source and show both when they disagree; recovery: the source note says which office to confirm with.
- **A missing planted figure read as zero acres** - prevention: "planted history unavailable" and refuse prefill; recovery: a field-status read supplies evidence.
- **Close documents disabled with no visible reason** - prevention: name the missing document beside the button; recovery: link to the row that needs it.
- **A haircut read as an already-charged fee** - prevention: label "applied at payment" with the pending balance; recovery: settled line shows net after posting.

## Emotional experience and pacing

- **Before:** mild dread of paperwork, then reassurance as the desk shows the picture in one place.
- **During:** steady diligence with a small tension spike on the spot-check panel; decision surfaces at level 1.
- **After:** relief when the tolerance band is green and payment lands; resolve when a withholding appears with a fix.
- **Peak and ending:** the peak is payment day with everything matching; the ending is the receivable strip settling and the recap. Remove helplessness: every refusal names what to do.

## Juice and feedback moments

- **Report filed** (level 2): the filed marker stamps and the tolerance band settles to its colour and label; reduced motion: static marker; sound: soft stamp, opt-in.
- **Spot check passes** (level 3): the payment line settles and the withheld row reads zero; reduced motion: final numbers; sound: short confident chime, opt-in.
- **Stacking conflict** (level 2): two tiles hold with a calm amber line and the reason; reduced motion: static line; sound: one low note, opt-in.
- **Deadline approaching** (level 1): the chip ticks from days to hours with a neutral tone; reduced motion: static chip; sound: none.

## Open questions

- Is the 5% tolerance clearer as a percentage, as acres, or as a money range?
- Should the spot-check panel show exact planted evidence by default or only after "why"?
- Do students understand a receivable as money owed later, or does it need a calendar metaphor?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The FSA card shows filed vs planted per crop before any report is filed.
- [ ] The spot-check panel shows tolerance as a percentage with acres and the evidence source.
- [ ] An over/under-filed report is flagged before payment day, not only at payment.
- [ ] Document closure lists each required document and refuses a missing one by name.
- [ ] A stacking conflict is shown before application with the programs named.
- [ ] Payments distinguish cash at payment from receivables; a haircut shows its balance.
- [ ] Every deadline names its source and disagreeing authorities are both shown.
- [ ] No raw tool name, JSON, program id or document id is a primary label.
- [ ] Crop, acres and year are bounded, unit-labelled and defaulted; reference text bounded.
- [ ] The desk and wizard render at 360 px without overflow and pass axe clean.
- [ ] A test names the behaviour: filing 200 acres against 182 planted shows the tolerance difference before payment day, and a withheld payment keeps its recovery path.

## Core dependencies (out of scope)

- Tolerance rounding, planted-acres precedence, payment formulas, sequestration, haircuts and receivable rollover are engine math.
- Which deadline authority is authoritative is an engine question; until settled, show both without inventing agreement.
- Program eligibility gates (AGI, base acres, conservation) and stacking rules are engine truth.
- Exposing the three uncatalogued program tools in the Guided Farm catalog is a frontend/server action-surface change; the engine tools already exist.
