# Lacewing release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-02-lacewing.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - lacewings are in the catalogue with both targets (soybean aphid, corn rootworm), 2,200¢/acre, 35 days and 30% efficacy, the Pest desk lists both target chips per beneficial, and a wasp-versus-lacewing comparison note exists; but there is no coverage matrix against the pests actually present, lacewing never wins the crop-protection comparison because it is chosen by highest efficacy per single pest, the release dialog shows no total, expiry or per-field cap, active releases cannot show both targets or days remaining, and there is no target filter, stale-scouting state or per-field batch preview.

## What the prompt asks for

- Lacewing as a two-target beneficial: soybean aphid and corn rootworm, 2,200¢/acre, 35 days active, provisional 0.3 efficacy.
- Multi-target value made legible: both target chips, which targets are actually present, and an explanation that one release covers both.
- Lifecycle visible: active badge, days remaining, suppression band, expiry and the six-release-per-field cap.
- Cost preview as per-acre × acres, compared with the cheapest spray covering the same targets.
- The release connected to later scouting and harvest quality so the player can judge whether it worked.
- Protection from silent mistakes: wrong field, no matching pest, duplicate same-day release, no cash, cap reached.
- A "Two pests in Field 5" suggestion card, a treatment planner that highlights lacewing when both targets are present, an active card with a 35-day countdown and an expiry reminder.
- Manual: Shop → Field supplies → Beneficials, field Pests tab with release history, More Tools entries, plan-queue batching.
- A coverage matrix (beneficials as rows, pests found as columns, check marks, price and duration beside each row) that shows two checks for lacewing when both are present.
- A release dialog with acres, per-acre price, total, cap meter, a 35-day window with the exact expiry date, and a note that suppression applies to both covered targets while the field still has them.
- An active-release card: species, target chips, released/expires dates, days remaining, suppression band with a provisional tag and a "Scout to check" action.
- A release history table including expired rows, cost paid and observed outcome; an empty state naming both targets.
- Before commitment: total, targets actually covered, cap count, spray comparison. After: ledger line, active badge, journal entry, and next scouting annotated with the release that was active.
- The suppression floor explained as "some pressure may remain even at full effect"; an expiry without re-scouting produces a gentle reminder, not a penalty.
- Rejected releases charge nothing; batch releases show each field's line before the grand total; the receipt lists species, field, both targets, total, expiry and release id.
- The deal line: "40 ac x 2,200¢ = 88,000¢ - covers soybean aphid + corn rootworm - expires day 219", with the 0.3 band tagged "provisional".
- Unlock with the first field showing either target; the two-target framing appears only once both pests have been seen; later overlapping releases show which is strongest and warn near the cap.
- Failure paths: no matching target with "scouting is stale" and Scout again, cap, duplicate, cash, expired - each naming the field and the next valid step.
- Accessibility: a text-check coverage matrix that is keyboard-navigable, units everywhere, full pest names, a countdown as a date and days, reduced motion, Escape with a discard guard, 360 px labelled rows, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two target chips per beneficial | partial | partial | no | planner `pest-desk.tsx:745-780`; targets from `beneficials.ts:38-46`; catalogue `pest-plan.ts:840-877` |
| Both targets covered by one release explained | partial | no | no | comparison note names shared targets `pest-plan.ts:948-965`; no on-screen sentence in the release flow |
| Coverage matrix of present pests | no | no | no | no matrix; only a two-species note `pest-plan.ts:940-967` |
| Lacewing highlighted when both targets present | no | no | no | `protectionCompare` picks by single-pest efficacy `pest-desk.tsx:1415-1424`, where wasp (0.4) or lady beetle (0.35) always beats lacewing (0.3) |
| Per-acre × acres total in the dialog | partial | partial | no | planner rate only `pest-desk.tsx:741-745`; no total in the release form |
| Cap meter per field and exact expiry date | partial | partial | no | farm-wide badge `pest-desk.tsx:168-175,723-733`; engine cap per field `beneficials.ts:63,156-158` |
| Active release card with both targets and days left | no | partial | no | `field-state.ts:288-294` has no targets or days; engine view unprojected `beneficials.ts:250-276` |
| Suppression band with provisional tag and floor | no | no | no | floor `beneficials.ts:66`; band never shown from the engine |
| Stale scouting disables the release with a reason | no | no | no | no scouting age on the pest picker; generic code text `language.ts:377-392` |
| Target filter chip row | no | no | no | no filter in `pest-desk.tsx:718-790` |
| Batch release with per-field totals | partial | partial | no | generic plan tray `plan-tray.tsx:14-90`; no beneficial-specific rows |
| Duplicate / cap / cash refusals explained | partial | partial | no | engine codes `field-work.ts:1745-1757`, `beneficials.ts:156-171`; `DUPLICATE_RELEASE` text `language.ts:51` |
| Release history including expired rows | no | partial | no | no history table; records only `pest-desk.tsx:640-700` |
| Spray comparison | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1443` |
| Harvest result linked to the release | partial | partial | no | loss attribution `harvest-attribution.ts:178-260`; no release link |
| AI release call with rationale and later scouting | no | no | partial | tool trace only `decision-trace-panel.tsx:70-90`; `RunDetail.tsx:580` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- No coverage matrix. The planner lists a beneficial's own targets (`pest-desk.tsx:745-780`), but nothing joins them to the pests actually present in the chosen field, so "one release covers both" is never demonstrated against the player's field.
- The comparison drawer actively hides lacewing's advantage: `protectionCompare` is fed the single highest-efficacy beneficial for the selected pest profile (`pest-desk.tsx:1415-1424`), so lacewing loses to wasp on rootworm and to lady beetle on aphids even when it is the only option covering both.
- No per-field cap: the badge divides `releases.length` by `maxActivePerField` (`pest-desk.tsx:168-175,723-733`) while the engine counts active releases on the field (`beneficials.ts:156-158`).
- The release dialog is the generic schema form: no acres summary, no total sentence, no 35-day expiry, no cap meter and no "applies while the field still has them" note.
- Active releases cannot name both targets: the release state is five fields (`field-state.ts:288-294`) and the desk card prints a raw id as its target (`pest-desk.tsx:660-690`); the engine's per-release view with `targetPestIds` and `daysRemaining` (`beneficials.ts:250-276`) never reaches `protocol.ts`.
- No stale-scouting state: there is no scouted-day on the pressure record exposed to the picker, so the prompt's "scouting is stale" refusal cannot be shown; `INCOMPATIBLE_BENEFICIAL` and `NO_ACTIVE_CROP` fall back to code-to-words copy (`language.ts:377-392`).
- No target filter chips and no "which targets are present" list; the planner shows all four catalogued species on every field.
- No batch preview with per-field totals: the plan tray lists a chore label and call count only (`plan-tray.tsx:52-65`).
- No history table: expired releases leave no inspectable row in the desk, and the expiry alert at ≤3 days (`observe-alerts.ts:1132-1149`) is the only reminder.
- The lot picker lists unrelated inventory lots (`entity-options.ts:352-375`, `action-fields.ts:331`) rather than only `beneficial:lacewing`.
- The two-target framing is never withheld: all species appear from the start instead of appearing once both pests have been seen.
- No "strongest active release" indicator when releases overlap; the engine computes the strongest efficacy (`beneficials.ts:298-305`) but the UI shows none.

## Proposed UX

- **Coverage matrix card** in the Pest desk: rows for each catalogue beneficial, columns for the pests found on the selected field (`Soybean aphid`, `Corn rootworm`), a `✓` or `–` cell with a text label, and price/duration at the row end. Lacewing's row reads `✓ ✓` when both are present and the row is highlighted with a text note, not colour alone.
- **Target filter chips**: `All · Soybean aphid · Corn rootworm` above the picker; selecting one narrows the rows and keeps a `clear` chip.
- **Release dialog**: `Field 5 · corn · 40 ac` (read-only), `2,200¢/acre x 40 ac = 88,000¢` as a live sentence, `Covers: soybean aphid ✓ · corn rootworm ✓ · applies while the field still has them`, `1 of 6 releases used · next expires day 204`, `Expires day 219 (35 days)`, `0.3 efficacy · provisional estimate · some pressure may remain`, and an optional lot section only when a `beneficial:lacewing` lot exists.
- **Stale scouting banner**: `Scouting from day 188 (12 days old) - release needs a fresh scout` with a `Scout again` button that refreshes the target list.
- **Active-release card**: `Green lacewings · Field 5 · covers soybean aphid + corn rootworm · day 12 of 35 · 23 days left · suppression band (provisional) · Scout to check`, with an expiry chip in the last week.
- **History table**: species, field, released, expired, cost paid, observed pressure change, status; expired rows are greyed with `Release again`.
- **Batch dialog**: one row per field - field, acres, per-field total, cap count - with a running grand total and one submit; the receipt repeats each line before the grand total.
- **Empty state**: "No releases on this field. Lacewings cover soybean aphid and corn rootworm for 35 days."
- Primary flow: two-pest scouting card → coverage matrix with both checks → target filter → field → total, cap and expiry → confirm → receipt → active card → re-scout annotated with the release.

## Data and server needs

- Project per-field active releases with `targetPestIds`, `daysRemaining` and `suppression` (`beneficials.ts:250-276`), plus `fieldId`, into the Pest desk via `protocol.ts`.
- Publish the per-field active count and nearest expiry instead of a farm-wide release list (`beneficials.ts:63,156-158`).
- Expose the scouting day and the pest ids present per field so staleness and target coverage can be computed honestly; today `fieldPests` carries profiles but no scouted day (`observation.ts:3582-3620`, `protocol.ts:3114-3130`).
- Publish the provisional band and provenance id on the catalogue profile (`beneficials.ts:227-237`).
- Include acres on field options and refuse a field whose acreage is unknown, rather than defaulting to 0 (`entity-choices.ts:58`).
- Filter `lotId` options to beneficial product lots, or hide the picker when none exist (`entity-options.ts:352-375`).
- Add batch plan entries for releases with per-field cost so the tray can total them (`plan.ts`, `plan-tray.tsx:14-90`).
- AI cockpit: per-call results (cost, targets covered, suppression) in the decision trace, and a field pressure series so the later scouting result sits beside the release.

## Accessibility

- The coverage matrix is a real table with column headers (`Soybean aphid`, `Corn rootworm`), row headers (species) and text check marks, keyboard navigable.
- Prices always carry units, and per-acre and total are shown together; tabular figures for money and days.
- Target pests use full names at AA contrast; the chip text is the carrier, never the chip colour.
- The countdown is a date and days remaining, not only an animated ring.
- Reduced motion disables the badge pulse and any pressure-bar tween; the matrix checks appear instantly.
- Escape closes the planner and batch dialogs with a discard guard; focus returns to the scouting card.
- At 360 px the matrix becomes labelled rows and the release card stacks without horizontal overflow; chips and the Release button keep 44 px targets; axe clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student can scout a field and read a pest list with severity.
- **Likely misconception:** one beneficial per pest. Lacewing covers soybean aphid and corn rootworm in one 35-day release, so the matrix must show two checks when both are present and say so in words.
- **First success:** scout a field with both pests, release lacewing once, and see both target chips on the active card.
- **Teaching order:** scouting both pests, the coverage matrix, the 2,200¢/acre total, then the 35-day window and the cap.
- **Safe practice:** the two-target framing appears only after both pests have been seen, keeping the first release simple, and the plan tray can cancel before submit.

## Usability risks

- **Releasing on a field where the targets are stale** - prevention: the picker marks the scouting date and disables lacewing with "scouting is stale" and a Scout again button; recovery: a fresh report re-enables it.
- **Missing the cap or a duplicate** - prevention: the per-field cap meter and existing releases show before confirm; recovery: the error lists the releases and the nearest expiry with no charge.
- **Assuming both targets are always covered** - prevention: the dialog says coverage applies to targets the field still has; recovery: the active card shows both chips and the suppression band.
- **The two-target claim read as a guarantee** - prevention: the band is labelled provisional and the floor explained; recovery: post-release scouting annotates the result beside the release.
- **A missing acres value read as zero** - prevention: the dialog says "acres not available" and blocks Release; recovery: the field detail holds the acreage.
- **Unrelated inventory lots in the lot picker** - prevention: show the picker only for beneficial lots; recovery: a rejection names the product the lot must hold.

## Emotional experience and pacing

- **Before:** the puzzle of two problems in one field, framed as a chance to be clever.
- **During:** the satisfaction of one choice covering both, with the matrix doing the explaining.
- **After:** patience - 35 days is long enough to doubt, so an expiry chip and a re-scout reminder matter.
- **Peak and ending:** the first scouting after release with both pressures down is the peak; the expiry decision (re-release or rotate) is the ending. Remove hype - the provisional band sets the expectation.

## Juice and feedback moments

- **Coverage matrix reveal** (level 1): two check marks appear on the lacewing row in a 40 ms stagger when both pests are present; reduced motion: instant checks; sound: none.
- **Release confirm** (level 2): the active card slides in with the 35-day countdown and both target chips; reduced motion: instant card; sound: none.
- **Post-release scouting** (level 2): both pest bars update beside the release that was active, each labelled with the observed change; reduced motion: instant bars; sound: none.

## Open questions

- Does the two-target message land better as a matrix or as a sentence?
- Do students scout again before expiry, or forget the release entirely?
- Is a 0.3 provisional efficacy discouraging enough that students never choose lacewing?

## Acceptance criteria

- [ ] A student can identify which two pests lacewing covers and whether both are present in the field.
- [ ] The total cost is shown before confirmation with the per-acre basis, for a single release and per field in a batch.
- [ ] Active releases list both targets, days remaining and suppression.
- [ ] The cap and duplicate rules are explained, non-destructive, and the cap is counted per field.
- [ ] Expiry is visible as an exact date, expired releases stay in history, and the suppression band is labelled provisional with its floor explained.
- [ ] The comparison with a spray covers cost, duration and target breadth.
- [ ] The post-release scouting result is linked to the release in the journal.
- [ ] The dialog names both targets and marks which are actually present before confirmation.
- [ ] A stale scouting report disables the release with a visible reason and a scout action.
- [ ] At 360 px the coverage matrix and dialogs do not overflow horizontally, and axe is clean with the dialog open.
- [ ] A test fails if lacewing is ever described as guaranteeing both targets when one is absent.

## Core dependencies (out of scope)

- Suppression math, pest-pressure modelling and harvest settlement live in the core; the UI presents the provisional efficacy band and observed outcomes.
- Beneficial product rows do not exist in the catalog, so purchasing is cash-only; a lot picker should appear only if real lots exist.
