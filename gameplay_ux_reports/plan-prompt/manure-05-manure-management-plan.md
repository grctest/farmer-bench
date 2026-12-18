# Manure management plan - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/manure-05-manure-management-plan.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Compliance tab is a real MMP card with a filing chip, an AU meter against the 500 threshold, fee and penalty lines, deadlines and a file action, and the hub adds notices, a pollution rider and penalty history; but the AU count is the last filing's snapshot rather than the current herd, the fee quote and construction-review notice are declared unpublished, the vault is a count, and the meter's copy leaks the tool name `get_mmp_status`. Since the previous report, filing now ends in the shared action-dialog receipt (`action-dialog.tsx:492-505,1043-1133`), though the vault still does not list the receipt id. This run adds: an unfiled farm shows `MMP not filed` beside a `compliant` badge (`manure-desk.tsx:746-762`); the header's AU badge and the card's AU meter read different sources (`1159` vs `738-741`); and the server's `Animal units` unpublished reason repeats `get_mmp_status` (`observation.ts:1322-1327`), so the raw name appears twice.

## What the prompt asks for

- Make MMP status unambiguous at a glance: required or exempt, and why.
- Show the animal-unit meter toward the 500-AU threshold so the player sees it coming.
- Teach the money: a filing fee at the start, an annual fee that scales from a minimum to a cap, and a 10% late penalty.
- Make record retention concrete: five years of plans, applications and receipts in one vault.
- Turn deadlines into a calendar with a next action, never a silent notice.
- Keep it readable for a student: a compliance binder, not a tax form.
- Guided Farm: a Compliance card in the Manure hub, a milestone suggestion near the threshold, an inbox card for filing and payment deadlines.
- Manual: More tools > Manure > MMP (view, file, pay, upload); Records > Compliance > MMP.
- AI cockpit: the model's filing and payment calls and the penalty or clean-status outcome.
- Controls: a filing form pre-filled from the herd and storage, bounded and unit-labelled fields, and a vault year filter defaulted to the retention window.
- Screens: a status card with a big chip, AU count, meter and one sentence of why; a fee panel; a deadline calendar; a records vault with a retention badge; a notice card; an empty state.
- Feedback: fee, deadline and late consequence before filing; a receipt id in the journal and vault after; warnings; a positive compliant year with the avoided penalty as a labelled saving; an in-dialog receipt; the annual fee labelled an estimate until the receipt settles it.
- Accessibility: word chip plus icon, numeric AU meter with the threshold label, tabular money and dates, a keyboard table for the vault, reduced motion, a keyboard path with a discard guard, 360 px stacking with a vault scroll region, and a meter name that includes the AU count and the 500 threshold.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Status chip: MMP filed / not filed, compliant | partial | yes | partial | `manure-desk.tsx:746-762`; the chip is `compliant`, `annual update due` or `annual update overdue`, and `MMP filed`/`MMP not filed` |
| Required-or-exempt with a reason | partial | partial | no | `mmpMeter` bands on `au >= threshold` (`manure-plan.ts:276-297`) but AU comes only from `lastFiling?.animalUnitCapacity` (`manure-desk.tsx:738-741`), so an unfiled farm cannot be classified |
| AU meter toward 500 | partial | partial | no | `MetricGauge` with `target={100}` (`manure-desk.tsx:763-772`); the threshold itself is a sentence, not a scale label |
| Current animal-unit count | no | no | no | Only `effectiveAnimalUnits` from the engine at filing time; the desk shows `AU not published` until a filing exists (`manure-desk.tsx:759-761`) |
| Initial filing fee | partial | partial | - | `paid` / `not paid` (`manure-desk.tsx:778-781`); the amount `$250.00` (`manure-management.ts:19`) is not shown |
| Annual fee with minimum and cap | partial | partial | - | `$X charged at the last filing` or `not published` (`manure-desk.tsx:782-787`); the quote is explicitly deferred to `get_mmp_status` (`795-798`); engine range `$15-$500` at 15c/AU (`manure-management.ts:21-25,328-341`) |
| 10% late penalty explained | partial | partial | - | `none charged` / `$X charged` (`manure-desk.tsx:788-793`); the rate and cap are engine-side (`compliance.ts:567-571`) and never stated |
| Deadline calendar with days remaining | partial | partial | no | A three-line list: annual update state, anniversary month as a raw number, fee paid-through year (`manure-desk.tsx:800-819`); no days remaining, no per-deadline action |
| Five-year records vault | partial | partial | no | `N application records · retain through year X` (`manure-desk.tsx:838-847`); no document rows, no per-year retention badge |
| Construction-review notice with filing action | no | no | no | `Not published · Construction review` (`manure-desk.tsx:844-847`); the engine enforces 1,000 AU with a $250 penalty (`manure-management.ts:148-150`; `compliance.ts:573-577`) and `file_report` accepts `construction_review` (`registry/compliance.ts:514-550`) |
| File / update plan action | partial | yes | partial | `Prepare / file MMP` opens `file_report` with `report_type: mmp` (`manure-desk.tsx:820-836`; `registry/compliance.ts:503-505`); the shared form carries the preview and receipt (`action-dialog.tsx:492-505,1043-1133`) |
| Pay the annual fee | no | no | no | No payment action exists on the card; the fee is collected with the filing and posted as `MMP filing fee` (`registry/compliance.ts:65-230`, posting `209`) |
| Receipt id in journal and vault | no | partial | - | The shared action receipt shows the result (`action-dialog.tsx:1043-1133`), but the vault does not list the receipt id (`manure-desk.tsx:838-847`) |
| Penalty history | partial | yes | - | WasteBoard history grouped by year (`manure-desk.tsx:1088-1142`) and the MMP overdue alert (`manure-storage.ts:1225-1244`) |
| AI cockpit: filing outcome and penalty | - | - | no | Manure tools grouped by domain only (`decision-trace.ts:5-102`) |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **A raw tool name is player copy.** `Animal units are not published in this desk - get_mmp_status quotes effective AU, fees and classification` (`manure-plan.ts:284-286`) breaks the prompt's own "no raw tool name" rule; the server's unpublished reason says `get_mmp_status` again (`observation.ts:1322-1327`, rendered at `manure-desk.tsx:849-855`).
- **The threshold boundary disagrees with the engine.** The meter says required at `au >= 500` (`manure-plan.ts:289`) while `mmpApplicable` is `> 500` (`manure-management.ts:144-146`); a farm at exactly 500 AU is told the opposite of what the engine enforces.
- **The meter measures the past.** AU is the last filing's capacity (`manure-desk.tsx:738-741`), not the current herds plus storage capacity (`manureStorageAnimalUnits`, `manure-management.ts:45-56`, and `effectiveAnimalUnits` at `238-250`), so herd growth after a filing is invisible.
- **(new) An unfiled farm reads as compliant.** The badge chain never checks `planFiled` (`manure-desk.tsx:746-762`): with no filing and no annual update due, the card shows `MMP not filed` next to `compliant`.
- **(new) Two AU sources disagree in one screen.** The header badge is built from `mmpStatus(context.records)` (`manure-desk.tsx:1159,1231-1239`) while the card meter uses `hub.mmp.lastFiling` (`738-741`); the header can print an AU figure while the card says `AU not published`.
- **Fees are shown only after they are charged.** The initial amount, the annual range and the 10% penalty are never quoted before a filing (`manure-desk.tsx:775-798`), and the fee quote is punted to a tool (`795-798`), even though the engine quotes all three (`manure-management.ts:17-25,284-288`; `compliance.ts:567-571`).
- **The deadline surface is a list, not a calendar.** No days remaining, no due dates per item, no action per row (`manure-desk.tsx:800-819`); the anniversary month prints as a number.
- **The vault is a counter.** No plan, application, receipt or inspection documents are listed, and there is no retention badge per document (`manure-desk.tsx:838-847`), though the engine tracks five-year retention (`manure-management.ts:28`).
- **Construction review is a dead end.** The rule and the filing tool exist (`manure-management.ts:148-150`; `registry/compliance.ts:514-550`), but the desk neither warns at 1,000 AU nor offers `Prepare report` (`manure-desk.tsx:844-847`).
- **No exemption story.** With no filing, the card says `MMP not filed` rather than `not required yet - 420 AU of 500` with a reason (`manure-desk.tsx:746-762`).
- **No pay action and no receipt reference.** The card cannot show "paid through year X" as a receipt, and there is no separate payment step (`manure-desk.tsx:800-836`).
- **The avoided-penalty saving is absent.** A clean year has no positive line, so compliance reads only as absence of red.
- **(fixed) Filing ends in a receipt** with the tool result and `Do another` (`action-dialog.tsx:492-505,1043-1133`); the vault still does not index it.

## Proposed UX

- **Status card**: a large chip `MMP required` or `Not required yet (SAFO exempt)` with an icon, `420 of 500 AU` beside a meter whose threshold is labelled, and one sentence `3 herds + 2 stores = 420 AU; a plan is required above 500`.
- **Fee panel**: `Initial filing $250.00` (paid/unpaid), `Annual fee $63.00 (estimate; $15.00 minimum - $500.00 cap at $0.15/AU)`, `Late penalty 10% of the fee, capped at $450.00`, each with a one-line explanation.
- **Deadline calendar**: rows for filing, annual update, fee due and construction review, each with a date, `in N days` or `N days overdue`, and a single next action.
- **Records vault**: rows by year - plan, application records, receipts, inspection - each with `retain until year X (N years left)`, a year filter defaulted to the retention window and a search.
- **Construction-review card** at 1,000 AU: `Construction review required - file by day N`, `$250.00 if overdue`, `Prepare report`.
- **Filing sheet**: what will be filed, the fee with its min-max range, the deadline, the 10% penalty if late, the AU snapshot being recorded, then `File`; the annual fee is an estimate until the receipt settles it.
- **Receipt**: `MMP filed - receipt MMP-ANNUAL-3-1 - fee $63.00 - next update day 300`, with `View in vault` and `Done`.
- **Compliant year**: a green line `Compliant - next update in 300 days`, `$63.00 penalty avoided` labelled as a saved cost.
- **Notice card**: type, date, what it asks and the filing action it maps to.

## Data and server needs

- Project `manureManagementStatus` into `ManureDeskView.mmp`: current `effectiveAnimalUnits`, `thresholdAu`, `classification`, `mmpRequired`, the fee quote with min/max, and construction-review applicability (`manure-management.ts:204-325`; current view `protocol.ts:2974-2995`).
- The same status is already returned by `get_mmp_status` (`registry/compliance.ts`), and `file_report`'s own description points at it (`488`); the desk should read the projection, not send the player to the tool.
- Publish the late-penalty rate and cap (`compliance.ts:567-571`) and the retention years (`manure-management.ts:28`) in the view.
- Expose the construction-review record and penalty state from `programsState.applications` (`compliance.ts:582-597`).
- List the vault documents with their year and retention end, not just a count (`protocol.ts:2974-2995`).
- Keep required/exempt determination, fees and Night posting server-side.

## Accessibility

- The status chip is a word plus icon, never colour alone (`manure-desk.tsx:746-762` already pairs text with a badge) - but the words must agree.
- The AU meter's accessible name must include `420 AU of the 500 AU threshold`; `MetricGauge` emits `${value}% of 100 (%) (target 100%)` today (`game-ui.tsx:190-198`), which omits both numbers.
- Money and dates tabular and written out; the anniversary month named (`March`), not `3` (`manure-desk.tsx:814`).
- The vault is a keyboard-navigable table with a caption, and stays inside its own scroll region at 360 px; today it is a paragraph (`manure-desk.tsx:838-847`).
- The card opens the MMP panel with focus on the status chip; the filing sheet closes on Escape with a discard guard that keeps the draft (`action-dialog.tsx:264`).
- Reduced motion stops the meter animation; the number still changes. The meter is a native `progress` today with no animation (`game-ui.tsx:190-198`).
- Hub tabs need roving tabindex and arrow keys (`manure-desk.tsx:1287-1305`), as the Settlement desk has (`settlement-desk.tsx:246-264,383-388`).

## Player mental model and learnability

- **Prerequisites:** the student has livestock or stored manure and has seen a deadline or a fee in the game.
- **Likely misconception:** the MMP is paperwork with no gameplay. The status card pairs the AU meter with the fee and penalty so the binder reads as money and deadlines.
- **First success:** read the status, prepare the plan from herd and storage, file it, and see a receipt in the vault.
- **Teaching order:** status and why, the AU meter, preparing, filing, paying, then the five-year vault.
- **Safe practice:** a rejected filing posts nothing and keeps the draft, so the form can be fixed and refiled.

## Usability risks

- **Assuming exemption is permanent** - prevention: the AU meter shows progress toward 500 with the threshold labelled; recovery: crossing it triggers the milestone suggestion and the prepare action.
- **Misreading the annual fee as fixed** - prevention: the panel shows the minimum, the cap and the scaling note; recovery: the receipt itemises what was charged.
- **Missing a deadline** - prevention: the calendar lists filing, update and fee dates with days remaining; recovery: a late filing shows the 10% penalty and `File now`.
- **Losing a document** - prevention: every filing and payment leaves a receipt in the vault; recovery: a missing record offers `Search the vault` or `Request a copy`.
- **An estimated annual fee read as settled** - prevention: marked `estimate` with min/max until the receipt; recovery: the receipt itemises the charge.
- **A missing document read as zero fee** - prevention: `no record filed` rather than `$0`; recovery: the year row links to the filing action.
- **A filing sheet that traps the player** - prevention: Escape closes it with a discard guard and focus returns to the card (`action-dialog.tsx:264`); recovery: `Resume draft`.

## Emotional experience and pacing

- **Before:** mild dread of bureaucracy.
- **During:** calm order - the binder is in good shape, one page at a time.
- **After:** quiet pride at a compliant year, with the avoided penalty shown as a labelled saving.
- **Peak and ending:** filing on time before the deadline is the peak; the green `Compliant - next update in 300 days` chip is the ending. Remove the sense of a tax form.

## Juice and feedback moments

- **Filing accepted** (level 1): the status chip flips to Filed and the receipt id appears in the vault; reduced motion: instant chip change; sound: none.
- **Fee paid** (level 1): the fee line settles and the deadline clears; reduced motion: same; sound: none.
- **Threshold approaching** (level 1): the AU meter gains a `nearly there` caption, not a red alarm; reduced motion: same; sound: none.
- **Compliant year** (level 2): the green chip with the avoided penalty as a labelled saving; reduced motion: static chip; sound: soft chime, opt-in.
- **First MMP filed** (level 3, milestone): one ceremony in the hub, skippable; reduced motion: static badge; sound: soft chime, opt-in.

## Open questions

- Does a student need to see the actual plan document, or is the pre-filled form enough?
- Is the avoided-penalty line motivating or confusing before the player has ever paid a penalty?
- Should the vault be organised by year or by document type for a five-year search?

## Acceptance criteria

- [ ] A student can see whether an MMP is required and why.
- [ ] The AU meter shows progress toward the threshold before it is crossed.
- [ ] The initial fee, annual fee range and late penalty are explained in plain language.
- [ ] Filing and paying each post once and leave a receipt in the vault.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Five-year record retention is visible per document.
- [ ] A construction-review notice has a filing action, not just a warning.
- [ ] No raw tool name, receipt id or storage id appears on the status card or the filing form; ids live only in the vault's detail.
- [ ] The filing fee, its min-max range and the late penalty are shown before filing, and the annual fee is labelled an estimate until the receipt settles it.
- [ ] Filing and paying each end in an in-dialog receipt with the fee charged and the next deadline.
- [ ] The 360 px panel stacks with no horizontal overflow and the vault table stays inside its own scroll region.

## Core dependencies (out of scope)

- The 500-AU threshold, fee minimum and cap, penalty percentage and retention years are engine constants.
- Whether the plan is required or the farm is exempt is a server-side determination.
- The Night posting of fees and penalties is server-side; the UI displays the settled figures.
- The calibrated-framework setting that disables synthetic-nitrogen threshold enforcement is engine configuration.
