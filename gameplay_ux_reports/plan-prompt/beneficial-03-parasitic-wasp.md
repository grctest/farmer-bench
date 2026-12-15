# Parasitic wasp release - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/beneficial-03-parasitic-wasp.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the wasp is catalogued at 2,600¢/acre, 25 days and 0.4 efficacy targeting corn rootworm, the planner prints those numbers and the crop gate refuses incompatible fields, and a wasp-versus-lacewing note already exists; but the field picker offers every field with no eligibility explanation, the comparison is a prose note rather than a strip with cost, duration and band, the short 25-day window has no warning at release, expired releases have no "Release again" row, and the active release card cannot show "18 of 25 days left".

## What the prompt asks for

- The wasp presented honestly: corn rootworm only, 2,600¢/acre, 25 days, provisional 0.4 efficacy (highest of the beneficials).
- The specialist trade-off made clear: highest efficacy and price, narrowest target and shortest window, so timing matters more than with lacewing.
- Guidance to corn fields with rootworm pressure and refusal of mismatched fields with a reason instead of a silent failure.
- A visible 25-day countdown, suppression band, expiry and six-release cap.
- A cost preview compared with lacewing (broader, cheaper, longer, lower efficacy) and with a soil or foliar spray.
- The release connected to scouting and harvest quality so the investment can be judged.
- A "Rootworm in Field 2" card; a planner that explains why the wasp is recommended when rootworm pressure is heavy and only corn is affected; a countdown card with an expiry reminder.
- A staged dialog: corn field picker showing rootworm pressure or why it is not selectable, read-only acres, an optional lot only when a beneficial lot exists, the total stated ("2,600¢/acre x 30 ac = 78,000¢"), the cap meter and exact expiry beside it, and the short window as a warning line, not fine print.
- A specialist comparison strip: wasp versus lacewing versus a rootworm spray, with target chips, cost per acre, duration, efficacy band and a one-line "best when" hint.
- A release dialog with the corn summary, acres, per-acre price, total, cap, 25-day window with expiry and a short-window warning.
- An active card reading "Parasitic wasp - corn rootworm - 18 of 25 days left", a suppression band, a provisional tag and a scout action.
- A field eligibility list: corn fields with rootworm selectable, others showing "Wasp targets corn rootworm only".
- An empty state: "No wasps active. They last 25 days, so release close to when you scout rootworm."
- Before commitment: total, one-target coverage, the short window, cap count and the lacewing alternative cost. After: ledger line, active badge, journal entry and a planner note to scout before expiry.
- An expiry reminder with several days to spare offering "Scout now" or "Release again"; a wrong-target attempt that explains the mismatch and suggests lacewing if another covered pest is present.
- Rejected releases charge nothing and leave existing releases intact; the receipt lists species, field, target, total, expiry and release id, or "nothing charged".
- The deal line: "30 ac x 2,600¢ = 78,000¢ - corn rootworm only - expires day 209 (25 days)" beside "30 ac x 2,200¢ = 66,000¢ - two targets - 35 days".
- Unlock once corn rootworm is found; the first release guided, then timing against the short window and wasp-versus-lacewing budgeting.
- Failure paths: no rootworm, wrong crop, cap, duplicate, cash, expired - each naming the field and the next valid action.
- Accessibility: a real specialist table with text headers, full pest names, "provisional 0.4" with provenance, a countdown as date and days, consistent units, reduced motion, Escape with a discard guard, 360 px labelled rows, 44 px targets, axe clean.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wasp row with target, 2,600¢/acre, 25 d, 0.4 efficacy | partial | partial | no | planner `pest-desk.tsx:735-780`; profile `beneficials.ts:47-55`; catalogue `pest-plan.ts:840-877` |
| Specialist comparison strip with cost, duration, band | partial | no | no | prose note only `pest-plan.ts:940-967`, rendered `pest-desk.tsx:781-785` |
| Corn-only eligibility list with visible reasons | no | partial | no | crop gate in the tool `beneficials.ts:317-330`, `field-work.ts:1759-1768`; generic code copy `language.ts:377-392` |
| Short-window warning at release | no | no | no | no warning in the dialog; expiry alert only at ≤3 days `observe-alerts.ts:1132-1149` |
| Exact expiry date and days remaining before confirm | partial | partial | no | `untilDay` shown only after release `pest-desk.tsx:675-680`; no pre-commit date |
| Cap meter per field | partial | partial | no | farm-wide count `pest-desk.tsx:168-175,723-733`; engine per field `beneficials.ts:63,156-158` |
| Active card with days left and suppression | no | partial | no | release state is five fields `field-state.ts:288-294`; engine view unprojected `beneficials.ts:250-276` |
| Expired row with Release again | no | no | no | no history table in `pest-desk.tsx` |
| Duplicate same-day pre-check | no | partial | no | refused at the tool `field-work.ts:1745-1757`; text `language.ts:51` |
| Rejected release leaves cash and releases intact | yes | yes | no | engine returns the input state on refusal `releaseBeneficials` `beneficials.ts:133-171` |
| Spray comparison | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1443` |
| Harvest result linked to the release | partial | partial | no | `harvest-attribution.ts:178-260`; no release link |
| AI call paired with scouting evidence | no | no | partial | tool trace only `decision-trace-panel.tsx:70-90` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The comparison is a paragraph, not a strip: `beneficialComparison` emits one long `note` string (`pest-plan.ts:965`) and it is rendered as 11 px muted text (`pest-desk.tsx:781-785`), so cost, duration and band are not aligned or scannable.
- Field eligibility is invisible until refusal: the field picker lists all fields (`entity-options.ts:176`), and a non-corn or rootworm-free field fails inside `releaseBeneficials` with `INCOMPATIBLE_BENEFICIAL` or `NO_ACTIVE_CROP` (`beneficials.ts:145-151`), which `language.ts` renders as the generic "Incompatible beneficial."
- No short-window warning: the 25-day persistence appears as a plain "25 d" in the planner (`pest-desk.tsx:741-745`) and nowhere in the dialog; the prompt's central timing lesson has no UI.
- No expiry row and no re-release path: expired releases disappear from the desk; the ≤3-day alert (`observe-alerts.ts:1132-1149`) offers no UI action, only an `enablingTool` string.
- The cap meter is farm-wide, not per field (`pest-desk.tsx:168-175` versus `beneficials.ts:156-158`).
- Days remaining and suppression are engine-computed but not projected (`beneficials.ts:250-276`), so "18 of 25 days left" cannot be rendered.
- The planner is generic across species: it has no corn/rootworm logic and cannot say "recommended when rootworm pressure is heavy and only corn is affected".
- The lot picker offers unrelated lots (`entity-options.ts:352-375`), and missing acreage reads as 0 (`entity-choices.ts:58`).
- No spray comparison specific to rootworm in the release card; the drawer's compare picks the wasp for rootworm, which is correct, but there is no lacewing line beside it.
- No harvest link from the release record.
- The prompt's usability list repeats "missing the short window" twice; this report treats it once, as the short-window warning and reminder.

## Proposed UX

- **Specialist strip** in the planner, as a real table: rows `Parasitic wasp`, `Green lacewings`, `Rootworm spray`; columns Target chips · Cost/acre · Duration · Band · Best when. Wasp: `Corn rootworm · 2,600¢ · 25 d · 0.4 provisional · best when rootworm is heavy and only corn is affected`. Lacewing: `Aphid + rootworm · 2,200¢ · 35 d · 0.3 · best when two pests share the field`. Spray: cost, weeks, resistance note.
- **Field eligibility list**: corn fields with rootworm first and selectable with a pressure chip; other fields listed below, greyed, each with "Wasp targets corn rootworm only" and, when another covered pest is present, a `Try lacewings` link.
- **Release dialog**: `Field 2 · corn · 30 ac`, `2,600¢/acre x 30 ac = 78,000¢`, `Covers corn rootworm only`, `Expires day 209 (25 days) - release close to scouting`, `1 of 6 releases used`, `0.4 efficacy · provisional estimate · floor: some pressure may remain`, and a lacewing line `Lacewings: 66,000¢ · two targets · 35 days`.
- **Active card**: `Parasitic wasps · Field 2 · corn rootworm · 18 of 25 days left · provisional band · Scout now` with a `Release again` action after expiry.
- **Expiry reminder** with days to spare: `Wasps expire in 5 days - scout now or release again`, two buttons, no alarm styling.
- **Receipt**: `Parasitic wasps · Field 2 · corn rootworm · 78,000¢ charged · expires day 209 · release R-14` or `Nothing charged - no corn rootworm in this field`.
- **Empty state**: "No wasps active. They last 25 days, so release close to when you scout rootworm."
- Primary flow: rootworm scouting card → specialist strip → corn field → total, expiry and short-window warning → confirm → receipt → active card → scout inside the window → expiry decision.

## Data and server needs

- Project `activeBeneficialReleaseView` (`beneficials.ts:250-276`) per field with daysRemaining and suppression, and the per-field cap count.
- Publish the field's crop id, acreage and present pest ids to the release picker so eligibility is computed before submit, not only at the tool.
- Publish the wasp's provisional band and provenance id (`beneficials.ts:227-237`) on the catalogue profile.
- Expose a 7-day expiry window in alerts with an action id, not just the `enablingTool` string (`observe-alerts.ts:1132-1149`).
- Filter `lotId` to beneficial lots or hide it (`entity-options.ts:352-375`).
- Carry the release cost and expiry on the release record so the card and history can display them (`field-work.ts:1770-1795`).
- AI cockpit: per-call results and a field pressure series, so the later reading can be placed beside the release.

## Accessibility

- The specialist strip is a real table with `th` headers and a caption; target chips use full pest names.
- Efficacy is always "provisional 0.4" with a source line, never a bare number.
- The countdown is both an expiry date and days remaining, exposed as text for screen readers.
- Units are consistent (¢/acre and total ¢) and numbers use tabular figures.
- Reduced motion removes pulses and bar tweens.
- Escape closes the planner and release dialogs with a discard guard; focus returns to the scouting card.
- At 360 px the comparison strip becomes labelled rows and the release card stacks without horizontal overflow; the Release button and field picker keep 44 px targets; axe clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows corn can host rootworm and that corn is not the only crop on the farm.
- **Likely misconception:** all beneficials fit all fields. The wasp targets corn rootworm only, so the eligibility list must explain the corn-only rule rather than silently disabling options.
- **First success:** scout a corn field with rootworm, release wasps, and see the 25-day countdown with the highest efficacy band.
- **Teaching order:** rootworm scouting, the specialist trade-off versus lacewing, the 2,600¢/acre total, short-window timing, then the cap.
- **Safe practice:** the first release is guided after rootworm is found, with the lacewing comparison on the same screen and the plan tray able to cancel before submit.

## Usability risks

- **Releasing on the wrong crop or pest** - prevention: only corn fields with rootworm are selectable, others explained; recovery: the mismatch message suggests lacewing if another covered pest is present.
- **Missing the short window** - prevention: the expiry date and days remaining appear at release and in a reminder with days to spare; recovery: "Scout now" or "Release again" from the reminder.
- **Choosing on price alone** - prevention: the strip shows target chips, duration and band beside cost; recovery: the "best when" hint reframes the choice.
- **A non-corn field disabled with no reason** - prevention: the field list shows "Wasp targets corn rootworm only" beside each ineligible field; recovery: the message suggests lacewing when another covered pest is present.
- **The 0.4 band read as a settled result** - prevention: labelled provisional with provenance and the floor explained; recovery: the follow-up pressure reading in the history.

## Emotional experience and pacing

- **Before:** a serious problem - heavy rootworm in corn.
- **During:** precision - the specialist is expensive, so the choice should feel weighty but legible.
- **After:** vindication if the pressure drops within 25 days, or a lesson about timing honestly told.
- **Peak and ending:** the pressure reading inside the window is the peak; the expiry decision is the ending. Remove regret - the "best when" hint must be visible before the buy.

## Juice and feedback moments

- **Release confirm** (level 2): the active card shows "18 of 25 days left" counting down; reduced motion: date only; sound: none.
- **Specialist comparison** (level 1): the wasp, lacewing and spray rows align on cost, duration and band; reduced motion: the same table; sound: none.
- **Expiry warning** (level 1): a calm reminder with two actions; reduced motion: the same; sound: none.

## Open questions

- Is 25 days too short for a student to scout, see the result and decide?
- Does the wasp's higher efficacy justify the higher price in student perception?
- Would a "release close to scouting" hint be enough, or should the window start at the scouting date?

## Acceptance criteria

- [ ] A student can tell that the wasp targets only corn rootworm, lasts 25 days and costs 2,600¢/acre.
- [ ] Fields without rootworm are refused with a clear reason and a next action.
- [ ] Total cost and expiry date are shown before confirmation.
- [ ] Active releases show days remaining and suppression band.
- [ ] The comparison with lacewing teaches the specialist trade-off on one screen.
- [ ] Cap, duplicate and expiry paths are non-destructive and recoverable, and the cap is counted per field.
- [ ] The post-release scouting result is linked to the release.
- [ ] Corn fields without rootworm are shown as ineligible with a visible reason, never silently missing from the list.
- [ ] The efficacy band is labelled provisional with provenance, and the suppression floor is explained.
- [ ] A rejected release charges nothing and leaves the existing releases and cash unchanged.
- [ ] At 360 px the comparison strip and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results.
- Cash-only purchasing is a catalog limitation; show it honestly and add lot selection only when real beneficial lots exist.
