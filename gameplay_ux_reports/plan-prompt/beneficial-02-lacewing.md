# Lacewing release - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/beneficial-02-lacewing.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - lacewing is catalogued with both targets (soybean aphid and corn rootworm), 2,200¢/acre, 35 days and 0.3 efficacy, the Pest desk lists both target chips per species, and a wasp-versus-lacewing prose comparison exists; since the previous report the per-field active-release view has been projected end to end into the protocol (`beneficials.ts:242-275` → `observe.ts:1290-1298` → `protocol.ts:3181-3190`), the planner rows now show a per-species cap badge and a coverage marker on their target chips (`pest-desk.tsx:751-776`), the release dialog gained Review and Receipt stages (`action-dialog.tsx:470-560`), and the desk lists releases expiring within seven days (`pest-desk.tsx:704-721`). Still missing: there is no coverage matrix against the pests actually present, the Crop protection compare drawer never offers lacewing because it picks the single highest-efficacy species per pest (`pest-desk.tsx:1425-1428`), the active card cannot show both targets or days remaining, there is no target filter, stale-scouting state, per-field batch preview or history table, and the two-target framing is never withheld. Newly found this run: the served per-release suppression is computed from the release's first target only (`beneficials.ts:266-272`), the cap copy claims per-field scope while counting farm-wide, and the window can be truncated at day 365 while the planner still prints "35 d".

## What the prompt asks for

- Lacewing as a two-target beneficial: soybean aphid and corn rootworm, 2,200¢/acre, 35 days, provisional 0.3 efficacy.
- Multi-target value made legible: both chips, which targets are actually present, and a statement that one release covers both.
- Lifecycle visible: active badge, days remaining, suppression band, expiry and the six-release-per-field cap.
- Cost preview as per-acre × acres, compared with the cheapest spray covering the same targets.
- The release connected to later scouting and harvest quality so the player can judge whether it worked.
- Protection from silent mistakes: wrong field, no matching pest, duplicate, no cash, cap.
- A "Two pests in Field 5" suggestion, a planner that highlights lacewing when both targets are present, a 35-day countdown card and an expiry reminder.
- Manual: Shop → Field supplies → Beneficials, field Pests tab with release history, More Tools entries, plan-queue batching.
- A coverage matrix (beneficials as rows, pests found as columns, check marks, price and duration beside each row) with two checks for lacewing when both are present.
- A release dialog with acres, per-acre price, total, cap meter, the 35-day window with an exact expiry date, and a note that suppression applies while the field still has the targets.
- An active card with species, target chips, released/expires dates, days remaining, a provisional band and `Scout to check`; a history table with cost and observed outcome; an empty state naming both targets.
- Before commitment: total, targets actually covered, cap count, spray comparison. After: ledger line, badge, journal entry, next scouting annotated with the release that was active.
- The floor explained as "some pressure may remain even at full effect"; expiry without re-scouting produces a gentle reminder, not a penalty.
- Rejected releases charge nothing; a batch shows each field's line before the grand total; the receipt lists species, field, both targets, total, expiry and release id.
- The deal line: "40 ac x 2,200¢ = 88,000¢ - covers soybean aphid + corn rootworm - expires day 219", with the 0.3 band tagged provisional.
- Unlock with the first field showing either target; the two-target framing appears only once both pests have been seen; overlapping releases show which is strongest and warn near the cap.
- Failure paths: no matching target with "scouting is stale" and Scout again, cap, duplicate, cash, expired - each naming the field and the next step.
- Accessibility: a keyboard-navigable text coverage matrix, units everywhere, full pest names, a countdown as date and days, reduced motion, Escape with a discard guard, 360 px labelled rows, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two target chips per beneficial | partial | partial | no | chips `pest-desk.tsx:759-776`; targets `beneficials.ts:30-37`; catalogue `pest-plan.ts:840-876` |
| Both targets covered by one release explained | partial | no | no | shared-target prose `pest-plan.ts:947-965`; nothing in the release flow |
| Coverage matrix of present pests | no | no | no | no matrix; only fixed wasp/lacewing note `pest-plan.ts:939-966` |
| Lacewing highlighted when both targets present | no | no | no | highest single-pest efficacy picks lady beetle or wasp `pest-desk.tsx:1425-1428` |
| Per-acre × acres total in the dialog | partial | partial | no | planner rate `pest-desk.tsx:746-750`; dry-run `costCents` `outcome-banner.tsx:596-609`; receipt line `action-dialog.tsx:1006` |
| Cap meter per field and exact expiry date | partial | partial | no | farm-wide badges `pest-desk.tsx:648-657,724-737`; engine per field `beneficials.ts:148-154`; no pre-commit date |
| Active release card with both targets and days left | no | partial | no | record `field-state.ts:282-289`; target/days view unrendered `protocol.ts:3181-3190` |
| Suppression band with provisional tag and floor | no | no | no | floor `beneficials.ts:62-63`; bare percentage `pest-desk.tsx:746-750`; no floor copy |
| Stale scouting disables the release with a reason | no | no | no | no scouted day `protocol.ts:3621-3639`; refusal only at `beneficials.ts:143-147` |
| Target filter chip row | no | no | no | no filter `pest-desk.tsx:739-784` |
| Batch release with per-field totals | partial | partial | no | plan tray label, detail and call count `plan-tray.tsx:52-67`; no cost rows |
| Duplicate / cap / cash refusals explained | partial | partial | no | `field-work.ts:1745-1758`, `beneficials.ts:148-174`; `language.ts:12,56,61` |
| Release history including expired rows | no | partial | no | no history table; records list only `pest-desk.tsx:348-391` |
| Spray comparison | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1442`; release option for lacewing never selected |
| Harvest result linked to the release | partial | partial | no | `harvest-attribution.ts:180-214`; no release link |
| AI release call with rationale and later scouting | no | no | partial | tool names only `decision-trace-panel.tsx:86-103`; `RunDetail.tsx:88-92` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No coverage matrix. The planner lists a species' own targets (`pest-desk.tsx:759-776`), but nothing joins them to the pests actually present in a chosen field, so "one release covers both" is never demonstrated against the player's field. The served `FieldPestView` carries no present-pest list and no scouted day (`protocol.ts:3621-3639`), and the field observation publishes only one `pestPressure` profile at a time (`observe.ts:948-961`).
- The compare drawer actively hides lacewing's advantage: `protectionCompare` is fed the single highest-efficacy species for the selected pest profile (`pest-desk.tsx:1425-1428,1429-1453`), so lacewing loses to lady beetle on aphids and to the wasp on rootworm even when it is the only option covering both.
- The cap is farm-wide, not per field: the header badge divides all releases by the cap (`pest-desk.tsx:648-657`), the planner repeats it (`pest-desk.tsx:724-737`) and the per-species badge counts matching releases across the farm (`pest-desk.tsx:751-757`; `pest-plan.ts:902-925`), while the engine counts active releases on the field (`beneficials.ts:148-154`).
- (new) The cap copy says "Cap reached for this field" but is driven by that farm-wide per-species count (`pest-desk.tsx:777-781`).
- (new) The suppression the server publishes per release is computed from the first target only: `activeBeneficialReleaseView` calls `beneficialFieldFactor(field, clock, profile.targetPestIds[0])` (`beneficials.ts:266-272`), which resolves to `beneficialSuppression(field, pestId, clock)` (`beneficials.ts:283-284,355-379`) and can fold in another species' stronger release on that one pest. For lacewing the first target is always soybean aphid, so a rootworm-only field would show an aphid-derived number. The view is unrendered today, but it is the data a countdown card would use.
- The release dialog is the generic schema form plus the shared wizard: acres, per-acre price, total, 35-day expiry, cap meter and the "applies while the field still has them" note are not in it (`action-catalog.ts:1015-1025`; `action-fields.ts:337`). (fixed in part) Review now runs a dry run and Receipt shows a money-formatted cost line (`action-dialog.tsx:470-560,984-1008`), but expiry, cap and targets are absent.
- Active releases cannot name both targets: the record is five fields (`field-state.ts:282-289`) and the card prints `BEN-n` plus "Targets: lacewing" (`pest-desk.tsx:664-702`). (fixed) The per-field view with `targetPestIds` and `daysRemaining` now reaches `protocol.ts:3181-3190`; it is still not rendered (`pest-plan.ts:840-876` ignores `releases`).
- No stale-scouting state: the picker has no scouting date and `FieldPestView` publishes none (`protocol.ts:3621-3639`), so "scouting is stale" cannot be shown. `INCOMPATIBLE_BENEFICIAL` now has specific copy ("does not fit this field or the pests present. Scout first.") (`language.ts:650-651`), but only after submit.
- No target filter chips and no "which targets are present" list; the planner shows all four catalogued species on every field (`pest-desk.tsx:739-784`).
- No batch preview with per-field totals: the plan tray lists a label, an optional detail line and a call count (`plan-tray.tsx:52-67`), not acres, cost or cap per field.
- No history table: expired releases leave no inspectable row with cost and outcome, and the seven-day list is the only reminder (`pest-desk.tsx:704-721`; engine alert `observe-alerts.ts:1145-1163`).
- The lot picker lists unrelated inventory lots (`entity-options.ts:352-372`), and (new) a matching beneficial lot is auto-consumed *in addition to* the cash charge when no lot is picked (`beneficials.ts:155-167,185-198`).
- The two-target framing is never withheld: all species appear from the start instead of appearing once both pests have been seen (`pest-plan.ts:892-926`).
- No "strongest active release" indicator when releases overlap; the engine computes the strongest efficacy (`beneficials.ts:277-299`) but the UI shows none.
- (new) The window can be silently truncated: `untilDay` is clamped to day 365 (`beneficials.ts:183`) and releases do not cross the year (`beneficials.ts:73-84`), while the planner always prints "35 d" (`pest-desk.tsx:746-750`).
- (new) The "· released" coverage marker cannot light for a real release: a release record's targets are its species link (`pest-plan.ts:610-628`; `records.ts:170-186`), not pest ids, so `coveredTargets` is always empty (`pest-plan.ts:910-916`).
- (new) The "Plan a release" rows are inert - no button or field selection (`pest-desk.tsx:739-784`) - and the release action is filed under the `animals` verb (`action-catalog.ts:1015-1025`).

## Proposed UX

- **Coverage matrix card** in the Pest desk: rows for each catalogue beneficial, columns for the pests found on the selected field (`Soybean aphid`, `Corn rootworm`), a `✓` or `–` cell with a text label, and price/duration at the row end. Lacewing's row reads `✓ ✓` when both are present and is marked with a text note, not colour alone.
- **Target filter chips**: `All · Soybean aphid · Corn rootworm` above the picker; selecting one narrows the rows and keeps a `clear` chip.
- **Release dialog**: `Field 5 · corn · 40 ac` (read-only), `2,200¢/acre x 40 ac = 88,000¢` as a live sentence, `Covers: soybean aphid ✓ · corn rootworm ✓ · applies while the field still has them`, `1 of 6 releases used · next expires day 204`, `Expires day 219 (35 days, or day 365 late-season)`, `0.3 efficacy · provisional estimate · some pressure may remain`, and an optional lot section only when a `beneficial:lacewing` lot exists, saying what it replaces.
- **Stale scouting banner**: `Scouting from day 188 (12 days old) - release needs a fresh scout` with a `Scout again` button that refreshes the target list.
- **Active-release card**: `Green lacewings · Field 5 · covers soybean aphid + corn rootworm · day 12 of 35 · 23 days left · suppression (provisional) · Scout to check`, with an expiry chip in the last week.
- **History table**: species, field, released, expired, cost paid, observed pressure change, status; expired rows greyed with `Release again`.
- **Batch dialog**: one row per field - field, acres, per-field total, cap count - with a running grand total and one submit; the receipt repeats each line before the grand total.
- **Empty state**: "No releases on this field. Lacewings cover soybean aphid and corn rootworm for 35 days."
- Primary flow: two-pest scouting card → coverage matrix with both checks → target filter → field → total, cap and expiry → confirm → receipt → active card → re-scout annotated with the release.

## Data and server needs

- Render the per-field release view already served (`protocol.ts:3181-3190`), and compute each release's suppression from its own targets rather than the first target (`beneficials.ts:266-272`).
- Publish per-field active count and nearest expiry instead of a farm-wide list.
- Expose the scouting day and the pest ids present per field so staleness and target coverage can be computed honestly (`protocol.ts:3621-3639`; `observe.ts:948-961` publishes one profile only).
- Publish the provisional band and provenance id on the catalogue profile (`beneficials.ts:231-240`; `observe.ts:363-374`).
- Include acres on field options and refuse a field whose acreage is unknown, rather than defaulting to 0 (`entity-choices.ts:59`).
- Filter `lotId` options to beneficial product lots, or hide the picker, and state the cash/lot relationship (`entity-options.ts:352-372`).
- Add batch plan entries for releases with per-field cost so the tray can total them (`plan-tray.tsx:52-67`).
- AI cockpit: per-call results (cost, targets covered, suppression) in the decision trace and a field pressure series so the later scouting result sits beside the release.

## Accessibility

- The coverage matrix is a real table with column headers (`Soybean aphid`, `Corn rootworm`), row headers (species) and text check marks, keyboard navigable.
- Prices always carry units, and per-acre and total are shown together; tabular figures for money and days. The Review details currently print `costCents` as a bare number (`outcome-banner.tsx:596-609`), which fails this.
- Target pests use full names at AA contrast; the chip text is the carrier, never the chip colour. Raw ids are shown today (`pest-desk.tsx:759-776`).
- The countdown is a date and days remaining, not only an animated ring.
- Reduced motion disables the badge pulse and any pressure-bar tween; matrix checks appear instantly.
- Escape closes the planner and batch dialogs with a discard guard (`action-dialog.tsx:262-271`); focus returns to the scouting card.
- At 360 px the matrix becomes labelled rows and the release card stacks without horizontal overflow; chips and the Release button keep 44 px targets; axe clean with the dialog open. This was not runtime-verified in this audit.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field and read a pest list with severity.
- **Likely misconception:** one beneficial per pest. Lacewing covers soybean aphid and corn rootworm in one 35-day release, so the matrix must show two checks when both are present and say so in words.
- **First success:** scout a field with both pests, release lacewing once, and see both target chips on the active card.
- **Teaching order:** scouting both pests, the coverage matrix, the 2,200¢/acre total, then the 35-day window and cap.
- **Safe practice:** the two-target framing appears only after both pests have been seen, keeping the first release simple, and the plan tray can cancel before submit.

## Usability risks

- **Releasing on a field where the targets are stale** - prevention: the picker marks the scouting date and disables lacewing with "scouting is stale" and a Scout again button; recovery: a fresh report re-enables it.
- **Missing the cap or a duplicate** - prevention: the per-field cap meter and existing releases show before confirm; recovery: the error lists the releases and the nearest expiry with no charge.
- **Assuming both targets are always covered** - prevention: the dialog says coverage applies to targets the field still has; recovery: the active card shows both chips and the suppression band.
- **The two-target claim read as a guarantee** - prevention: the band is labelled provisional and the floor explained; recovery: post-release scouting annotates the result beside the release.
- **A missing acres value read as zero** - prevention: the dialog says "acres not available" and blocks Release; recovery: the field detail holds the acreage.
- **Unrelated inventory lots in the lot picker** - prevention: show the picker only for beneficial lots and say what is consumed; recovery: a rejection names the product the lot must hold.
- **A short late-season window mistaken for 35 days** - prevention: the expiry date is shown pre-commit and says when the year-end shortens it; recovery: the history row shows the actual expiry.

## Emotional experience and pacing

- **Before:** the puzzle of two problems in one field, framed as a chance to be clever.
- **During:** the satisfaction of one choice covering both, with the matrix doing the explaining.
- **After:** patience - 35 days is long enough to doubt, so an expiry chip and a re-scout reminder matter.
- **Peak and ending:** the first scouting after release with both pressures down is the peak; the expiry decision (re-release or rotate) is the ending. Remove hype - the provisional band sets the expectation.

## Juice and feedback moments

- **Coverage matrix reveal** (level 1): two check marks appear on the lacewing row in a short stagger when both pests are present; reduced motion: instant checks; sound: none.
- **Release confirm** (level 2): the active card slides in with the 35-day countdown and both target chips; reduced motion: instant card; sound: none.
- **Post-release scouting** (level 2): both pest bars update beside the release that was active, each labelled with the observed change; reduced motion: instant bars; sound: none.

## Open questions

- Does the two-target message land better as a matrix or as a sentence?
- Do students scout again before expiry, or forget the release entirely?
- Is a 0.3 provisional efficacy discouraging enough that students never choose lacewing?

## Acceptance criteria

- [ ] A student can identify which two pests lacewing covers and whether both are present in the field.
- [ ] The total cost is shown before confirmation with the per-acre basis, for a single release and per field in a batch.
- [ ] Active releases list both targets, days remaining and suppression, read from the served per-field view.
- [ ] The cap and duplicate rules are explained, non-destructive, and the cap is counted per field.
- [ ] Expiry is visible as an exact date, expired releases stay in history, and the suppression band is labelled provisional with its floor explained.
- [ ] The comparison with a spray covers cost, duration and target breadth, and lacewing can appear when it covers more targets.
- [ ] The post-release scouting result is linked to the release in the journal.
- [ ] The dialog names both targets and marks which are actually present before confirmation.
- [ ] A stale scouting report disables the release with a visible reason and a scout action.
- [ ] The lot section appears only for beneficial lots and states whether the lot replaces or adds to the cash charge.
- [ ] At 360 px the coverage matrix and dialogs do not overflow horizontally, and axe is clean with the dialog open.
- [ ] A test fails if lacewing is ever described as guaranteeing both targets when one is absent.

## Core dependencies (out of scope)

- Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional efficacy band and observed outcomes.
- Beneficial product rows exist only as `beneficial:<id>` inventory products; purchasing remains cash-based, and a lot picker should appear only for real beneficial lots.
