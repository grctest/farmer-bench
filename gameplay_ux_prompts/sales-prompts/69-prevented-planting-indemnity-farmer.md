# Prevented planting indemnity - gameplay UX prompt

> Adapted from `prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

When the weather steals your planting window, your crop insurance still stands behind you: you report the loss, your real yield history sets the guarantee, and a single honest indemnity arrives - not a jackpot, not a shrug.

## Goals

- Make the guarantee understandable: APH yield history, coverage level, projected price and the resulting coverage per acre.
- Make the premium split transparent: what the farmer pays and what the subsidy covers.
- Make the deadline unmissable: the prevented-planting notice window and acreage report are on the calendar.
- Teach dedupe: one indemnity per policy, event and year, even when the weather lasts several days.
- Make settlement visible: the indemnity posts once at Night and reconciles to the guarantee.

## Where it appears

- **Guided Farm:** a "Crop Insurance" card, a Planting Window panel during spring, and a Prevented Planting claim card when weather blocks planting.
- **Manual:** More Tools > Money & Risk > Insurance > Crop policy, and Records for filed acreage reports.
- **AI cockpit:** an insurance job view showing the history basis, the premium split, the notice date and the settlement.

## Core loop

1. **Notice** a blocked planting window: too wet, too cold or past the final plant date.
2. **Check** the policy: coverage level, APH basis and the deadline.
3. **File** the prevented-planting notice and the acreage report.
4. **See** the indemnity preview and any reduction for late or missing documents.
5. **Receive** the single indemnity and compare it with the premium you paid.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View coverage | Insurance card > Crop policy | Crop, year | Shows APH yield, coverage level, price basis and guarantee per acre |
| Report prevented planting | Planting Window > "Report PP" | Field, acres, cause | Opens a claim with the date and cause |
| File acreage report | Claim card > Documents | Crop, acres, evidence | Completes the required documentation |
| View indemnity preview | Claim card | - | Shows the estimated indemnity and its basis |
| Track status | Claim card > Status | - | Filed, under review, paid or denied with reasons |
| Pick field and acres | Report PP dialog > Field | Picker of fields with plantable acres; acres default to that field's plantable acres and cap there | Sets the claim acres |
| Choose a cause | Report PP dialog > Cause | Select of published causes (wet, cold, past final date), default the one the window reports | Stamps the claim |
| Choose coverage level | Policy dialog > Coverage | Select of published levels with guarantee and premium beside each, default the middle level | Updates the guarantee and the premium split |

## Screens and panels

- **Coverage summary:** large guarantee number per acre, with a breakdown - "APH 168 bu/ac x 75% coverage x $4.80 projected price".
- **APH history chart:** ten years of yields with the years used for the average highlighted and short-history backfill explained.
- **Premium split:** a stacked bar showing farmer-paid premium and subsidy, with dollar values.
- **Planting window strip:** final plant date, the notice deadline and the acreage report deadline.
- **Claim card:** status, filed day, acres, cause, document checklist and estimated indemnity.
- **Empty state:** "You haven't enrolled in crop insurance yet. It protects a season the weather ruins."

## Feedback and consequences

- **Before commitment:** coverage and premium for each coverage level, and the guarantee each would produce.
- **After commitment:** journal lines ("PP claim filed for 40 acres, day 132", "Prevented planting indemnity $12,480.00 posted"), the claim status and the acreage report reminder.
- **Warnings:** "The notice deadline is in 4 days", "Acreage report missing - the claim can't settle", "This event already has a claim".
- **Never hide:** that the APH history is the basis and that a yield typed in by the player is not used.
- **In-dialog receipt:** the filed notice and the settlement each stay in the dialog - filed day, acres, the single indemnity with its basis, and the premium paid - with "View claim" and "Done".
- **The deal before commitment:** Review shows the guarantee formula with its current inputs (APH x coverage x price), the estimated indemnity and its reductions, and the premium split; the indemnity is "(estimate)" until Night settlement posts it.

## Progression and unlocks

- **New player:** a simple crop policy with one coverage level; the tutorial is "File a prevented-planting claim".
- **Mid game:** coverage ladder choices, multiple crops and the APH history view.
- **Later:** enterprise-unit policies and the AI cockpit's comparison of insured versus uninsured seasons.

## Failure and recovery

- "The notice was filed after the deadline. The claim cannot be paid." -> button "See policy options for next year".
- "The acreage report is missing. File it to continue." -> button "File report".
- "This event already has a paid indemnity. Duplicate notices pay nothing." -> button "View claim".
- A denied claim shows the reason and the appeal path if one is available.

## Workers and automation

- Filing paperwork is an office task; the crew panel shows the owner-hours it takes.
- A policy assistant can remind the player about deadlines; it never files a claim.
- AI mode: the cockpit shows the model's claim timing and whether it filed the required documents.

## Accessibility and comfort

- The APH chart has a table alternative and a text summary.
- Numbers are labelled with units ("bu/ac", "$/bu") and use tabular figures.
- Deadlines use both dates and countdowns.
- Forms have persistent labels and inline errors.
- Keyboard path from Insurance card -> policy -> claim -> confirm.
- At 360 px the APH chart falls back to its table and the premium stacked bar to two labelled dollar rows; no horizontal overflow, and the acreage field, document checkboxes and confirm keep 44 px targets.
- Axe is clean of serious/critical findings on the coverage card and claim card, and the guarantee number's accessible name reads its formula, matching the visible breakdown.

## Player mental model and learnability

- **Prerequisites:** the student knows a planting window can close and that a yield history is a record of past harvests.
- **Likely misconception:** a typed yield can raise the payout. The guarantee comes from APH history and the projected price, so the claim card must show the basis and state that a player number is not used.
- **First success:** read the coverage summary, file a prevented-planting notice, complete the acreage report and see the single indemnity post.
- **Teaching order:** read APH and coverage, notice the deadline, file the notice and acreage report, preview the indemnity, then compare it with the premium.
- **Safe practice:** the first policy has one coverage level and a tutorial claim with a wide deadline.

## Usability risks

- **Missing the notice or acreage-report deadline** - prevention: the planting window strip shows both dates and countdowns; recovery: after a miss, the card explains why it cannot pay and points to next year.
- **Filing a second notice for the same event** - prevention: the claim card marks the existing claim; recovery: the duplicate refusal links to it and pays nothing.
- **Expecting a full-coverage payout** - prevention: the indemnity preview shows the basis and any reduction; recovery: the claim card itemizes each reduction.
- **Not understanding the premium split** - prevention: the stacked bar shows farmer-paid and subsidy in dollars; recovery: the policy card repeats the split at renewal.
- **A typed yield appearing to raise the guarantee** - prevention: the APH input is read-only text with "from your harvest history" and no editable field exists; recovery: the preview shows the formula with the engine inputs when the player asks why.
- **The acreage report missing while the notice is filed** - prevention: the claim card lists both deadlines and marks the acreage report as required before settlement; recovery: "File report" sits on the claim card and the deadline countdown stays visible.

## Emotional experience and pacing

- **Before:** frustration at a stolen planting window.
- **During:** careful paperwork under a deadline.
- **After:** relief that the season is not a total loss; sober realism about what insurance did not cover.
- **Peak and ending:** the indemnity preview is the peak; the posted indemnity compared with the premium paid is the ending. Remove the feeling that the payout was arbitrary.

## Juice and feedback moments

- **Planting window blocked** (level 1): the window strip turns amber with the reason (wet, cold, past final date) and the notice deadline; reduced motion: same; sound: none.
- **APH history chart** (level 1): the ten-year bars highlight the years used in the average; reduced motion: same; sound: none.
- **Indemnity posted** (level 3): the single payout posts and the claim status closes; reduced motion: final amount; sound: document stamp, opt-in.
- **Duplicate notice refused** (level 1): the existing claim is shown beside the new attempt; reduced motion: same; sound: none.

## Open questions

- Should short APH histories be backfilled visibly, or is that too much insurance jargon?
- Is a prevented-planting event common enough to teach before a student gives up on the season?
- How should the game make "reward for not planting" feel like protection, not a jackpot?

## Acceptance criteria

- [ ] A student can see their coverage basis and file a prevented-planting claim without JSON or tool names.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] The notice and acreage-report deadlines are visible before they pass.
- [ ] A yield typed in by the player cannot inflate the guarantee.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] The indemnity posts once and is inspectable in the journal/inbox.
- [ ] A late or incomplete claim is explained with the next action.
- [ ] No raw tool name, JSON or policy id appears on the claim card; the claim is described by crop, acres and cause.
- [ ] Every number is bounded and unit-labelled: acres cap at the field, the guarantee carries bu/ac and $, and the indemnity is tagged "(estimate)" until posted.
- [ ] Current state sits beside the choice: APH basis, coverage level and premium split are visible while the claim is filed.
- [ ] The claim ends in an in-dialog receipt comparing the single indemnity with the premium paid.
- [ ] A 360 px render of the coverage card and claim card has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- APH averaging, backfill for short histories, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage report requirements are compliance rules.
