# Roller - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-21-roller.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the roller already satisfies the honest-roller rule (no calibration or speed control is drawn anywhere, because the calibration board only lists engine-reported kinds), and the engine models a five-day post-sowing window, a wet-ground cap and a single-use establishment leg (`crop-operations.ts:2166-2275`; `timing-curves.ts:1153`), but the dashboard shows almost none of it: the `roll` action's prose is the only mention of the window (`action-catalog.ts:190-201`), and there is no crust card, no window indicator and no before/after emergence forecast, so the player rolls blind and only learns the outcome from an inbox notice after it settles (`crop-operations.ts:2276-2310`). The stand card shows crust loss after the fact (`field-stand-card.tsx:426-622`), not the decision.

## What the prompt asks for

- Make crusting and emergence a visible problem the roller can fix.
- Teach the timing window: rolling too early or too late is not the same as rolling in the window.
- Make the pass's before/after emergence risk clear and attributable.
- Keep the roller's wear, service, breakdown, repair and lay-up on the same asset page.
- Be honest about what a roller is not: no fake calibration, no invented settings.
- Trace every pass to the crop outcome.
- Guided Farm: a "Crust forming" card after planting when the crust index rises, a Rolling Planner with a window indicator, and a before/after emergence card.
- Manual: the roller in the roster, a `roll` form with field, tractor and operator, repair and lay-up forms, and a field surface panel.
- AI cockpit: a rolling job view with the crust index at decision time, the window, acres, fuel and the resulting stand forecast.
- Failure recovery: underpowered tractor, untrafficable field, missing operator, grounded roller, and a retry without double-rolled acres or duplicate crust change.
- Accessibility: a fully operable planner, window words and icons (not colour alone), reduced motion, units, a text summary for the emergence strip, and a window announcement ("in window", "too early", "too late").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Roller purchasable with real prices, width and power | partial | partial | no | Catalog row: 75 hp, 6.1 m, capability `roll` (`equipment.json:554-581`); dealer list and buy buttons (`shop-dialog.tsx:139-174`, `:543-573`) |
| `roll` action with field, machine and operator | yes | yes | no | `roll` action labelled "Roll a field", with a description that states the post-sowing window rule (`action-catalog.ts:190-201`) |
| Window indicator (too early / in window / too late) | no | no | no | The five-day window is engine-side (`timing-curves.ts:1153`; `crop-operations.ts:2171-2182`); no `_astro` or `_elysia` source reads it (grep) |
| Crust index and its explanation | partial | no | no | Stand card shows crust loss, a high-crust badge and emergence versus target (`field-stand-card.tsx:489-539`); no "crust forming" card and no plain explanation of what crusting does |
| Before/after emergence forecast in the preview | no | no | no | The engine adjusts recovered emergence and yield potential (`crop-operations.ts:2218-2263`); the dialog preview is the engine dry run with no stand line (`action-dialog.tsx:506-588`) |
| Wet-ground effect explained | partial | partial | no | Soil-water gauge and trafficability on the environment board (`field-desk.tsx:1233-1256`, `:1296-1300`); engine caps the surface when saturation > 0.85 (`crop-operations.ts:2172`, `:2191-2192`); no warning on the roll form |
| Out-of-window result honestly labelled | partial | partial | no | Engine posts `ROLL_WINDOW_CLOSED` or `ROLL_PRE_PLANT` as a notice with the window bounds and enabling tool (`crop-operations.ts:2276-2310`); the inbox shows notices but the form never warned first |
| No fake calibration or invented settings | yes | yes | yes | No roller-specific calibration appears; the machinery desk shows only engine-reported calibration kinds (`equipment-desk.tsx:1656-1748`; `machine-dossier.ts:783-858`) - the honest-roller rule is met |
| Owned units listed rather than duplicated | partial | partial | no | Dealer rows are the catalog (`shop-dialog.tsx:139-174`); the compare sheet is per machine (`:447-575`); owned machines are listed separately in the machinery desk (`equipment-desk.tsx:1282-1314`) |
| Wear, service, repair, lay-up | partial | partial | no | Dossier, service marker, repair quote, resume plan and auction (`equipment-desk.tsx:1420-1970`, `:1990-2031`; `machine-dossier.ts:1365-1401`) |
| Rolling log with window status | no | no | no | Work orders listed generically (`work-orders-desk.tsx:226-320`); no rolling history |
| Retry guard (no double-roll or double-charge) | no | partial | no | Engine settles once per order and stamps the roll day (`crop-operations.ts:2265-2269`); the plan tray has no retry state (`plan-tray.tsx:36-127`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The window is invisible. The engine earns the +2.5% leg only inside `ROLL_WINDOW_DAYS = 5` after planting and caps the surface when too wet (`crop-operations.ts:2166-2192`; `timing-curves.ts:1153`), but the roll form shows only field, machine and operator (`action-catalog.ts:190-201`).
- No crust card. The stand card already displays crust loss and emergence (`field-stand-card.tsx:489-539`), yet there is no "Crust forming - roll in the next 2 days" prompt and no one-line explanation of what a crust does to seedlings.
- The out-of-window pass is only honestly labelled after it runs, as an inbox notice (`crop-operations.ts:2276-2310`). The player gets no pre-commit "minimal benefit" verdict - even though the action description already states the rule (`action-catalog.ts:194-195`).
- No emergence before/after in the preview. The engine already computes recovered emerged plants and yield potential change (`crop-operations.ts:2218-2263`); the preview shows cost and changed sections only (`action-dialog.tsx:506-588`).
- Wet ground is not called out on the roll form, although saturation is a real cap (`crop-operations.ts:2172`, `:2191-2192`) and the environment board carries the moisture gauge (`field-desk.tsx:1233-1256`).
- The single-use rule is invisible: a second roll in the same stand does not earn the leg (`crop-operations.ts:2183-2190`), but nothing on the form says "already rolled this stand".
- Field options have no reason on disabled rows (`entity-options.ts:141-157`, `:171-196`), so a wrong-stage or untrafficable field is refused after submit.
- No rolling log with the window status, so a mistimed pass cannot be reviewed and avoided next time.
- No owned-unit treatment in the shop card: the dealer list is the catalog and owned machines appear only in the machinery desk (`shop-dialog.tsx:139-174`; `equipment-desk.tsx:1282-1314`).
- The machinery desk is a deep single page (`equipment-desk.tsx:1420-2031`), which is heavy for a small implement with a single effect.
- (new) The stand card's "High crust loss" badge is a UI-side threshold at 20% (`field-stand-card.tsx:452-453,489-499`), not an engine-published band, so the player sees a judgement the engine never made.
- (new) The roll engine's yield-potential change is applied as x1.025 or x0.97 (`crop-operations.ts:2258-2263`) but no surface ever states that the wet or out-of-window pass can cost 3% instead of gaining 2.5%.

## Proposed UX

- **Crust forming card (Guided Farm, field-scoped)**: after planting, when crust loss rises: "Surface crusting - emergence at risk" with a window chip "Roll in the next 2 days" and one verb `Roll`.
- **Rolling Planner sheet**: field header with crop, stage, acres, emerged vs target plants, crust index, moisture and trafficability; roller row with hp and width; a window indicator drawn as a short band with today marked and the words `too early` / `in window` / `too late`.
- **Crust card**: a simple index plus one plain line ("A hard crust traps seedlings - rolling breaks it"), never a score alone.
- **Before/after emergence strip**: two small bars (forecast emerge vs target) with a text summary ("forecast stand 86% of target after this pass").
- **Deal block before Roll**: acres, hours, litres, dollars, expected crust relief, emergence gain (labelled forecast), and the window verdict in the same block.
- **Out-of-window note**: "Little benefit - outside the crusting window" shown before confirm, with the window bounds; the pass can still run, and the receipt repeats it.
- **Wet-ground note**: "Soil is wet - rolling now may cap the surface instead of breaking it" with the moisture value.
- **Already-rolled note**: "This stand was rolled on day N - a second pass only settles residue".
- **Wrong crop or stage**: the field row is disabled with its reason ("no crust", "wrong stage", "not trafficable").
- **Receipt stage**: seal, settled acres, fuel, hours, cost, window status and the new emergence forecast, with `Done`.
- **Roller asset section**: condition ring, hours, service due, attached tractor with hp check, repair and lay-up; no settings section at all, with a line "The roller has no live settings - it only firms the surface".
- **Shop card**: if a roller is already owned, the dealer row says "You own 1 (M-7)" and offers `Name a second unit` rather than a silent duplicate.
- **Rolling log**: per field, with day, window status, moisture, acres, fuel and stand outcome.
- Primary flow: planting -> crust rises -> Crust card -> planner -> window check -> preview -> Roll -> receipt -> stand check.

## Data and server needs

- Project the roll window (open day range, days left, in-window boolean), the stand's planting day, the last roll day and the single-use state into `TurnContext.fields`.
- Publish the crust index (rain 48 h, loss pct) and the engine's emergence recovery forecast in a typed roll preview payload, with the forecast clearly labelled.
- Add a moisture/trafficability verdict to the roll dry run, using the same saturation source the engine reads.
- Return the out-of-window and too-wet cases as structured dry-run data (code, window bounds, benefit note), not only as a post-settlement notice.
- Disable field rows with a reason rather than accepting and rejecting.
- Project a roll history slice (field, day, window status, moisture, acres, fuel, stand outcome) for the log.
- Owned-unit count per equipment id for the shop card, if the dealer view is to name it.

## Accessibility

- The window indicator uses words and an icon, announcing "in window", "too early" or "too late" as text; colour is never the only carrier.
- The emergence strip has a text summary; the crust index is explained in plain language.
- The planner is fully keyboard operable and the primary Roll action follows the preview in DOM order.
- Reduced motion removes field-map animation; the final values remain.
- Units shown (ac, h, L, hp, m); "Roll" matches its visible label.
- At 360 px the window chip, emergence strip and preview stack without horizontal overflow; targets are 44 px; axe is clean with the planner open.

## Player mental model and learnability

- **Prerequisites:** the student has planted a field and knows seedlings must break through the surface.
- **Likely misconception:** any roll helps, or more rolling is better. The window matters more than the pass, and a repeat pass earns nothing new - the planner must say both.
- **First success:** roll a crusted field inside the window and watch the emergence forecast improve.
- **Teaching order:** what crusting does -> the window -> the before/after emergence strip -> speed/ballast only if the engine ever models it.
- **Safe practice:** a refused pass does not double-roll or double-charge, and an out-of-window pass is labelled low-benefit before it runs.

## Usability risks

- **Rolling outside the window** - prevention: the indicator says too early / in window / too late before confirm; recovery: the receipt and log label the pass "little benefit".
- **Rolling the wrong crop or stage** - prevention: the field row is disabled with a reason; recovery: the field card explains why.
- **Looking for a calibration control that does nothing** - prevention: none is drawn, and the asset section says the roller has no live settings; recovery: the note explains what the roller actually does.
- **Expecting a guaranteed stand gain** - prevention: the emergence strip is labelled a forecast; recovery: the stand check after emergence shows the result.
- **A missing crust reading read as no crusting** - prevention: an unmeasured field shows "crust not measured", not a 0 index; recovery: the field panel offers a scouting check.
- **A low-benefit pass feeling like a success** - prevention: the out-of-window result is labelled on the receipt; recovery: the log records the window status.

## Emotional experience and pacing

- **Before:** concern - the surface is crusting and the seedlings are trapped.
- **During:** a quick, careful, well-timed action.
- **After:** quiet satisfaction as the forecast improves; a fair shrug when the window was missed.
- **Peak and ending:** the emergence forecast rising is the peak; the stand check is the ending. Remove the regret of a mistimed pass.

## Juice and feedback moments

- **Crust relieved** (level 2): the crust index falls and the emergence bars widen; reduced motion: final bars; sound: roller hum, opt-in.
- **Window indicator** (level 1): the band marker moves from amber to green with the word changing; reduced motion: text only; sound: none.
- **Out-of-window result** (level 1): a low-benefit note is recorded on the receipt and in the log; reduced motion: same; sound: none.
- **Second unit owned** (level 1): the shop card lists owned units rather than duplicating a row; reduced motion: same; sound: none.

## Open questions

- Is the crusting window observable from the field card, or does the student need a tooltip to know when to roll?
- Should an out-of-window pass ever be blocked, or is honest labelling enough?
- Does owning a second roller ever matter, or is one enough?

## Acceptance criteria

- [ ] A student can roll a crusted field and see the emergence benefit without reading JSON or a tool name.
- [ ] The window (too early / in window / too late) is visible before confirming.
- [ ] An out-of-window pass is honestly labelled as low-benefit.
- [ ] No fake calibration control is shown for the roller.
- [ ] Fuel, hours, condition and cash each change exactly once per pass.
- [ ] The rolling log records the window and the result.
- [ ] Retrying a rejected pass does not double-charge or double-roll.
- [ ] No raw tool name, JSON or id appears, and no calibration or setting control is rendered when the engine has no consumer for it.
- [ ] The window status is visible before Roll, and an out-of-window pass is labelled on the receipt and in the log.
- [ ] An unmeasured crust index shows "not measured", not zero.
- [ ] The deal (acres, hours, litres, dollars, emergence gain) is visible before Roll, and the receipt keeps the settled result.
- [ ] At 360 px the planner has no horizontal overflow, axe is clean, and a test names the honest-roller rule (no fake setting).

## Core dependencies (out of scope)

- The exact crusting, emergence and stand math, fuel burn and crop response are engine-owned.
- Working width and tractor requirement come from the catalog.
- Any roller-specific setting (ballast, speed) should appear only if the engine models it.
- Repair quotes, downtime and auction economics are engine numbers.
