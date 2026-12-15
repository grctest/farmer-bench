# Lacewing release - gameplay UX prompt

> Adapted from `prompts/plan-prompt/beneficial-02-lacewing.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

"I have one field with two problems, and lacewings hunt both." The player feels clever for choosing a single living treatment that covers soybean aphids and corn rootworm, and patient for giving it a 35-day window to work.

## Goals

- Present lacewing as a two-target beneficial: soybean aphid and corn rootworm, 2,200¢ per acre, 35 days active, provisional 0.3 efficacy.
- Make the multi-target value legible: show both target chips, highlight which targets are actually present in the field, and explain that one release covers both.
- Keep the release lifecycle visible: active badge, days remaining, suppression band, expiry and the six-release-per-field cap.
- Show the cost preview as per-acre price × acres and compare it with the cheapest spray that covers the same targets.
- Connect the release to later scouting and harvest quality so the player can judge whether it worked.
- Protect the player from silent mistakes: wrong field, no matching pest, duplicate same-day release, no cash, cap reached.

## Where it appears

- **Guided Farm:** a "Two pests in Field 5" suggestion card; the treatment planner with lacewing highlighted when both targets are present; an active-release card with a 35-day countdown; an expiry reminder.
- **Manual:** Shop → Field supplies → Beneficials; field → Pests tab with release history; More Tools index for scout field and release beneficials; plan queue for batching several fields.
- **AI cockpit:** the model's scouting data, the chosen species, the two-target rationale, release cost and the follow-up scouting result.

## Core loop

1. The player scouts a field and sees soybean aphid and/or corn rootworm pressure.
2. They open the planner and compare lacewing with single-target beneficials and sprays.
3. They choose lacewing, see both target chips filled in, review 2,200¢ × acres, the cap count and the 35-day window.
4. They confirm and the field shows an active lacewing release with both targets and days remaining.
5. They scout again before expiry; pressure on either target falls, and they decide whether to re-release or let it expire.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Scout field | Field → Pests tab | Field | Pressure by pest with targets and severity |
| Compare treatments | Scouting report | Field, target set | Beneficials and sprays ranked by coverage, cost and duration |
| Release lacewing | Planner → "Release" | Field, acres, optional lot | Dated 35-day release written; cost charged; badge appears |
| Filter by target | Beneficial picker | Target pest chip | Only species covering that target remain |
| View releases | Field → Pests tab | None | Species, both targets, days remaining, suppression, status |
| Plan batch release | Plan queue | Several fields | One submitted round with per-field totals |

- The batch preview is a bounded table, not free text: each field row shows acres (read-only), per-field total and cap count with a running grand total, the target filter is a chip row of present pests, and the optional lot picker appears only when a real beneficial lot exists.

## Screens and panels

- **Coverage matrix:** rows for beneficials, columns for the pests found, check marks for covered targets, price and duration beside each row. Lacewing's row shows two checks when both are present.
- **Release dialog:** field acres, per-acre price, total, cap meter, 35-day window with the expiry date, and a note that suppression applies to both covered targets while the field still has them.
- **Active release card:** species, target chips, released/expires dates, days remaining, suppression band with "provisional" tag, and a "Scout to check" action.
- **Release history table:** includes expired rows, the cost paid and the observed outcome if scouting happened after expiry.
- **Empty state:** "No releases on this field. Lacewings cover soybean aphid and corn rootworm for 35 days."

## Feedback and consequences

- **Before commitment:** total cost, the targets that will actually be covered in this field, the cap count, and the comparison with a spray.
- **After commitment:** ledger line, active badge, journal entry, and the next scouting report annotated with the release that was active at the time.
- The efficacy band is shown as provisional with its source; the UI explains the suppression floor as "some pressure may remain even at full effect".
- A release that expires without re-scouting produces a gentle reminder, not a penalty.
- Rejected releases charge nothing and leave existing releases untouched.
- **In-dialog receipt:** the release ends with a receipt - species, field, both targets covered, total charged, expiry date and release id - and a batch receipt lists each field's line before the grand total.
- **Deal visible before commitment:** the dialog reads "40 ac x 2,200¢ = 88,000¢ - covers soybean aphid + corn rootworm - expires day 219", with the 0.3 band tagged "provisional", so the two-target coverage and the total are on screen before the button.

## Progression and unlocks

- Unlocks with the first field that shows either target. The two-target framing appears only once the player has seen both pests, so the first release stays simple.
- Later seasons add overlapping releases from different species; the UI shows which release is currently strongest and warns when the cap is near.

## Failure and recovery

- **No matching target:** lacewing is disabled in the picker with "No soybean aphid or corn rootworm found here; scouting is stale" and a "Scout again" button.
- **Cap reached:** "6 releases already active on this field" with the list and the nearest expiry date.
- **Duplicate:** the existing release is highlighted and no charge is made.
- **Insufficient cash:** shortfall plus options; no state change.
- **Expired release:** greyed in history with "Release again" as the next action.
- Every error names the field and the next valid step.

## Workers and automation

- Batched releases through the plan queue let a crew or AI turn treat several fields in one round; each field's cost and cap are shown separately in the batch preview.
- The crew panel shows a "release beneficials" duty with field and species when scheduled.
- The AI cockpit links each release call to the later scouting result so a viewer can see whether the two-target bet paid off.

## Accessibility and comfort

- The coverage matrix uses text check marks and headers, not colour alone; it works as a keyboard-navigable table.
- Prices always carry units and both per-acre and total are shown together.
- Target pests use full names with the chip text readable at AA contrast.
- The countdown is expressed as a date and as days remaining, not only an animated ring.
- Reduced motion disables the badge pulse and any pressure-bar tween.
- Escape closes the planner and batch dialogs with a discard guard, and focus returns to the scouting card.
- At 360 px the coverage matrix becomes labelled rows and the release card stacks with no horizontal overflow; target chips and the Release button keep 44 px targets, and axe is clean with the release dialog open.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field and read a pest list with severity.
- **Likely misconception:** one beneficial per pest. Lacewing covers soybean aphid and corn rootworm in one 35-day release, so the coverage matrix must show two checks when both are present.
- **First success:** scout a field with both pests, release lacewing once and see both target chips on the active card.
- **Teaching order:** scouting both pests, the coverage matrix, the 2,200¢ per-acre total, then the 35-day window and cap.
- **Safe practice:** the two-target framing appears only after the player has seen both pests, keeping the first release simple.

## Usability risks

- **Releasing on a field where the targets are stale** - prevention: lacewing is disabled with "scouting is stale" and a "Scout again" button; recovery: a fresh scouting report re-enables it.
- **Missing the cap or a duplicate** - prevention: the cap meter and existing releases show before confirm; recovery: the error lists the releases and the nearest expiry with no charge.
- **Assuming both targets are always covered** - prevention: the dialog notes coverage applies to targets the field still has; recovery: the active card shows both chips and the suppression band.
- **A stale scouting report read as current** - prevention: the picker marks the report date and disables lacewing with "scouting is stale"; recovery: "Scout again" refreshes the targets.
- **The two-target claim read as a guarantee** - prevention: the band is labelled provisional and the floor is explained; recovery: post-release scouting annotates the result beside the release.
- **A missing acres value read as zero** - prevention: the dialog says "acres not available" and blocks Release; recovery: the field detail holds the acreage.

## Emotional experience and pacing

- **Before:** the puzzle of two problems in one field.
- **During:** the satisfaction of one choice covering both.
- **After:** patience - 35 days is long enough to doubt, so reminders matter.
- **Peak and ending:** the first scouting after release, with both pressures down, is the peak; the expiry decision (re-release or rotate) is the ending.

## Juice and feedback moments

- **Coverage matrix reveal** (level 1): two check marks appear on the lacewing row; reduced motion: instant checks; sound: none.
- **Release confirm** (level 2): the active card slides in with a 35-day countdown; reduced motion: instant card; sound: none.
- **Post-release scouting** (level 2): both pest bars update beside the release that was active; reduced motion: instant bars; sound: none.

## Open questions

- Does the two-target message land better as a matrix or as a sentence?
- Do students scout again before expiry, or forget the release entirely?
- Is a 0.3 provisional efficacy discouraging enough that students never choose lacewing?

## Acceptance criteria

- [ ] A student can identify which two pests lacewing covers and whether both are present in their field.
- [ ] The total cost is shown before confirmation with the per-acre basis.
- [ ] Active releases list both targets, days remaining and suppression.
- [ ] The cap and duplicate rules are explained and non-destructive.
- [ ] Expiry is visible and expired releases stay in history.
- [ ] The comparison with a spray covers cost, duration and target breadth.
- [ ] The post-release scouting result is linked to the release in the journal.
- [ ] The dialog names both targets and marks which are actually present in the field before confirmation.
- [ ] The per-acre price and total are shown together for a single release and per field in a batch.
- [ ] The 35-day window appears as an exact expiry date, and the suppression band is labelled provisional with its floor explained.
- [ ] A stale scouting report disables the release with a visible reason and a scout action.
- [ ] At 360 px the coverage matrix and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional efficacy band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing is cash-only; a lot picker should appear only if real lots exist.
