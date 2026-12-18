# White mould - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-04-white-mould.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The profile numbers are live and exact - $28/acre, 55% efficacy, 22% maximum loss, 16 wetness hours and a 380-degree-day band (`src/farmbench/engine/pests.ts:398-410`) - and the server projects them into the Crop protection drawer (`src/_elysia/app/src/sessions/observation.ts:4429-4515`). The frontend has a dedicated honesty primitive, `efficacyHonesty` (`src/_astro/src/game/pest-plan.ts:1445-1450`), which the compare view renders (`src/_astro/src/components/game/pest-desk.tsx:1588-1590`), so "treated does not mean safe" is already a player-visible idea. Missing is the second half of the story: no **harvest inspection** control or `found / not found` card, no `not inspected` state that gates selling, and no receipt that leads with the 55% caveat and repeats residual risk.

## What the prompt asks for

- Make cool, wet canopy conditions the visible driver of white mould risk.
- Set honest expectations for a 55% efficacy treatment: it helps, it does not guarantee.
- Show that the disease can be settled at harvest/crop completion, so scouting alone does not tell the whole story.
- Let the player see the 22% maximum loss on grade and yield.
- Make resistance from repeated same-mode sprays visible.
- Keep the 380 degree-day band advisory, not a promise.
- Guided Farm: soybean health chip, canopy/humidity banner, Inbox alert, plan-queue chores, a harvest card and suggestion.
- Manual: More Tools -> Crop protection, scout form, spray work order, harvest inspection, encyclopedia and history.
- AI cockpit: wetness/canopy chart, pressure curve, treatment trace, harvest-time attribution and resistance state.
- Acres bounded 1..field acres and defaulted to the whole field; field and mode from labelled pickers with last-used date and resistance.
- Spray receipt leading with `Treated - about 55 of 100 pressure points controlled; residual risk remains`, then `$28 x acres`, pressure delta and resistance.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or incomplete; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Soybean chip for white mould | partial | partial | no | Live observation on field card (`field-stand-card.tsx:181-194`, `:383-391`) |
| Canopy + wetness risk card | no | no | no | Weather strip has precip/temp, no canopy or wetness hours (`weather-strip.tsx:43-59`, `:71-89`) |
| 16 h wetness + 380 GDD | partial | partial | no | Advisory text in drawer (`pest-desk.tsx:1557-1564`); profile published (`observation.ts:4500-4508`) |
| 55% efficacy honesty | yes | partial | no | `efficacyHonesty` rendered in compare (`pest-plan.ts:1445-1450`; `pest-desk.tsx:1588-1590`) |
| 22% max loss | partial | partial | no | Compare spray note (`pest-plan.ts:1400-1407`) |
| `$28/acre`, bounded acres | partial | partial | no | Compare cost from catalog × acres (`pest-plan.ts:1387-1394`); generic spray form has no acres stepper (`action-fields.ts:565-576`) |
| Resistance + mode history | partial | partial | no | Review factor and history table (`pest-desk.tsx:1606-1637`, `:1766-1837`); no delta |
| Harvest inspection control | no | no | no | No harvest-inspection action projected; attribution section only (`pest-desk.tsx:467-472`) |
| `found / not found` result | no | no | no | No inspection result field in the view model |
| `not inspected` gate before sale | no | no | no | Lot quality shows grade, not inspection state (`lot-quality.ts:39-61`) |
| Harvest-time grade loss | partial | partial | partial | Cause list with estimate loss (`pest-desk.tsx:467-472`; `harvest-attribution.ts:292-307`) |
| Loss follows lot to sale | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt with residual-risk line | no | no | no | Generic `ToolReceipt` settlement lines (`action-dialog.tsx:1082-1094`) |
| AI harvest-time attribution | no | no | partial | `buildDecisionTrace` tool/domain groups (`decision-trace.ts:175-246`) |

## Gaps

- **No harvest inspection.** No inspection action, result card or `found / not found` state is projected; the desk's attribution section explicitly says it "names causes, not a final loss number" (`pest-desk.tsx:467-472`).
- **No `not inspected` gate.** Lot quality shows grade and discounts (`lot-quality.ts:39-61`) but nothing marks a lot uninspected or holds the sale control.
- **Canopy conditions are not visible.** No wetness-hours or canopy-density bar exists; the profile threshold is only text (`pest-desk.tsx:1561-1563`).
- **Efficacy honesty is a generic line.** `efficacyHonesty` leaves "45% of the preventable loss in the field" (`pest-plan.ts:1449`) but does not use the prompt's "about 55 of 100" phrasing, and it is not carried into the receipt.
- **Degree days are a share.** `380 · X% accrued` with no band or maturity (`pest-desk.tsx:1557-1560`).
- **Resistance lacks a preview.** Persisted factor only (`pest-desk.tsx:1606-1637`); no rotate-mode compare row (`pest-plan.ts:1418-1441`).
- **Receipt is generic.** `receiptLinesFromDetails` filters to settlement keys (`settlement-preview.ts:37-49`, `:63-65`), so the residual-risk sentence never appears after commitment.
- **Alert copy leaks tool names.** `scout_field then spray_field` (`pests.ts:794`) via `AlertRow` (`game-ui.tsx:103-113`).

## Proposed UX

- **Canopy risk card:** canopy density, wetness hours, temperature band and a plain risk sentence; a cool-fog spell reads `16+ wet hours at 22 °C favour white mould`.
- **Pressure gauge:** threshold notch plus an advisory ghost tagged `Advisory`; accrued vs `380 maturity` shown as a bar with a text value.
- **Efficacy honesty panel (kept, reworded):** `A spray controls about 55 of 100 pressure points - expect some loss even after treatment.` This is already close to `efficacyHonesty` (`pest-plan.ts:1449`).
- **Treatment compare:** Spray `$28/acre, 55%, resistance +`; Rotate mode; Wait (up to 22% loss). Each row shows the pressure it removes and the residual it leaves.
- **Harvest inspection card:** stem symptoms, sclerotia, a `found / not found` result and the grade deduction; an uninspected lot reads `not inspected` and the sell control waits.
- **Primary flow:** cool-wet banner -> chip -> drawer -> Compare -> curated form with acres (1..field, default all) and mode picker -> Review pairing `$28/acre x acres` with the 55% caveat -> receipt leading with `Treated - about 55 of 100 controlled; residual risk remains`, then cash, pressure delta and resistance -> inspect at harvest -> read settled grade.
- **Empty state:** `No white mould inspections yet - scout in a cool wet spell to start a watch.`

## Data and server needs

- Publish canopy density and wetness hours with a `not reported` state; the profile threshold is already published (`observation.ts:4504-4508`).
- Publish a harvest-inspection action and a `found / not found` result on the lot, plus an `inspection pending` state that gates sale.
- Publish accrued degree days, the 380 threshold and a maturity day (`pests.ts:850`).
- Publish the economic threshold and crop value (`pests.ts:1055-1117`) for the compare.
- Publish a resistance preview and a rotate-mode option.
- Carry the efficacy-honesty text into the receipt details; today receipts only read settlement keys (`settlement-preview.ts:63-65`).
- Map alert tool names with `toolLabel` (`tool-labels.ts:60-64`).

## Accessibility

- Keyboard path through canopy card, gauge and confirm; action dialog focus trap and return (`action-dialog.tsx:264`, `:284`).
- Wetness and pressure carry text values; status is icon + word; the harvest result's accessible name says `found` or `not found`.
- Units: hours, `$`, acres, `bu`, days; reduced motion (`global.css:216-233`) makes deltas static and screen-reader chart summaries are kept.
- Compare, honesty panel and harvest inspection stack at 360 px with no horizontal overflow; 44 px targets on mode chips and confirm; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a soybean field and knows a canopy can trap moisture.
- **Likely misconception:** a treated field is safe. The honesty panel and the post-spray copy must both say residual risk remains.
- **First success:** scout in a cool wet spell, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness -> gauge -> 55% reality -> window and PHI -> harvest inspection.
- **Safe practice:** every rejection is recoverable and a refused spray leaves field and cash untouched.

## Usability risks

- **Over-trusting the spray** - prevention: honesty panel before and after; recovery: harvest inspection shows what remained.
- **Being surprised by disease at harvest** - prevention: harvest card announces `White mould found at harvest`; recovery: settled grade deduction is explained beside scouting history.
- **Treating the advisory band as a loss estimate** - prevention: ghost tagged Advisory, never money; recovery: only settled harvest attribution shows dollars.
- **Repeating one mode** - prevention: resistance meter with mode history; recovery: rotate option in compare.
- **Uninspected lot read as clean** - prevention: `not inspected` with provisional grade; recovery: Inspect runs before sale enables.
- **Trust risk: efficacy read as a guarantee** - prevention: `about 55 of 100` in words; recovery: the receipt repeats residual risk rather than claiming safety.

## Emotional experience and pacing

- **Before:** unease - fog, closed canopy, a disease that hides.
- **During:** sober calculation - a modest tool against a stubborn disease.
- **After:** acceptance with an honest number, no false safety.
- **Peak and ending:** the decision to spend $28/acre knowing it is 55% effective is the peak; the harvest inspection card is the ending.
- **Feeling to remove:** the false comfort of "treated, so safe".

## Juice and feedback moments

- **Spray work order** (level 2): ledger line and journal post once with the efficacy reminder; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): card reads found/not found with grade deduction; reduced motion: static text; sound: none.
- **Canopy risk card** (level 1): humidity and canopy update with a plain sentence; reduced motion: same; sound: none.

## Open questions

- Is a 55% efficacy spray worth offering in a student's first season, or should wait be the default lesson?
- Does the harvest inspection teach more than the in-season gauge?
- How should the game explain sclerotia without a pathology lecture?

## Acceptance criteria

- [ ] A student understands a $28/acre spray is only 55% effective.
- [ ] Cool wet canopy conditions visibly raise risk.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease is visible and reaches grade and sale.
- [ ] The advisory band is never money; resistance is visible.
- [ ] An uninspected lot reads `not inspected`, not clean; a disabled mode names its block.
- [ ] Acres is bounded and defaults to the field; cost, PHI and day units are labelled.
- [ ] Review shows price beside the honest control range; receipt repeats residual risk.
- [ ] No tool name, JSON or raw resistance value appears on player surfaces.
- [ ] At 360 px no horizontal overflow, axe clean with the drawer open; a test names the `treated - residual risk remains` copy.

## Core dependencies (out of scope)

- Pressure math, the separate harvest-time sclerotinia path, wetness thresholds and the 380-degree-day band are engine-owned (`src/farmbench/engine/pests.ts`).
- Threshold formula, resistance constants and grade/mycotoxin settlement at each outlet are engine policy.
- A harvest-inspection action and `not inspected` gate require tool/engine support; this report does not invent a settlement path.
