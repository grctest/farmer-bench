# Weed-program farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/41-weed-program-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported — and better than the old report suggests.** The Pest desk now publishes a per-field weed screen with stage band, a persisted seedbank, a projected seedbank labelled by forecast, carryover and resistance (`src/_astro/src/components/game/pest-desk.tsx:1183-1299`; `src/_astro/src/game/pest-plan.ts:1499-1601`), and it is explicit that the projection is a one-season advisory "excluded from settlement" while the raw seedbank stays hidden (`pest-desk.tsx:1298-1299`). Resistance history and advice exist (`src/_astro/src/game/pest-plan.ts:338`, `404`), mechanical weeder and row-hoe passes are first-class actions (`src/_astro/src/game/action-catalog.ts:203-221`), tillage is settable (`action-catalog.ts:358-362`), and a program wizard previews a checklist and cost (`src/_astro/src/components/game/program-application-wizard.tsx:93-140`). What is missing is the long-game *planner*: no single spray/weed/hoe/till tab control preserving per-tab values, no per-pass receipt with before/after pressure and seedbank change, and no season comparison of rotated vs mechanical vs treadmill programmes. The field is readable; the year is not yet comparable.

## What the prompt asks for

- A Pest desk with Weed program card, scouting sheet per field, Seedbank drawer, Resistance strip, Pass planner (spray/weed/hoe/till) and suggestion cards.
- Scout species, size, pressure vs threshold and the seedbank projection; rotate modes so resistance streak is visible per product.
- Price a weeding/hoe pass against a spray and see the seedbank consequence of a failed pass; use tillage and rotation with residue/erosion notes.
- Stay legal: crop stage, rate, buffer, wind, rainfast, PHI and REI before every pass.
- Season-end comparison: rotated chemistry vs mechanical control vs treadmill chemistry.
- Pickers with context; rate bounded by the label; planner tabs as one segmented control keeping each tab's values.
- In-dialog receipt with pressure before/after, mode recorded, cost, seedbank estimate change and work-order state, plus "Plan another pass".
- Honest gaps: "seedbank projection unavailable this tick" rather than a guess; advisory vs enforced label reasons distinguished.
- Keyboard tab navigation, non-colour pressure words, tabular units, seedbank text summary, reduced motion, 360 px and axe-clean.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form or a flat fact; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pest desk / weed card | yes | yes | no | Pest records and selected detail `src/_astro/src/components/game/pest-desk.tsx:307-446`. |
| Weed species, size, pressure vs threshold | partial | partial | no | `weedScreens` stage band and pressure `src/_astro/src/game/pest-plan.ts:1499-1601`; `ThresholdMeter` `pest-desk.tsx:445`. |
| Seedbank estimate with projection and honest note | yes | yes | no | Persisted/projected seedbank rows and "excluded from settlement" note `pest-desk.tsx:1209-1299`; `pest-plan.ts:1557-1601`. |
| Seedbank unavailable state | partial | partial | no | "not published" branch `pest-desk.tsx:1268-1272`; no exact "unavailable this tick" wording. |
| Resistance streak / risk / advice | yes | partial | no | `resistanceRisk`/`resistanceHistory`/`resistanceAdvice` `src/_astro/src/game/pest-plan.ts:230`, `338`, `404`; `ResistanceSegments` `pest-desk.tsx:446`. |
| Mechanical weeder / hoe pass with cost | yes | partial | no | Actions `src/_astro/src/game/action-catalog.ts:203-221`; verbs in planner `src/_astro/src/components/game/field-pass-planner.tsx:157-167`. |
| Spray with label checks | partial | partial | no | `spray_field` `action-catalog.ts:239`; program wizard checklist `program-application-wizard.tsx:93-140`; no per-row pass/advisory/block table. |
| Tillage system + residue/erosion notes | partial | partial | no | `set_tillage_system` `action-catalog.ts:358-362`; residue facts `src/_astro/src/game/crop-plan.ts:366-371`. |
| Rotation memory changing pressure | partial | partial | no | Rotation verdict on crop desk (crop-plan); no weed-specific rotation-memory card. |
| Pass planner tabs preserving values | no | no | no | Weeder/hoe are separate buttons (`field-pass-planner.tsx:157-167`); no segmented spray/weed/hoe/till control. |
| In-dialog pass receipt with "Plan another pass" | partial | partial | no | Shared receipt `src/_astro/src/components/game/action-dialog.tsx:492-506`, `1129`; no seedbank-change line. |
| Season programme comparison | no | no | no | Generic recap `src/_astro/src/components/game/season-recap.tsx`; no rotated/mechanical/treadmill columns. |
| AI weed view with streaks and codes | no | no | partial | Decision trace `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / text summary / 360 px | partial | partial | n/a | Native controls, worded bands, reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No unified pass planner.** Spray (`action-catalog.ts:239`), weeder/hoe (`203-221`) and tillage (`358-362`) are separate actions; `field-pass-planner.tsx:157-167` offers weeder/hoe as buttons, not a segmented tab control retaining each tab's entered values.
- **No per-pass receipt.** The shared receipt (`action-dialog.tsx:492-506`, `1129`) does not show pressure before/after, mode recorded, cost and seedbank estimate change together, so "the bank trends down" cannot be read from one artifact.
- **No season programme comparison.** Nothing compares rotated chemistry, mechanical control and treadmill chemistry on cost/pressure/seedbank/yield.
- **Seedbank honesty is partial.** The desk says "not published" (`pest-desk.tsx:1268-1272`) and labels the projection advisory (`1298-1299`), but there is no single-line "unavailable this tick" and no text summary/table toggle for the sparkline-like row.
- **Label checks are not a per-row sheet.** The program wizard shows a checklist (`program-application-wizard.tsx:130`) but not pass/advisory/block rows with reasons and an under-dose warning.
- **Rotation memory is crop-side.** Residue/tillage facts are in `crop-plan.ts:163-165`, `366-371`; there is no weed card that says a past crop or pass changed this field's pressure.
- **IDs in the UI.** Rows use raw ids in monospace in several desk components.

## Proposed UX

Keep the Pest desk as the home; add a **Weed program** section with a Seedbank drawer and a Pass planner inside it — no new desk.

- **Weed header:** field, crop/stage, top species, pressure band with threshold line, seedbank sparkline carrying the "estimated" label, resistance risk chip and one enabling verb — reusing `pest-desk.tsx:1183-1299`.
- **Scouting sheet:** a copyable table of species, count band, size, escape flag and recommended action, with a map toggle where zones exist; stale rows labelled.
- **Seedbank drawer:** promote the persisted/projected rows (`pest-desk.tsx:1268-1277`) into a drawer with drivers (escapes, control, cover crop, decay) each with an arrow; an unavailable projection says "seedbank projection unavailable this tick", never 0; add a text summary and table toggle.
- **Resistance strip:** one chip per mode with streak count and a calm amber warning on a long streak naming an alternative mode (`pest-plan.ts:338`, `404`); record mechanical passes as "mechanical" so the streak reset stays readable.
- **Pass planner:** one segmented control with spray / weed / hoe / till tabs, each keeping its own entered values; each tab shows rate/cost, the blocking label row, expected control band, resistance streak after and the seedbank estimate before activation. Reuse existing actions underneath.
- **Receipt:** reuse the shared receipt (`action-dialog.tsx:492-506`, `1129`) with pressure before/after, mode recorded, cost, seedbank estimate change and work-order state, "Plan another pass".
- **Season comparison:** a three-column card (rotated chemistry, mechanical, treadmill) with cost, pressure, seedbank and yield on the same axes; an honest short "what this teaches" line.
- **Mode fit:** Guided Farm at juice 2 (threshold crossed down at 2, season comparison at 3); Manual at level 1; AI cockpit at 0–1 with weed call, seedbank/streak deltas and rejection code.

## Data and server needs

- Publish the seedbank drivers and an explicit unavailable marker; keep the advisory/excluded-from-settlement note that already exists (`pest-desk.tsx:1298-1299`).
- Publish per-pass expected control band, resistance increment and seedbank consequence before activation, labelled estimate.
- Publish label rows as pass/advisory/block with reasons, including under-dosing and tank-mix effects.
- Publish rotation/tillage residue and erosion notes; publish season programme outcomes from engine records.
- `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) protects seeds; species, pressure and seedbank are safe to display.

## Accessibility

Full keyboard path: map → Pest desk → field → planner tab → dialog → confirm, focus trapped and restored (`action-dialog.tsx:166`); tabs reachable by arrows. No colour-only pressure: each band carries a word (low/watch/over) and a shape. Units plants/m², %, L/ac, $, days with tabular figures. The seedbank sparkline has a text summary and table toggle. Reduced motion stops the pressure-meter animation; the number is final (`global.css:216`). At 360 px header, scouting table and planner tabs stack with no overflow, tab buttons and rows are 44 px targets, axe-clean on the planner and scouting sheet, and the pressure band's accessible name matches its word and number.

## Player mental model and learnability

- **Prerequisites:** weeds compete with crops; sprays have modes of action; some control is mechanical; a season has stages.
- **Likely misconception:** more spraying means cleaner fields. The strip and seedbank must show that repeats of one mode raise resistance and escapes feed the bank.
- **First success:** a scouted field where one pass visibly drops pressure below the threshold.
- **Teaching order:** scout/threshold → one spray → rotate → mechanical → tillage and rotation.
- **Safe practice:** practice mode with light pressure; scouting free; pass previewed with cost and resistance before running.

## Usability risks

- **Pressure sprayed below threshold** - prevention: meter shows threshold line and pass cost; recovery: preview states expected gain honestly, including "small".
- **Resistance builds silently** - prevention: strip always visible and names the streak; recovery: warning lists at-risk products and alternative modes.
- **Failed mechanical pass spreads seed** - prevention: planner warns when weeds are mature; recovery: drawer shows increase and names the pass.
- **Seedbank number trusted as exact** - prevention: labelled estimate with uncertainty; recovery: drawer explains drivers.
- **Missing seedbank reads as zero weeds** - prevention: "unavailable this tick", never 0; recovery: scouting sheet shows observed species/pressure.
- **Blocked pass names no reason** - prevention: button disabled with blocking label row named; recovery: nearest allowed stage or mechanical alternative.
- **Streak resets invisibly after mechanical pass** - prevention: strip records every pass with mode or "mechanical"; recovery: history row explains reset.

## Emotional experience and pacing

- **Before:** curiosity as you open the field.
- **During:** detective work of species and pressure, then deliberate tool choice.
- **After:** quiet satisfaction when the bank trends down; caution when a streak warns.
- **Peak and ending:** a field below threshold with a falling seedbank is the peak; programme comparison is the ending. Remove the temptation to spray by default: make restraint feel smart.

## Juice and feedback moments

- **Threshold crossed down** (level 2): band steps below the line, species list shrinks to survivors; reduced motion: static band/list; sound: none.
- **Mode rotated** (level 1): new mode chip joins strip, streak resets to 1; reduced motion: static chip; sound: none.
- **Resistance warning** (level 2): calm amber card names mode, streak and alternative; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): three columns settle, seedbank last; reduced motion: final columns; sound: none.

## Open questions

- Is the threshold best shown as a line on a meter or as a written band with advice, given the desk already uses a worded band plus a meter?
- Should mechanical passes be taught before sprays for first-time players when both are already available as actions?
- How much of the seedbank model should the drawer expose — the current table already shows a persisted and projected value with assumptions?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Expensive actions have preview and confirmation; result in journal/inbox.
- [ ] Pressure always shown against threshold, never a bare number.
- [ ] Mode streak and resistance risk visible before each spray.
- [ ] A mechanical pass shows cost and seedbank consequence before activation.
- [ ] Label rows state pass/advisory/block with a reason before any spray.
- [ ] Seedbank estimate labelled, with an honest unavailable state.
- [ ] No raw tool name, engine id or JSON on weed card or planner.
- [ ] Rate bounded by label, unit-labelled and defaulted; stage and threshold beside the choice.
- [ ] Resistance streak and seedbank trend beside every pass; projection distinct from history.
- [ ] A pass ends in an in-dialog receipt; a test names it: a third same-mode spray shows the streak warning before activation.

## Core dependencies (out of scope)

- Seedbank dynamics, herbicide carryover decay and resistance increments are engine models; the UI displays published values.
- Weed-control efficacy for sprays and mechanical passes is engine truth.
- Label rules, PHI/REI and worker-injury consequences are engine authority.
- Yield, quality and lot value effects flow through the general crop engine.
