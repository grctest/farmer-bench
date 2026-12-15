# Prevented planting indemnity - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already computes the APH-based guarantee from the farm's harvest history, prices the prevented-planting factor per crop, enforces the final-planting day, the Dec 10 cutoff, the filed acreage report and per-policy/per-year dedupe, and settles the indemnity once at Night, while the dashboard offers the claim as one generic form and shows an APH number in two places; but there is no planting-window strip, no APH history, no premium split, no indemnity preview, the event id is a free-text field nothing can fill, and the paid indemnity is invisible until a notice appears.

## What the prompt asks for

- The guarantee made understandable: APH history, coverage level, projected price and coverage per acre, shown together.
- The premium split transparent: what the farmer pays and what the subsidy covers.
- The prevented-planting notice window and the acreage report on the calendar, before they pass.
- Dedupe taught: one indemnity per policy, event and year, even across a multi-day event.
- Settlement visible: the indemnity posts once at Night and reconciles to the guarantee.
- Guided Farm: a Crop Insurance card, a spring Planting Window panel and a Prevented Planting claim card.
- Manual: Money & Risk > Insurance > Crop policy, and Records for filed acreage reports.
- AI cockpit: a job view with the history basis, premium split, notice date and settlement.
- A coverage summary such as "APH 168 bu/ac x 75% coverage x $4.80 projected price".
- A ten-year APH chart that highlights the years used, with short-history backfill explained.
- A stacked premium-split bar with dollars, a planting-window strip and a claim card with status, filed day, acres, cause, checklist and estimated indemnity.
- A field-and-acres picker capped at the field's plantable acres, a cause select defaulting to the reported cause, and a coverage-level select defaulting to the middle level.
- Warnings for a closing deadline, a missing acreage report and an existing claim; a receipt comparing the single indemnity with the premium paid.
- A review that shows the guarantee formula with current inputs and an indemnity tagged `(estimate)` until Night.
- Accessibility: APH chart with a table alternative, units and tabular figures, dates plus countdowns, persistent labels, keyboard path, 360 px fallback and an axe-clean coverage and claim card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Crop Insurance card / entry point | partial | partial | no | The enroll action is in the catalog (`action-catalog.ts:1357-1363`) and policies appear as records in the Finance desk table (`finance-desk.tsx:2020-2070`); no insurance card exists. |
| Coverage summary with formula | partial | partial | no | The policy carries `aph`, `coverageLevel` and `projectedPriceCents` (`insurance-engine.ts:197-210`), the drawer prints APH (`finance-desk.tsx:2105-2125`) and the Integrity desk prints APH and indemnity (`integrity-desk.tsx:1534-1610`); the formula lives only in `insurance-engine.ts:364-370`. |
| APH history chart | no | no | no | `aphHistoryYears` is persisted on the policy (`insurance-engine.ts:255`), but policy records are truncated to fourteen scalar fields (`records.ts:217-233`) and no chart component exists. |
| Premium split shown | no | partial | no | The policy stores `premiumCents` and `subsidyPct` (`insurance-engine.ts:205-210, 330-350`); the policy table shows premium only (`finance-desk.tsx:2020-2070`) and no bar splits farmer from subsidy. |
| Planting-window strip | no | no | no | Final planting day is per crop (`calibrated-finance.ts:134-211`) and enforced in `insurance.ts:735-760`; no window surface exists. |
| Notice and acreage-report deadlines | partial | partial | no | Named deadlines are published (`observe-alerts.ts:688-720`) and appear in Obligations (`finance-desk.tsx:1683-1770`) and the finance calendar (`:1779-1794`); the acreage report action exists (`action-catalog.ts:1529-1535`); no window or final-plant context is shown. |
| File a PP notice | partial | partial | no | `pp-claim` exists (`action-catalog.ts:1350-1356`) with `policyId`, `eventId` and `acres` (`action-fields.ts:941-945`); `eventId` has no options because events are not in `TurnContext` (`protocol.ts:4177-4240`) and are skipped by the record walker (`records.ts:18-31`). |
| Indemnity preview | no | no | no | The claim returns `indemnityCents` only on submit (`insurance.ts:828-840`); the scheduled payment is not projected (`insurance-engine.ts:680-710`; `scheduled` is skipped at `records.ts:24`). |
| Claim status card | no | no | no | No component reads a claim's status, filed day or document checklist. |
| Duplicate notice refused | partial | partial | no | The engine refuses with `ALREADY_FILED` (`insurance.ts:855-866`); the UI explains it only after submit (`language.ts:99-100`). |
| A typed yield cannot raise the guarantee | yes | yes | no | The handler ignores caller `aph` and `guaranteeCentsPerAcre`/`factor` (`insurance.ts:937-940, 318-333`); no surface says so before the attempt. |
| Indemnity posts once at Night | partial | partial | no | Settlement is engine-side (`insurance-engine.ts:680-830`); the player sees only the resulting notice. |
| In-dialog receipt comparing indemnity and premium | partial | partial | no | The generic receipt prints up to four `*Cents` keys (`action-dialog.tsx:883-981`); no premium comparison line. |
| AI cockpit insurance job view | no | no | partial | The decision trace groups the claim call with its rejection (`decision-trace-panel.tsx:120-278`); no basis, deadline or settlement summary. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- The guarantee is never shown as a formula: a student sees `APH` as one row in two desks (`finance-desk.tsx:2105-2125`; `integrity-desk.tsx:1534-1610`) but never `APH x coverage x price = $/acre`.
- APH history is invisible; the years used and the short-history fallback to the catalog APH (`insurance.ts:325-333`) are not explained anywhere, so the number looks arbitrary.
- The premium split is engine-only: `subsidyPct` sits on the policy record but past the fourteen-field projection cut (`insurance-engine.ts:207`; `records.ts:217-233`), and the table shows a single premium.
- The planting window is absent: no final planting date, no "too wet / too cold / past final date" cause display, and no link between the window and the claim.
- `eventId` is unanswerable from the UI. Active events are not in the context, and the only related ids a player can see are incident ids in the Disaster desk (`disaster-desk.tsx:179-211`) and the event ids inside notices.
- `acres` defaults to nothing and caps at nothing in the form (`action-fields.ts:944`), while the engine caps at the filed acreage report and the insured acres (`insurance.ts:780-800`) - the player learns the cap only from `INVALID_ACRES`.
- The acreage report the claim requires has no status line: the player cannot see whether it is filed, for which crop, or how many acres it covers (`file_acreage_report` is a separate raw form, `action-fields.ts:1038-1041`).
- The indemnity is fixed at filing (`insurance.ts:828-840`) but no preview or pending-payment row exists; the scheduled item settles at Night and disappears (`insurance-engine.ts:680-710`).
- The Dec 10 cutoff is an engine-only deadline in the PP path (`insurance-engine.ts:214-224`): it appears in Obligations as a generic date but is not tied to the claim being filed, and the final-planting gate is not shown at all.
- The claim's dedupe keys are invisible: a second notice is refused with `ALREADY_FILED` and a `claimKey`, not with the existing claim.
- The receipt prints `indemnityCents` beside raw cents keys but never the premium paid, so the "was it worth it" comparison is missing (`action-dialog.tsx:905-934`).
- No empty state teaches the feature, and no suggestion or tutorial mentions prevented planting (`suggestions.ts`; `tutorial.ts`).

## Proposed UX

- **Crop Insurance card** in the Finance desk header: `Corn policy - 75% coverage - guarantee $590/ac - premium $128/ac ($64 you pay) - sales close day 74`, with `Open policy`, `Prevented planting` and `Acreage report` buttons. One card, no new desk.
- **Coverage summary** at the top of the policy sheet: the large number `$590.00/ac guarantee`, then the breakdown `APH 168 bu/ac x 75% x $4.68/bu projected price` with each input a labelled row and the source `from your harvest history` on the APH.
- **APH history** as ten small bars with the years used highlighted, a table fallback and one sentence: `Your average uses 6 harvests; a short history falls back to the county reference.`
- **Premium split** as a stacked bar with two dollar rows: `You pay $64.00/ac` and `Subsidy $64.00/ac`, and the coverage-level table showing each level's guarantee, premium and subsidy so the choice is a comparison.
- **Planting-window strip** during spring: `Final plant day 151 - prevented-planting notice window open - Dec 10 cutoff day 344`, each with a countdown and a state word (`open`, `closing`, `passed`), not colour alone.
- **Prevented-planting claim card**: field and acres (defaulting to the field's plantable acres, capped there), cause from the published list (`wet`, `cold`, `past final date`) with the window's cause preselected, the acreage report line (`filed day 120 - 40 ac` or `missing - file it first` with a button), and the indemnity formula `40 ac x $590/ac x 55% = $12,980.00 (estimate)`.
- **Review step**: the guarantee formula with current inputs, the estimated indemnity and its reductions, the premium paid this year, and `cash $4,120 -> $17,100` where the indemnity is marked `(estimate) until it settles at Night`.
- **Receipt** in the dialog: `PP notice filed day 132 - 40 ac - indemnity $12,980.00 (estimate) - premium paid $2,560.00`, with `View claim` and `Done`; at settlement the same receipt reads `paid $12,980.00` and closes the status.
- **Duplicate card**: `A notice for this event already exists - filed day 132, pays once` with `View claim`, not a bare code.
- **Status row** in the policy sheet: `filed`, `under review`, `paid`, `denied - reason`, each with the next action (`File report`, `Appeal`, `See policy options`).
- **AI cockpit strip**: `PP claim corn 40 ac - event wet-spring - guarantee $590/ac - filed day 132 - indemnity $12,980` with the rejection code named if it failed.

## Data and server needs

- Project the policy's guarantee inputs (APH, APH years used, coverage level, projected price, guarantee per acre, premium, subsidy, final planting day, Dec 10 cutoff) into the insurance desk; they are already on the record (`insurance-engine.ts:197-255`).
- Add active events (id, label, cause, start and expiry day) to `TurnContext` or to the PP action's options, so `eventId` can be a picker (`protocol.ts:4177-4240`; `insurance.ts:719-728`).
- Project the filed acreage report (crop, filed acres, filed day) beside the PP form, from the applications seam the engine reads (`insurance.ts:780-800`).
- Project pending prevented-planting payments (scheduled id, acres, amount, due day) and their settled notice, so the claim card can show `pending` and then `paid` (`insurance-engine.ts:680-830`).
- Add `report_crop_loss` to the catalog if the Dec 10 path is to be guided; it is currently a raw tool (`insurance.ts:419`).
- Keep the APH average, backfill, coverage levels, premium rates, subsidy shares and PP factor in the engine; the UI only displays them (`calibrated-finance.ts:134-260`).

## Accessibility

- The APH history is a table alternative to the bars, with the average row and the years used named in text.
- Numbers carry units (`bu/ac`, `$/bu`, `$/ac`) and use tabular figures; the guarantee's accessible name reads its formula.
- Deadlines always show a written date beside a countdown (`day 151 - in 18 days`).
- The premium bar is two labelled dollar rows at 360 px, never colour alone.
- Keyboard path: insurance card -> policy -> claim card -> review -> receipt.
- At 360 px the coverage summary stacks, the APH chart falls back to the table and the claim fields stay full width; the acres field, cause select and confirm keep 44 px targets.
- Reduced motion stops the indemnity count-up at the settled value.

## Player mental model and learnability

- **Prerequisites:** the student knows a planting window can close and that a yield history is a record of past harvests.
- **Likely misconception:** a typed yield or a bigger acre number can raise the payout. The guarantee comes from APH history, coverage and projected price, so the claim must show the formula and `a number you type is not used` beside the APH (`insurance.ts:937-940`).
- **First success:** read the coverage summary, file one prevented-planting notice, complete the acreage report and see the single indemnity post.
- **Teaching order:** read APH and coverage, notice the final-plant and Dec 10 dates, file the notice and the acreage report, preview the indemnity, then compare it with the premium.
- **Safe practice:** the first policy has one coverage level, a wide notice window and a tutorial claim that cannot be declined for late documents.

## Usability risks

- **Missing the notice or acreage-report deadline** - prevention: the planting-window strip shows both dates and countdowns and the claim card lists the report's state; recovery: a missed deadline explains why it cannot pay and points to next year's options.
- **Filing a second notice for the same event** - prevention: the claim card marks the existing claim before the form opens; recovery: the refusal links to it and pays nothing.
- **Expecting full coverage** - prevention: the indemnity formula shows the 55% factor and any reduction; recovery: the settlement itemizes each cut.
- **Typing an unguessable event id** - prevention: a picker of the active qualifying events with their causes; recovery: the `UNLINKED_EVENT` card lists the allowed event ids in words and the policy that covers them.
- **Trust risk: the indemnity read as final at filing** - prevention: every pre-settlement number is tagged `(estimate)` and the pending row says `settles at Night`; recovery: the settlement receipt shows the posted amount.
- **Not understanding the premium split** - prevention: the stacked bar in dollars; recovery: the policy sheet repeats the split at renewal.

## Emotional experience and pacing

- **Before:** frustration at a stolen planting window and a closing calendar.
- **During:** careful paperwork under a visible deadline, with the guarantee formula as the one thing that makes sense of it.
- **After:** relief that the season is not a total loss, and sober realism about what was not covered.
- **Peak and ending:** the indemnity preview is the peak; the posted indemnity beside the premium paid is the ending. Remove the feeling that the payout was arbitrary.

## Juice and feedback moments

- **Planting window blocked** (level 1): the strip turns amber with `too wet - final plant day 151` and the notice countdown; reduced motion: same; sound: none.
- **APH years highlighted** (level 1): the bars used in the average light up with their values; reduced motion: the table row emphasis; sound: none.
- **Indemnity posted** (level 3): the pending row resolves into `paid $12,980.00` and the status closes; reduced motion: final amount; sound: document stamp, opt-in.
- **Duplicate notice refused** (level 1): the existing claim slides beside the attempt; reduced motion: same; sound: none.

## Open questions

- Should short APH histories be backfilled visibly, or is that too much insurance jargon for the first season?
- Is a prevented-planting event common enough to teach before a student gives up on the season?
- How should the game make "paid for not planting" feel like protection rather than a jackpot?

## Acceptance criteria

- [ ] A student can see the coverage basis and file a prevented-planting notice without JSON or tool names.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] The notice and acreage-report deadlines are visible before they pass.
- [ ] A yield typed by the player cannot inflate the guarantee, and the UI says so.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] The indemnity posts once and is inspectable in the journal/inbox and on the claim card.
- [ ] A late or incomplete claim is explained with its next action.
- [ ] No raw tool name, JSON or policy id appears on the claim card; the claim is described by crop, acres and cause.
- [ ] Every number is bounded and unit-labelled: acres cap at the field and insured acres, the guarantee carries bu/ac and $, and the indemnity is `(estimate)` until posted.
- [ ] Current state sits beside the choice: APH basis, coverage level, premium split and acreage-report state are visible while filing.
- [ ] The claim ends in an in-dialog receipt comparing the single indemnity with the premium paid.
- [ ] A 360 px render of the coverage and claim cards has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- APH averaging, short-history backfill, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage-report requirements are compliance rules.
