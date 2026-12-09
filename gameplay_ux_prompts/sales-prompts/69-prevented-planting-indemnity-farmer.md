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

## Acceptance criteria

- [ ] A student can see their coverage basis and file a prevented-planting claim without JSON or tool names.
- [ ] APH history, coverage level and price basis are shown together and explained.
- [ ] The premium split between farmer and subsidy is visible.
- [ ] The notice and acreage-report deadlines are visible before they pass.
- [ ] A yield typed in by the player cannot inflate the guarantee.
- [ ] A second notice for the same event shows the existing claim and pays nothing.
- [ ] The indemnity posts once and is inspectable in the journal/inbox.
- [ ] A late or incomplete claim is explained with the next action.

## Core dependencies (out of scope)

- APH averaging, backfill for short histories, coverage levels, premium rates and subsidy shares are engine calibration.
- The multi-day event and its loss determination come from the event system.
- Dedupe keys and Night settlement are engine rules.
- Acreage report requirements are compliance rules.
