# Warm-winter vernalization failure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and unusually strong on the numbers. The Crop desk hosts a `WinterWheatCard` (`src/_astro/src/components/game/crop-desk.tsx:55,2054`) that reads vernalization fraction, hours, requirement, shortfall, basis, photoperiod factor, day length and harvest window from the field observation, renders a "Vernalization chilling" gauge, and prints "640.0 of 900.0 h chilling · 260.0 h short" with `not published` fallbacks wherever the engine withholds a value (`src/_astro/src/components/game/winter-wheat-card.tsx:122-201,237-328`). The glossary defines Vernalization in plain words (`src/_astro/src/game/glossary.ts:53-56`) and `growth-stage.ts:46` recognises jointing as a growing band. Gaps are in the decision layer: no satisfied flag as word + icon, no struck-through warm days with a reason, no dotted projection segment with a range, no locked-stage badge naming the 900-hour gate, no warm-winter alert with recovery verbs, no replant-vs-switch dialog with seed cost/window/outcome, and no harvest-preview haircut line. The only recovery verb is a generic "Replant this field" button that opens the plain plant form with a `field_id` (`src/_astro/src/components/game/field-stand-card.tsx:597-608`), and the card prints raw field ids and raw tool names ("get_field_status warns...", `enablingTool`) on a player surface (`winter-wheat-card.tsx:229,304,312,325-326`).

## What the prompt asks for

- A winter card showing accrued chilling hours, requirement, satisfied flag and skipped warm days before committing.
- The cold-band accrual rule explained: warm winter leaves the stand short even when GDD looks normal.
- A locked jointing/heading stage that names the requirement and hours remaining.
- A winter-survival haircut shown as its own line in the harvest preview, not only in a document.
- Replant or switch-to-spring recovery with seed cost, remaining season and an expected outcome labelled estimate.
- Chilling projection as an estimate with a range, or an honest unavailable state.
- A warm-winter alert with estimation range and recovery verbs.
- Pickers for field and seed with cost and window; switch list bounded to open spring windows.
- Work orders for replant/switch with crew, seed and window; automation may alert but never terminate a stand.
- Plain copy for vernalization and struck-through warm days; 360 px stacked dialog, 44 px buttons, axe clean.
- AI cockpit view of chilling, requirement, satisfied flag and development gate.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Accrued chilling, requirement, shortfall | partial | partial | partial | `src/_astro/src/components/game/winter-wheat-card.tsx:257-270` shows "X of Y h chilling · Z h short" and a gauge (`:243-253`). |
| Satisfied flag as word + icon | no | no | no | Gauge tone is success/warning (`:247-251`), but no "satisfied/not satisfied" text is rendered. |
| Skipped warm days with reason | no | no | no | No struck-through day marker exists; `winter-wheat-card.tsx:222-330` has no day list. |
| Cold-band rule explained | partial | partial | partial | Glossary Vernalization (`glossary.ts:53-56`) says missed chill stalls the crop; card has no one-line "only cold nights count". |
| Chilling projection with range | no | no | no | `winter-wheat-card.tsx:255-315` has no projection field; no `projection` symbol in the client. |
| Locked jointing/heading stage | no | no | no | Stage string is printed (`:231-235`); `src/_astro/src/game/growth-stage.ts:46` knows "jointing" but no lock badge exists. |
| Warm-winter alert with recovery verbs | no | no | no | No alert card in `winter-wheat-card.tsx`; `src/_astro/src/game/language.ts` has no warm-winter code. |
| Replant recovery | partial | partial | partial | Generic "Replant this field" opens the plant form (`field-stand-card.tsx:597-608`) with no cost/window/outcome preview. |
| Switch to a spring crop | no | no | no | No switch action or spring-window picker in `action-catalog.ts`. |
| Harvest preview with winter haircut | no | no | no | `winter-wheat-card.tsx:284-299` shows harvest window only; no yield/grade haircut line. |
| Horizon notice and tool tip | partial | partial | partial | Card prints horizon code and `enablingTool` verbatim (`winter-wheat-card.tsx:300-313`) — a raw tool name on a player surface. |
| Named field / seed pickers | no | partial | partial | `winter-wheat-card.tsx:229` prints field id in `font-mono`; `entity-choices.ts:39` could supply named fields but is unused here. |
| Unpublished values honest | partial | partial | partial | "not published" fallbacks (`winter-wheat-card.tsx:237-241,259-261,275-277,287-288,318-320`) — good precedent to extend. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **No projection, no warm-day accounting.** The card reads a shortfall but not a forecast trend; `winter-wheat-card.tsx:255-315` has no dotted projection segment or day list, so a warm winter cannot be watched as it happens.
- **No satisfied flag in words.** Tone-only success/warning (`winter-wheat-card.tsx:247-251`) violates "colour never the only carrier" for the concept the player most needs.
- **No locked stage.** The stage is a string (`:231-235`) and `growth-stage.ts:46` recognises jointing, but nothing says "Jointing locked: needs 900 chilling hours".
- **No recovery dialog.** The only verb is a generic replant (`:597-608` of `field-stand-card.tsx`); no seed picker with cost/window, no spring-crop list, no expected outcome range and no receipt.
- **No harvest haircut.** The card shows a harvest window and year offset (`:284-299`) but no yield/grade haircut line; the prompt's "not automatically a total loss but the haircut is real" is absent.
- **Raw tool names on player surface.** "get_field_status warns..." (`winter-wheat-card.tsx:304`) and `· next step ${row.enablingTool}` (`:325-326`) are tool names, not player language.
- **Raw field ids.** `winter-wheat-card.tsx:229` prints the id in `font-mono` rather than using a named picker.
- **No work orders or automation view.** Replant/switch are not work orders in `src/_astro/src/components/game/work-orders-desk.tsx:222-248`.
- **No season comparison.** `src/_astro/src/game/season-recap.ts:810-816` has no winter-chilling recap.

## Proposed UX

- **Keep the Winter wheat card on the Crop desk** (`crop-desk.tsx:2054`) and add: a satisfied flag as word + icon, a dotted projection segment labelled "estimated final chilling 720 h (range 640-820)" or `NotPublished` when absent, and a compact day strip with warm days struck through and "too warm to count" (`src/_astro/src/components/common/game-ui.tsx:209-219`).
- **Locked-stage badge.** On the stage ladder, replace a plain stage string with "Jointing locked · needs 900 h, 260 h short" when the requirement is unmet; reveal the reached badge when it flips. Keep the stage label from `growth-stage.ts:46`.
- **Warm-winter alert.** A calm card: "This winter is running 3 °C above normal. At this pace the requirement may not be met" with the projection range, a note "a cold spell may still change this" and two verbs — `Compare recovery` and `Wait`.
- **Recovery dialog.** Reuse the action dialog (`src/_astro/src/components/game/action-dialog.tsx:115,477-524`) with a field picker showing crop and chilling bank, a seed picker with cost and window, and a switch list bounded to spring crops whose window is open. Review shows seed cost, days left, expected outcome as a range and what waiting would do; Confirm ends in a receipt with old stand retired, new stand planted, seed cost, window remaining and new chilling clock (`action-dialog.tsx:1043-1129`).
- **Harvest preview.** Add an explicit "Winter-survival haircut" line to the harvest estimate and repeat the attribution in the final result recap.
- **Work orders and recap.** Replant and switch become work orders with crew, seed and last viable day in `work-orders-desk.tsx:222-248`; `season-recap.ts:810-816` gains a winter-chilling comparison across seasons.
- **Tool-name cleanup.** Replace `enablingTool` strings with catalogue action labels via `src/_astro/src/game/tool-labels.ts` and a picker; use `entity-choices.ts:39` for named fields so no id prints (`winter-wheat-card.tsx:229`).
- **Empty state:** "No winter crop planted. Winter crops need cold nights to head in spring."

## Data and server needs

- Project into the field observation: `satisfied` boolean, `skippedWarmDays` with dates and reason, `chillingProjection` with range and `basis: estimate`, `stageLocked` with requirement and hours remaining, `warmWinterTrendC`, `winterSurvivalHaircutPct` and `expectedOutcomeRange`. The card already reads hours/requirement/shortfall/basis (`winter-wheat-card.tsx:140-146`).
- Publish the haircut in the harvest preview through `src/_elysia/app/src/sessions/preview-details.ts:20-64` with seed redaction (`:8,30`).
- Keep `enablingTool` values as server hints, not player copy; resolve them to action labels in the client (`tool-labels.ts`).
- Supply spring-window availability and seed cost so the switch list can be bounded honestly; do not let the client guess an open window.
- Provide named field and seed options from `src/_astro/src/game/entity-choices.ts:39` and `entity-options.ts:171`.

## Accessibility

- Keyboard path: Crop desk → Winter card → meter → projection → recovery dialog → Confirm → harvest preview; focus the first picker and restore to the field card on close (`action-dialog.tsx:282-285`).
- Chilling uses `h` with tabular figures; satisfied flag is word + icon; the meter has a numeric readout, not only a bar; warm days have a text reason.
- Reduced motion: projection appears statically and flag flip is a text swap (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: recovery dialog stacks cost and window lines above the bar; buttons ≥44 px — current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the recovery dialog open; the meter's name is "640 of 900 chilling hours, not satisfied", matching visible text (today it is only a gauge label).
- Plain copy: Vernalization already exists (`glossary.ts:53-56`); add Chilling hour and Winter-survival haircut.

## Player mental model and learnability

- **Prerequisites:** some crops are planted in autumn and harvested in summer; winters vary.
- **Likely misconception:** a healthy green winter crop is on track. The chilling bank and locked stage show that looks are not development and warmth can be the enemy.
- **First success:** watching the count rise on a genuinely cold week and fall for skipped warm days, then seeing the projection move.
- **Teaching order:** cold nights count → requirement → satisfied flag → stage lock → projection → recovery.
- **Safe practice:** Practice mode with a guaranteed mild winter and a free switch, so the failure is seen once without ruin.
- **Withholding:** the requirement number appears only after the first winter crop is planted (`glossary.ts:53-56` teaches the word earlier).

## Usability risks

- **Warm weather read as good for the crop** - prevention: frame chilling as "cold needed" and strike warm days with a reason; recovery: warm-winter alert. Neither exists today (`winter-wheat-card.tsx:222-330`).
- **Projection read as certainty** - prevention: range plus "may still be met if a cold spell comes"; recovery: weekly update. No projection is shown now.
- **Failed winter hidden until harvest** - prevention: locked stage and alert well before the window closes; recovery: recovery verbs remain available.
- **Haircut missed at harvest** - prevention: own line in the harvest preview; recovery: summary attribution.
- **Switch made after window closed** - prevention: disable with "window closed on day 140" and keep Wait/Harvest enabled; recovery: journaled refusal.
- **Replant cost double-charged** - prevention: retire the old stand first and reconcile in the receipt; recovery: journal receipt.

## Emotional experience and pacing

- **Before:** confidence — the crop is in and green.
- **During:** creeping doubt as the bank stalls, then a decisive choice; the dialog stays calm (level 1).
- **After:** resolve — either "I cut my losses and it was right" or "I gambled on a cold snap and it paid".
- **Peak and ending:** the peak is the choice to switch or wait; the ending is the harvest line. Remove the feeling of a trap: the player must always have seen the bank and the verbs.
- Do not celebrate a failed winter; a clean recovery receipt is the payoff (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Chilling ticks up** (level 1): bank meter advances on a cold night; reduced motion: final count; sound: none.
- **Warm days skipped** (level 1): struck-through marker with "too warm to count"; reduced motion: static; sound: none.
- **Stage unlocks** (level 3, earned): locked badge becomes reached and the heading line lights; reduced motion: static swap; sound: soft thaw tone, opt-in.
- **Recovery confirm** (level 2): old stand card folds into new stand with cost settling; reduced motion: final state; sound: none.

## Open questions

- Does a warm-winter failure teach better in Practice mode or as a real risk in year two?
- Is "chilling hours" the right unit for students, or is a percent of requirement clearer?
- Should a projection be shown at all if it may raise false hope when no future-day verdict is published (`weather-strip.tsx:163-169`)?
- How do we avoid teaching "winter crops are a trap" when the failure is the lesson?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The winter card shows accrued chilling, requirement and satisfied flag before commitment.
- [ ] Warm days are visibly skipped with a reason and the count does not rise.
- [ ] A locked stage names the gate and hours remaining.
- [ ] The projection is a range or an honest unavailable state.
- [ ] The winter-survival haircut appears in the harvest preview and result.
- [ ] No raw field, seed or tool name appears; field and seed are pickers with cost and window.
- [ ] The recovery review shows cost, days left and expected outcome range before commit.
- [ ] The recovery ends in a receipt with the new chilling clock and retired stand.
- [ ] At 360 px the dialog stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the warm-day skip and asserts the chilling count does not rise.

## Core dependencies (out of scope)

- Chilling accrual from weather, the crop requirement and the vernalization gate are engine computation; the UI displays them.
- Whether the requirement actually blocks jointing/heading and whether the haircut reaches yield and grade are engine behaviour.
- The cold-band definition and per-cell temperature are engine/weather data; the UI shows what counted and what did not.
- Replant/switch costs, seed availability and settlement are engine systems; a switch action does not exist in the current tool contract and adding one is a core change.
