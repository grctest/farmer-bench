# Manure management plan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-05-manure-management-plan.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The MMP engine and its tools are complete - applicability, AU capacity, fees, cadence and penalty - but the dashboard shows no status chip, AU meter, fee panel, deadline calendar or five-year vault, so the "farmer with the binder" fantasy has no surface.

## What the prompt asks for

- MMP status unambiguous at a glance: required or exempt, and why.
- An animal-unit meter toward the 500-AU threshold so the player sees it coming.
- The money taught: an initial filing fee, an annual fee that scales from a minimum to a cap, and a 10% late penalty.
- Record retention made concrete: five years of plans, applications and receipts in one vault.
- Deadlines turned into a calendar with a next action, never a silent notice.
- Readable for a student: a compliance binder, not a tax form.
- A status card, fee panel, deadline calendar, records vault, notice card and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Status chip "MMP required" or "SAFO exempt" with AU count and why | no | no | partial | `get_mmp_status` returns `classification`, `effectiveAnimalUnits`, `thresholdAu`, `mmpRequired` (`manure-management.ts:216-330`); the desk's `mmpStatus` cannot read the plan record (`manure-desk.tsx:269-278`, `manure-plan.ts:96-100`) |
| AU meter toward the 500-AU threshold | no | no | partial | threshold is engine-only (`manure-management.ts:17`); no meter component or projection |
| Fee panel: initial fee, annual min-to-cap, late penalty | no | partial | partial | constants at `manure-management.ts:17-27`; only a single annual-fee badge would render if the status resolved |
| Prepare the plan from herd and storage | no | partial | partial | `file_report report_type:mmp` is a raw schema form (`compliance.ts:490-520`); no pre-filled draft |
| File and see accepted or rejected with reason | no | partial | partial | `fileManureManagementPlan` returns a filing object or `PREREQUISITE`/`ALREADY_FILED` (`compliance.ts:64-110`); the receipt appears in generic tool details |
| Pay the annual fee and keep a receipt | no | partial | partial | the annual update filing collects the fee (`compliance.ts:165-270`); there is no separate `Pay fee` verb |
| Deadline calendar with days remaining | no | partial | partial | `mmpCadenceView` computes due/overdue years and penalty (`manure-storage.ts:1289-1360`); the journal deadlines tab is a generic list (`journal-panel.tsx:119-124`) |
| Five-year records vault with retention badges | no | no | no | `MMP_RECORD_RETENTION_YEARS` and `recordsRetainedThroughYearIndex` exist (`manure-management.ts:28`, `src/farmbench/engine/state/types.ts:89-100`); the records dialog is a flat id list (`records-dialog.tsx:12-110`) |
| Notice card with the filing action it maps to | no | no | no | MMP overdue alert exists (`manure-storage.ts:1218-1230`); no typed notice card |
| Milestone suggestion near the threshold | no | no | no | `suggestions.ts` has no manure case (`suggestions.ts:97-341`) |
| Compliant-year chip with avoided penalty | no | no | no | cadence knows penalized years; nothing renders a positive state |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The status surface is effectively blank.** `mmpStatus` scans records for fields matching `/^(au|animal.?units?)$|animal.?unit.*count/i` and fee/deadline keys (`manure-plan.ts:96-100`), but the plan record carries `initialFeePaid`, `anniversaryMonth`, `filings[]` and `lastAnnualFeePaidYearIndex` (`src/farmbench/engine/state/types.ts:103-110`). The header badges at `manure-desk.tsx:269-278` therefore do not appear.
- **Applicability is invisible.** `mmpApplicable` at 500 AU and the storage-capacity contribution to AU (`manure-management.ts:38-60`, `152-159`) are never shown, so the threshold arrives as a surprise.
- **The fee story is fragmented.** The $250 initial fee, the $0.15/AU annual fee with a $15 minimum and $500 cap, and the 10% late penalty (`manure-management.ts:17-27`) exist only in engine constants and tool JSON. The player cannot see what a late year costs before it is charged.
- **No deadline calendar.** Due and overdue years come from `mmpCadenceWindow` and `mmpCadenceView` (`manure-storage.ts:1289-1360`) but there is no dated list of filing, update and fee items with days remaining.
- **No vault.** The records dialog is explicitly an id lookup for forms, not a document archive (`records-dialog.tsx:12-110`); filings and receipts have no year view or retention countdown.
- **No notice-to-action mapping.** The overdue alert names `file_report` as the enabling tool (`manure-storage.ts:1224-1230`), but the UI shows a raw alert string with no button.
- **No milestone or tutorial.** The tutorial has no manure or compliance step (`tutorial.ts:70-107`) and no suggestion fires at the threshold.
- **The filing form is not prepared for the player.** It is the generic schema form, so the herd, storage facilities and application records that the filing will cover must be typed or guessed rather than shown as a draft.
- **A rejected filing is explained generically.** `PREREQUISITE` and `ALREADY_FILED` are not in the copy table (`language.ts:3-30`) and fall back to a mechanical sentence.

## Proposed UX

- **Compliance tab** in the Manure hub: a status card first, then fee panel, calendar, vault and notices. One tab, four blocks, each collapsed to a headline until opened.
- **Status card:** a large word chip `MMP required` or `SAFO exempt`, the AU count, a meter toward 500 with the threshold labelled, and one sentence of why ("you have 620 AU of design capacity and herd"). When exempt, the meter is the whole card and says how close the herd is.
- **Fee panel:** initial filing fee, annual fee with its minimum and cap and the scaling note, and the late penalty as a percentage with the capped dollar amount. Each line is labelled `quoted` or `charged`.
- **Deadline calendar:** rows for filing, annual update, fee due and construction review, each with a date, days remaining, status chip and a `Do it` action.
- **Records vault:** a table by year with columns Document, Type, Filed day, Retained through, and a search filter. Retention is a countdown badge, not a footnote.
- **Notice card:** notice type, date, what it asks for, and the mapped action (`File the report`, `Pay the fee`).
- **Prepare flow:** `Prepare plan` builds a draft showing herd AU, storage AU, fields and application records covered, and the quoted fee. `File` confirms with the fee and what happens if late; the result is a receipt card with the filing id and a link to the ledger line.
- **Milestone suggestion:** "Your herd is nearing the MMP threshold - 500 AU brings a plan and a fee" with `See the meter`, once, dismissible.
- **Empty state:** "No MMP yet. It becomes required as the herd grows - the meter shows how close you are."
- **Compliant state:** a green `Compliant - next update in 300 days` chip with the avoided penalty shown as a labelled saving.

## Data and server needs

- The full `get_mmp_status` payload in the desk projection: `animalUnitCapacity`, `herdAnimalUnits`, `effectiveAnimalUnits`, `thresholdAu`, `mmpRequired`, `classification`, `initialFilingStatus`, fee quotes, `annualFeeDueCents`, `annualFeeDueYearIndices`, `annualUpdateStatus`, `anniversaryMonth`, `constructionPermitReviewRequired`, `recordRetentionYears`.
- `mmpCadenceView` fields (`annualUpdateDue`, `annualUpdateOverdue`, `overdueYears`, `overduePenaltyCents`, `penalizedUnpaidYears`) and the current clock day.
- Filed plan and filings with `id`, `kind`, `filedAt`, `coveredCropYearIndices`, `animalUnitCapacity`, `feeCents`, `recordsRetainedThroughYearIndex`, so the vault and receipt are real.
- Application record ids grouped by year (`get_manure_applications`, `observe.ts:1142-1180`) for vault coverage.
- A receipt-to-ledger link so `File` can show where the fee posted.
- Typed notices for overdue filing and unpaid penalized years, with an enabling action.

## Accessibility

- Status is a word chip plus icon, never colour alone.
- The AU meter has a numeric value and a threshold label, with `aria-valuetext` like `620 of 500 animal units`.
- Money and dates are tabular and written out ("$250.00", "day 124").
- The vault is a keyboard-navigable table with a caption and header cells.
- Notice cards are announced politely and never steal focus.
- Reduced motion stops the meter animation; the final value is the settled one.

## Player mental model and learnability

- **Prerequisites:** the student has livestock or stored manure and has seen a deadline or fee in the game.
- **Likely misconception:** the MMP is paperwork with no gameplay. The status card pairs the AU meter with the fee and the penalty, so the binder is money and deadlines.
- **First success:** read the status chip, prepare the plan from herd and storage, file it, and see a receipt in the vault.
- **Teaching order:** status and why, the AU meter, preparing, filing, paying, then the five-year vault.
- **Safe practice:** a rejected filing posts nothing and keeps the draft, so the form can be fixed and refiled.

## Usability risks

- **Assuming exemption is permanent** - prevention: the AU meter shows progress toward 500 with the threshold labelled; recovery: crossing the threshold triggers the milestone suggestion and the prepare action.
- **Misreading the annual fee as fixed** - prevention: the fee panel shows the minimum, the cap and the scaling note; recovery: the receipt itemizes what was charged.
- **Missing a deadline** - prevention: the calendar lists filing, update and fee dates with days remaining; recovery: a late filing shows the 10% penalty and `File now`.
- **Losing a document** - prevention: every filing and payment leaves a receipt in the vault; recovery: a missing record offers `Search the vault` or `Request a copy`.

## Emotional experience and pacing

- **Before:** mild dread of bureaucracy.
- **During:** calm order - the binder is in good shape, one page at a time.
- **After:** quiet pride at a compliant year and the avoided penalty shown as a labelled saving.
- **Peak and ending:** filing on time before the deadline is the peak; the green `Compliant - next update in 300 days` chip is the ending. Remove the sense of a tax form.

## Juice and feedback moments

- **Filing accepted** (level 1): the status chip flips to Filed and the receipt id appears in the vault; reduced motion: instant chip change; sound: none.
- **Fee paid** (level 1): the fee line settles and the deadline clears; reduced motion: same; sound: none.
- **Threshold approaching** (level 1): the AU meter gains a "nearly there" caption, not a red alarm; reduced motion: same; sound: none.
- **Compliant year** (level 2): the green compliant chip with the avoided penalty as a labelled saving; reduced motion: static chip; sound: soft chime, opt-in.

## Open questions

- Does a student need to see the actual plan document, or is the pre-filled form enough?
- Is the avoided-penalty line motivating or confusing before the player has ever paid a penalty?
- Should the vault be organized by year or by document type for a five-year search?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can see whether an MMP is required and why.
- [ ] The AU meter shows progress toward the threshold before it is crossed.
- [ ] The initial fee, annual fee range and late penalty are explained in plain language.
- [ ] Filing and paying each post once and leave a receipt in the vault.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Five-year record retention is visible per document.
- [ ] A construction-review notice has a filing action, not just a warning.

## Core dependencies (out of scope)

- The 500-AU threshold, fee minimum and cap, penalty percentage and retention years are engine constants.
- Whether the plan is required or the farm is exempt is a server-side determination.
- The Night posting of fees and penalties is server-side; the UI displays the settled figures.
- The calibrated-framework setting that disables synthetic-nitrogen threshold enforcement is engine configuration.
- A consultant character who files on the player's behalf is not modeled; the player signs.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - Manure hub
- **Still open** (this report's own Gaps):
  - **The status surface is effectively blank.** `mmpStatus` scans records for fields matching `/^(au|animal.?units?)$|animal.?unit.*count/i` and fee/deadline keys (`manure-plan.ts:96-100`), but the plan record carries `initialFeePaid`, `anniversaryMonth`, `filings[]` and `lastAnnualFeePaidYearIndex` (`src/farmbench/engine/state/types.ts:103-110`). The header badges at `manure-desk.tsx:269-278` therefore do not appear. - still open
  - **Applicability is invisible.** `mmpApplicable` at 500 AU and the storage-capacity contribution to AU (`manure-management.ts:38-60`, `152-159`) are never shown, so the threshold arrives as a surprise. - still open
  - **The fee story is fragmented.** The $250 initial fee, the $0.15/AU annual fee with a $15 minimum and $500 cap, and the 10% late penalty (`manure-management.ts:17-27`) exist only in engine constants and tool JSON. The player cannot see what a late year costs before it is charged. - still open
  - **No deadline calendar.** Due and overdue years come from `mmpCadenceWindow` and `mmpCadenceView` (`manure-storage.ts:1289-1360`) but there is no dated list of filing, update and fee items with days remaining. - still open
  - **No vault.** The records dialog is explicitly an id lookup for forms, not a document archive (`records-dialog.tsx:12-110`); filings and receipts have no year view or retention countdown. - still open
  - **No notice-to-action mapping.** The overdue alert names `file_report` as the enabling tool (`manure-storage.ts:1224-1230`), but the UI shows a raw alert string with no button. - still open
  - **No milestone or tutorial.** The tutorial has no manure or compliance step (`tutorial.ts:70-107`) and no suggestion fires at the threshold. - still open
  - **The filing form is not prepared for the player.** It is the generic schema form, so the herd, storage facilities and application records that the filing will cover must be typed or guessed rather than shown as a draft. - _likely addressed - verify_ (wave: "typed manure/value-added/postharvest slices")
  - **A rejected filing is explained generically.** `PREREQUISITE` and `ALREADY_FILED` are not in the copy table (`language.ts:3-30`) and fall back to a mechanical sentence. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
