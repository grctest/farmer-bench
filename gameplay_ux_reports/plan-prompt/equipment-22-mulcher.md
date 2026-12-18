# Mulcher - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-22-mulcher.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a significant new finding: the guided action catalog has **no `mulch` and no `terminate_cover` verb at all** (`action-catalog.ts:157-1603`), so the two operations the prompt says must stay distinct are not offered as guided chores. The frontend does read the cover-mix stand, biomass, service credit and termination window (`field-ops-plan.ts:178-218`, `field-pass-planner.tsx:175-201`) and the engine does publish a real mulcher calibration debit (`calibration.ts:51,72,90,151-153`), but the "Cover Termination Planner" with a mulch/terminate toggle, N credit and residue preview does not exist.

## What the prompt asks for

- Guided Farm: a "Terminate cover" card when the cover is mature, a Cover Termination Planner with biomass N and residue preview, a mulch-order tip and a next-crop benefit card.
- Manual: the mulcher in the machinery roster; distinct `mulch` and `terminate_cover` work-order forms; calibration; repair and lay-up; the cover-crop panel.
- AI cockpit: a termination job view with timing, biomass N booked, residue and the following crop's establishment bonus.
- Operation toggle (Mulch residue / Terminate cover) as the first control, driving which fields and preview lines appear; depth bounded in/cm with a default; field and operator pickers; calibration read-only only when the engine has no consumer.
- Pre-commit preview: biomass N credit, residue cover, establishment bonus (or the wrong-order note), fuel, hours, cost and trafficability warning.
- Post-commit: cover ends, N credit posts to the field nutrient panel, residue meter rises, next planting card shows the bonus or its absence.
- Wrong order copy "No establishment bonus - residue came too late" and immature-cover copy "Biomass still building - terminating now gives little N".
- Wear, service, breakdown, repair and lay-up in the same asset page; a persisted termination log.
- Retry safety: no double-termination, double N credit or double fuel.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: new/used/lease, 75 hp, 4.6 m, 8 ac/h, 0-day lead | partial | yes | no | `shop-dialog.tsx:139-179`; `equipment.json:582-607` catalog row |
| Guided "Terminate cover" / "Mulch" chores | no | partial | no | No verbs in `action-catalog.ts:157-1603`; only generic `start_work_order` |
| Cover panel with biomass / N / termination window | partial | partial | no | `game/field-ops-plan.ts:190-218` `coverMixCredit`; `components/game/field-pass-planner.tsx:175-201` |
| Operation toggle Mulch vs Terminate cover | no | partial | no | Generic `operation` field lives in "More arguments" (`action-dialog.tsx:675-692`) |
| Depth bounded in/cm + field/operator pickers | no | partial | no | `game/action-fields.ts:105-110` unit patterns; generic form only |
| Establishment-bonus / order-effect preview | no | no | no | Engine `engine/yield.ts:496,513` `MULCH_BONUS_LEG`; no UI projection |
| Biomass N credit + residue before commit | no | no | no | `coverMixCredit` has `serviceCreditCents`, no N/residue fields |
| Calibration status with live consequence | partial | yes | no | `machine-dossier.ts:68-81,1656-1748`; `calibration.ts:151-153` real 5% loss |
| Repair / lay-up / winter on asset page | yes | yes | no | `equipment-desk.tsx:1077-1119,1750-1783`; `machine-care-wizard.tsx:14-54` |
| Shop compare with mechanical weeder | partial | partial | no | `shop-dialog.tsx:139-179`; no weeder comparison text |
| Termination log inspectable | partial | partial | partial | `components/game/journal-panel.tsx`; no operation-specific log |
| No raw ids on cover surface | partial | partial | partial | `field-pass-planner.tsx:179` raw field id; `machine-care-wizard.tsx:116` raw machine id |
| AI trace of timing / N / bonus | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` tool-call labels only |

## Gaps

- There is no guided entry point. `action-catalog.ts:157-1603` defines stone-pick, weed, mow-forage, rake-forage, bale-forage and lime, but not `mulch` or `terminate_cover`; a student cannot reach either operation from the guided action dock without editing raw arguments.
- The cover-mix row (`field-pass-planner.tsx:175-201`) shows biomass, a service credit and a termination window, but has no "Plan termination" button and never names biomass N, residue or the establishment bonus. It is a readout, not a planner.
- The two operations are indistinguishable in the generic form: `operation` is a generic argument under "More arguments" (`action-dialog.tsx:675-692`), so a rejection or receipt cannot say which one ran.
- The engine's order effect exists (`engine/yield.ts:496,513` `mulchBeforeTill` +2.5%) but is not projected anywhere in the frontend; the "mulch before tillage" tip and the "No establishment bonus - residue came too late" copy are absent.
- Calibration is not a read-only stub: `calibration.ts:151-153` defines `MULCHER_MAX_RESIDUE_LOSS_PCT = 5`, yet the asset page shows only a generic interval/overdue row (`equipment-desk.tsx:1656-1748`) with no residue-loss consequence tied to the next pass.
- Disabled-field and immature-cover reasons are absent: `stoneSurvey`/`weedPassPlan` have explicit verdicts and headlines (`field-ops-plan.ts:36-80,105-176`), but `coverMixCredit` has no verdict or refusal.
- Raw field id in `field-pass-planner.tsx:179` and raw machine ids in `machine-care-wizard.tsx:116` and `machine-plan.ts:49` remain on player surfaces.

## Proposed UX

- **Guided verbs first:** add `mulch` and `terminate-cover` intents to `action-catalog.ts:157-1603` using `start_work_order` with `fixedArgs.operation = 'mulch' | 'terminate_cover'`, `extraInputs: ['machine_id','operator','depthCm']`. This is a frontend catalog addition, not an engine change.
- **Cover Termination Planner:** reuse `FieldPassPlanner` (`field-pass-planner.tsx:203-230`) and give the cover row a first-control toggle `Mulch residue` / `Terminate cover`; field picker shows species, biomass, days to planting, trafficability and a verdict ("terminate now" / "wait for biomass"). Depth is a bounded in/cm stepper with a default (`action-fields.ts:14-31`).
- **Preview block:** show acres, biomass N credit, residue cover, establishment bonus *or* "No establishment bonus - residue came too late", litres, hours and dollars, with the bonus marked estimate. An immature cover shows "Biomass still building - terminating now gives little N" with a wait option.
- **Receipt:** the action dialog already has a receipt stage (`action-dialog.tsx:1043-1134`); make the mulcher receipt name the settled operation, acres, N booked, residue and whether the bonus applied, with "Plan planting" and "Done" as next steps.
- **Order tip + next-crop card:** a small tip in the planner ("Mulch before tillage earns a +2.5% establishment leg") and a next-crop card in the crop desk reading the engine's actual bonus when projected.
- **Manual / AI cockpit:** Manual keeps both operations as distinct schema forms with bound depth and labelled operation; the AI cockpit shows timing and N booked as level-0 tool chips (`decision-trace-panel.tsx`).

## Data and server needs

- Project the engine's biomass-N credit, residue cover and the `mulchBeforeTill` establishment bonus into the field observation; `coverMixCredit` (`field-ops-plan.ts:190-218`) currently carries only `forageKgHa`, `serviceCreditCents`, `stage` and a window.
- Project a cover verdict/refusal (immature, not trafficable, no cover) so disabled fields can keep a visible reason.
- Project the mulcher's calibration consequence for the next pass: the engine already computes up to 5% residue-incorporation loss (`calibration.ts:151-153`) but `CalibrationRow` (`machine-dossier.ts:68-81`) exposes only interval/due/overdue.
- Working width, tractor requirement, operations and 0-day lead are catalog facts (`equipment.json:582-607`) already published via `DealerMachineView` (`protocol.ts:3370-3389`).
- Repair quotes, downtime and auction economics stay engine-owned.

## Accessibility

- Keyboard: toggle and field picker operable; preview precedes the primary action; focus is trapped and restored (`action-dialog.tsx:166`, `hooks/use-focus-trap.ts:7`).
- N and residue shown as numbers plus a bar, never colour alone; `<meter aria-valuetext>` pattern at `field-pass-planner.tsx:38-50`.
- Units shown (ac, ac/h, kg N, %, h, L, hp, m); money with separators and tabular figures.
- The two operations announced distinctly with names matching visible toggle labels; "Mulch residue" / "Terminate cover" not aliases.
- 360 px: toggle, field picker and preview stack with no horizontal overflow, 44 px targets, axe clean with the planner open.
- Reduced motion removes residue animation; meaning stays in text (`styles/global.css:216-217,263`).

## Player mental model and learnability

- **Prerequisites:** the student has a cover crop growing and knows it will be ended before the next cash crop.
- **Likely misconception:** mulch and terminate are the same action, or order does not matter. `mulch` manages residue, `terminate_cover` ends the cover, and mulching before tillage earns the establishment bonus.
- **First success:** terminate a mature cover with the guided timing and see the N credit and residue land on the field.
- **Teaching order:** cover maturity → two operations → N/residue preview → order with tillage → calibration honesty.
- **Safe practice:** a rejected job does not double-terminate or double-charge; an immature cover warns with a wait option.

## Usability risks

- **Mulching after tillage and losing the bonus** - prevention: order tip and preview name the loss; recovery: plan-order shortcut reorders the steps.
- **Terminating an immature cover** - prevention: "Biomass still building - terminating now gives little N" with wait; recovery: wait or accept with the low-N estimate shown.
- **Trust risk — bonus quietly not applying** - prevention: preview names the bonus or its absence with the order reason; receipt repeats which happened; recovery: next-crop card reconciles.
- **Calibration read as live dial** - prevention: show the real 5% residue-loss consequence from `calibration.ts:151-153`, or explicit "interval not published" (`equipment-desk.tsx:1692-1695`); recovery: asset page explains the status.
- **Disabled field with no reason** - prevention: cover verdict text on the row; recovery: wait or survey action.
- **Missing biomass read as zero N** - prevention: "biomass not measured" rather than `0 kg N`; recovery: biomass check offered.

## Emotional experience and pacing

- **Before:** timing judgment - is the cover ready?
- **During:** decisive, mechanical work.
- **After:** the pleasant sense of free fertility when the N credit lands.
- **Peak and ending:** the N credit appearing in the nutrient panel is the peak; the next-planting bonus card is the ending. Remove the silent loss of a mistimed termination.

## Juice and feedback moments

- **Termination pass** (level 2): cover stand collapses on the map and residue meter rises; reduced motion: instant state; sound: opt-in chopper hum.
- **N credit posts** (level 2): nutrient panel counts up the credit; reduced motion: final value; sound: none.
- **Order warning** (level 1): late-order note appears with the bonus at stake; reduced motion: same; sound: none.

## Open questions

- Do students naturally mulch before tillage, or must the plan queue enforce the order?
- How much N does a cover actually return in the simulation, and is it worth the timing fuss?
- Should the two operations be merged for beginners and split later, given neither is currently a guided verb?

## Acceptance criteria

- [ ] A student can terminate a cover and see N/residue without reading JSON or a tool name.
- [ ] Mulch and Terminate cover are distinct verbs with distinct receipts, never aliases.
- [ ] The establishment bonus is previewed when earned and named as missed when the order is wrong.
- [ ] An immature cover warns about low N and offers to wait.
- [ ] Fuel, hours, condition and cash change exactly once; retry does not double-charge.
- [ ] Calibration appears with its real consequence, or as read-only when no consumer exists.
- [ ] The termination log persists and is inspectable.
- [ ] No raw tool name, JSON or id appears on the cover surface.
- [ ] The deal (operation, acres, N, residue, bonus, litres, hours, dollars) is visible before commit.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the mulch-then-till order effect.

## Core dependencies (out of scope)

- Biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned (`engine/yield.ts:496,513`).
- Working width, tractor requirement and operations come from the catalog (`equipment.json:582-607`).
- The mulcher calibration debit is engine-owned (`calibration.ts:151-153`); if the settlement consumer is removed, show calibration as read-only status.
- Repair quotes, downtime and auction economics are engine numbers.
- Adding guided verbs is a frontend catalog change (`action-catalog.ts`), not an engine change, but the operations themselves already exist in the engine.
