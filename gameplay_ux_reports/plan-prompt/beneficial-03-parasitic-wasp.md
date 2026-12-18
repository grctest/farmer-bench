# Parasitic wasp release - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/beneficial-03-parasitic-wasp.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the wasp is catalogued at 2,600¢/acre, 25 days and 0.4 efficacy targeting corn rootworm, the planner prints those numbers, the compare drawer offers it against a spray for rootworm, and the crop gate refuses incompatible fields at the tool; since the previous report the per-field active-release view has been projected into the protocol (`beneficials.ts:242-275` → `observe.ts:1290-1298` → `protocol.ts:3181-3190`), the planner now shows a per-species cap badge and a coverage marker on its target chips (`pest-desk.tsx:751-776`), the desk lists releases expiring within seven days (`pest-desk.tsx:704-721`), the release dialog gained Review and Receipt stages (`action-dialog.tsx:470-560`), and `INCOMPATIBLE_BENEFICIAL` now explains itself (`language.ts:650-651`). Still missing: the field picker offers every field with no eligibility explanation, the comparison is an 11 px prose note rather than a strip with cost, duration and band, the short 25-day window has no warning at release, expired releases have no `Release again` row, and the active card cannot show "18 of 25 days left". Newly found this run: the cap copy claims per-field scope while counting farm-wide, the 25-day window can be cut at day 365 without warning, and a beneficial lot is consumed in addition to the cash charge.

## What the prompt asks for

- The wasp presented honestly: corn rootworm only, 2,600¢/acre, 25 days, provisional 0.4 efficacy (the highest of the beneficials).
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
| Wasp row with target, 2,600¢/acre, 25 d, 0.4 efficacy | partial | partial | no | planner `pest-desk.tsx:739-758`; profile `beneficials.ts:38-45`; catalogue `pest-plan.ts:840-876` |
| Specialist comparison strip with cost, duration, band | partial | no | no | prose note only `pest-plan.ts:939-966`, rendered `pest-desk.tsx:785-789` |
| Corn-only eligibility list with visible reasons | no | partial | no | field options are ids `entity-options.ts:175-176`; crop gate `beneficials.ts:143-147,312-322`; copy `language.ts:650-651` |
| Short-window warning at release | no | no | no | planner "25 d" only `pest-desk.tsx:746-750`; no warning in the dialog |
| Exact expiry date and days remaining before confirm | partial | partial | no | expiry only on release cards after the fact `pest-desk.tsx:680-684`; no pre-commit date |
| Cap meter per field | partial | partial | no | farm-wide badges `pest-desk.tsx:648-657,724-737,751-757`; engine per field `beneficials.ts:148-154` |
| Active card with days left and suppression | no | partial | no | record `field-state.ts:282-289`; served view unrendered `protocol.ts:3181-3190` |
| Expired row with Release again | no | no | no | no history table in `pest-desk.tsx`; 7-day list `704-721` |
| Duplicate same-day pre-check | no | partial | no | tool refusal `field-work.ts:1745-1758`; copy `language.ts:56` |
| Rejected release leaves cash and releases intact | yes | yes | no | engine returns input state on refusal `beneficials.ts:136-174` |
| Spray comparison | partial | no | no | `protectionCompare` `pest-plan.ts:1378-1442`; wasp selected for rootworm `pest-desk.tsx:1425-1428` |
| Harvest result linked to the release | partial | partial | no | `harvest-attribution.ts:180-214`; no release link |
| AI call paired with scouting evidence | no | no | partial | tool names only `decision-trace-panel.tsx:86-103`; `RunDetail.tsx:88-92` |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The comparison is a paragraph, not a strip: `beneficialComparison` emits one long `note` string (`pest-plan.ts:964`) rendered as 11 px muted text (`pest-desk.tsx:785-789`), so cost, duration and band are not aligned or scannable. It is fixed to `parasitic_wasp` and `lacewing` (`pest-plan.ts:941-942`) and disappears if either profile is absent.
- Field eligibility is invisible until refusal: the field picker lists all fields as ids (`entity-options.ts:175-176`), and a non-corn or rootworm-free field fails inside `releaseBeneficials` with `INCOMPATIBLE_BENEFICIAL` or `NO_ACTIVE_CROP` (`beneficials.ts:143-147`). (fixed) The incompatibility copy is now specific - "That beneficial insect does not fit this field or the pests present. Scout first." (`language.ts:650-651`) - but it still arrives only after submit and suggests no lacewing alternative.
- No short-window warning: the 25-day persistence appears as a plain "25 d" in the planner (`pest-desk.tsx:746-750`) and nowhere in the dialog; the prompt's central timing lesson has no UI.
- No expiry row and no re-release path: expired releases have no status or `Release again` action in the desk; the seven-day list (`pest-desk.tsx:704-721`) names ids and days, and the engine alert (`observe-alerts.ts:1145-1163`) offers only an `enablingTool` string.
- The cap is farm-wide, not per field (`pest-desk.tsx:648-657` versus `beneficials.ts:148-154`), and (new) the "Cap reached for this field" copy is driven by the farm-wide per-species count (`pest-desk.tsx:751-757,777-781`; `pest-plan.ts:902-925`).
- Days remaining and suppression are engine-computed (`beneficials.ts:242-275`) and now served (`protocol.ts:3181-3190`) but not rendered (`pest-plan.ts:840-876` ignores `releases`), so "18 of 25 days left" cannot appear.
- The planner is generic across species: it has no corn/rootworm logic and cannot say "recommended when rootworm pressure is heavy and only corn is affected" (`pest-plan.ts:892-926`).
- The lot picker offers unrelated lots (`entity-options.ts:352-372`), missing acreage reads as 0 in the triage preview (`entity-choices.ts:59`), and (new) a matching beneficial lot is auto-consumed *in addition to* the cash charge when no lot is picked (`beneficials.ts:155-167,185-198`).
- No spray comparison specific to rootworm in the release card. The drawer's compare picks the wasp for rootworm, which is correct (`pest-desk.tsx:1425-1428`), but shows no lacewing line beside it.
- No harvest link from the release record (`field-state.ts:282-289`; `harvest-attribution.ts:10-12,180-214`).
- (new) The 25-day window can be silently truncated: `untilDay` is clamped to day 365 (`beneficials.ts:183`) and releases do not cross the year (`beneficials.ts:73-84`), so a late-season wasp release can last days rather than 25, with no warning and no expiry date on screen.
- (new) The "· released" coverage marker cannot light for a real release because a release record's targets are its species link, not pest ids (`pest-plan.ts:610-628,910-916`; `records.ts:170-186`).
- (new) The "Plan a release" rows are inert (`pest-desk.tsx:739-784`), and the release action sits under the `animals` verb in the catalog (`action-catalog.ts:1015-1025`).
- The prompt's usability list repeats "missing the short window" twice; this report treats it once, as the short-window warning and reminder.

## Proposed UX

- **Specialist strip** in the planner, as a real table: rows `Parasitic wasp`, `Green lacewings`, `Rootworm spray`; columns Target chips · Cost/acre · Duration · Band · Best when. Wasp: `Corn rootworm · 2,600¢ · 25 d · 0.4 provisional · best when rootworm is heavy and only corn is affected`. Lacewing: `Aphid + rootworm · 2,200¢ · 35 d · 0.3 · best when two pests share the field`. Spray: cost, weeks, resistance note.
- **Field eligibility list**: corn fields with rootworm first and selectable with a pressure chip; other fields listed below, greyed, each with "Wasp targets corn rootworm only" and, when another covered pest is present, a `Try lacewings` link.
- **Release dialog**: `Field 2 · corn · 30 ac`, `2,600¢/acre x 30 ac = 78,000¢`, `Covers corn rootworm only`, `Expires day 209 (25 days, or day 365 late-season) - release close to scouting`, `1 of 6 releases used`, `0.4 efficacy · provisional estimate · floor: some pressure may remain`, and a lacewing line `Lacewings: 66,000¢ · two targets · 35 days`.
- **Active card**: `Parasitic wasps · Field 2 · corn rootworm · 18 of 25 days left · suppression (provisional) · Scout now` with a `Release again` action after expiry.
- **Expiry reminder** with days to spare: `Wasps expire in 5 days - scout now or release again`, two buttons, no alarm styling.
- **Receipt**: `Parasitic wasps · Field 2 · corn rootworm · 78,000¢ charged · expires day 209 · release BEN-14` or `Nothing charged - no corn rootworm in this field`.
- **Empty state**: "No wasps active. They last 25 days, so release close to when you scout rootworm."
- Primary flow: rootworm scouting card → specialist strip → corn field → total, expiry and short-window warning → confirm → receipt → active card → scout inside the window → expiry decision.

## Data and server needs

- Render `desks.beneficials.releases` (`protocol.ts:3181-3190`) per field with daysRemaining and suppression, and the per-field cap count.
- Publish the field's crop id, acreage and present pest ids to the release picker so eligibility is computed before submit, not only at the tool (`protocol.ts:3621-3639`; `entity-options.ts:175-176`).
- Publish the wasp's provisional band and provenance id (`beneficials.ts:231-240`) on the catalogue profile (`observe.ts:363-374`).
- Expose a wider expiry window in alerts with an action id, not just the `enablingTool` string (`observe-alerts.ts:1145-1163`).
- Filter `lotId` to beneficial lots or hide it (`entity-options.ts:352-372`), and state whether the lot replaces or adds to cash.
- Carry the release cost, acres and expiry on the release record so the card and history can display them (`field-state.ts:282-289`; `field-work.ts:1771-1795` already returns them).
- AI cockpit: per-call results and a field pressure series, so the later reading can be placed beside the release.

## Accessibility

- The specialist strip should be a real table with `th` headers and a caption; target chips use full pest names. Today the chip text is a raw id (`pest-desk.tsx:759-776`).
- Efficacy is always "provisional 0.4" with a source line, never a bare number (`pest-desk.tsx:746-750` is the violation).
- The countdown is both an expiry date and days remaining, exposed as text for screen readers.
- Units are consistent (¢/acre and total ¢) and numbers use tabular figures; the Review details currently print `costCents` as a bare number (`outcome-banner.tsx:596-609`).
- Reduced motion removes pulses and bar tweens.
- Escape closes the planner and release dialogs with a discard guard (`action-dialog.tsx:262-271`); focus returns to the scouting card.
- At 360 px the comparison strip becomes labelled rows and the release card stacks without horizontal overflow; the Release button and field picker keep 44 px targets; axe clean with the dialog open. This was not runtime-verified in this audit.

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
- **A late-season release that quietly lasts days, not 25** - prevention: the dialog shows the actual expiry date and flags the year-end cut; recovery: the history row shows the real window.
- **Paying cash and losing a lot** - prevention: the lot section says what will be consumed; recovery: the receipt itemises both.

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
- [ ] Fields without rootworm are refused with a clear reason and a next action, before submit.
- [ ] Total cost and expiry date are shown before confirmation.
- [ ] Active releases show days remaining and suppression band, read from the served per-field view.
- [ ] The comparison with lacewing teaches the specialist trade-off on one screen.
- [ ] Cap, duplicate and expiry paths are non-destructive and recoverable, and the cap is counted per field.
- [ ] The post-release scouting result is linked to the release.
- [ ] Corn fields without rootworm are shown as ineligible with a visible reason, never silently missing from the list.
- [ ] The efficacy band is labelled provisional with provenance, and the suppression floor is explained.
- [ ] A rejected release charges nothing and leaves the existing releases and cash unchanged.
- [ ] A late-season release shows its real expiry and never advertises 25 days it cannot deliver.
- [ ] At 360 px the comparison strip and dialogs do not overflow horizontally, and axe is clean with the dialog open.

## Core dependencies (out of scope)

- Suppression, pest pressure and harvest settlement are core-owned; the UI displays the provisional band and observed results.
- Cash-based purchasing is a catalog limitation; show it honestly and add lot selection only for real beneficial lots.
