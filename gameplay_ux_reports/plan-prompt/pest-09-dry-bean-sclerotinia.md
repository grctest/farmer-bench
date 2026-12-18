# Dry bean sclerotinia - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The profile is live and matches the prompt: one shared `dry_bean_sclerotinia` entry for dry beans and sunflower at $32/acre, 60% efficacy, 25% maximum loss, 12 wetness hours and a 380-degree-day band (`src/farmbench/engine/pests.ts:490-505`), projected into the Crop protection drawer (`src/_elysia/app/src/sessions/observation.ts:4429-4515`). The drawer supplies the honesty primitive the story needs - `efficacyHonesty` renders `Treated does not mean safe: efficacy 60% leaves 40% of the preventable loss in the field` (`src/_astro/src/game/pest-plan.ts:1445-1450`; `src/_astro/src/components/game/pest-desk.tsx:1588-1590`). Missing are the completion-time half of the story: no harvest-inspection action, no `inspection pending` gate on the lot, no receipt that repeats the residual-risk line, and no rainfall/canopy chart. A notable new finding: the engine comment calls this a "provisional loss/efficacy band" (`pests.ts:490-491`) but the profile carries **no** `provisional: true` flag, so the UI will present it as fully settled - the opposite of the potato provisional treatment.

## What the prompt asks for

- Make wet, cool canopy conditions the visible driver on dry beans and sunflowers.
- Show that sclerotinia is settled at crop completion/harvest, so the story does not end at scouting.
- Set honest expectations for 60% efficacy and a 25% maximum loss.
- Respect the spray window and PHI.
- Let resistance accumulate.
- Keep the 380 degree-day band advisory.
- Guided Farm: field chip, damp-canopy banner, Inbox alert, plan-queue chores, a completion harvest card and suggestion.
- Manual: More Tools -> Crop protection, scout form, spray work order, harvest inspection, encyclopedia and history.
- AI cockpit: wetness/canopy chart, pressure curve, treatment trace, completion-time attribution and resistance.
- Acres bounded 1..field acres and defaulted to the whole field; host field and mode from labelled pickers, harvest lot picked not typed.
- Spray receipt ends in-dialog with the honest line `Treated - about 60 of 100 controlled; the harvest inspection still decides`, then `$32 x acres`, pressure delta and resistance.

## Current UX support

Legend: yes = the surface exists and shows the value; partial = something exists but is generic or lacks the decision frame; no = absent from that mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Dry bean / sunflower chip | partial | partial | no | Live observation on field card (`field-stand-card.tsx:181-194`, `:383-391`); profile shared across both crops (`pests.ts:493`) |
| Damp-canopy / wetness card | no | no | no | Weather strip shows precip/temp only (`weather-strip.tsx:43-59`, `:71-89`) |
| 12 h wetness + 380 GDD | partial | partial | no | Advisory text in drawer (`pest-desk.tsx:1561-1563`, `:1557-1560`) |
| 60% efficacy honesty | yes | partial | no | `efficacyHonesty` rendered (`pest-plan.ts:1445-1450`; `pest-desk.tsx:1588-1590`) |
| 25% max loss | partial | partial | no | Compare wait note (`pest-plan.ts:1431-1440`) |
| `$32/acre`, bounded acres | partial | partial | no | Compare cost from catalog × acres (`pest-plan.ts:1387-1394`); generic spray form (`action-fields.ts:565-576`) |
| Spray window / PHI | partial | partial | no | PHI static in label catalog (`pest-desk.tsx:1996`); no window state |
| Resistance + mode history | partial | partial | no | Persisted factor and history (`pest-desk.tsx:1606-1637`, `:1766-1837`); no delta |
| Harvest inspection action | no | no | no | No inspection action projected; attribution section only (`pest-desk.tsx:467-472`) |
| `inspection pending` gate before sale | no | no | no | Lot quality shows grade, not inspection state (`lot-quality.ts:39-61`) |
| Completion-time grade loss | partial | partial | partial | Cause list with estimate loss (`pest-desk.tsx:467-472`; `harvest-attribution.ts:292-307`) |
| Loss follows lot to every outlet | partial | yes | partial | Grade discount and buyer comparison (`lot-quality.ts:39-61`, `:345`) |
| Receipt with residual-risk line | no | no | no | Generic `ToolReceipt` settlement lines (`action-dialog.tsx:1082-1094`) |
| AI completion-time attribution | no | no | partial | Tool/domain trace only (`decision-trace.ts:175-246`) |

## Gaps

- **No harvest inspection.** No completion-time inspection action, result card or `found / not found` state is projected; the attribution section explicitly says it "names causes, not a final loss number" (`pest-desk.tsx:467-472`).
- **No `inspection pending` gate.** Lot quality shows grade and discounts (`lot-quality.ts:39-61`) but nothing marks a lot uninspected or holds the sale control.
- **Canopy conditions are not visible.** No wetness-hours or canopy-density bar; the 12-hour threshold is only advisory text (`pest-desk.tsx:1561-1563`).
- **Provenance flag discrepancy.** The engine comment calls the band provisional (`pests.ts:490-491`) but `dry_bean_sclerotinia` has no `provisional: true` (`pests.ts:492-505`), so the desk will not show `provisional · no settlement` (`pest-desk.tsx:1530-1532`) and a 60%/25% band reads as settled. This is a current, concrete honesty risk.
- **Efficacy honesty is not carried to the receipt.** The compare line exists (`pest-desk.tsx:1588-1590`) but receipts read only settlement keys (`settlement-preview.ts:63-65`).
- **Degree days are a share.** `380 · X% accrued` with no band or maturity (`pest-desk.tsx:1557-1560`).
- **Resistance lacks a preview.** Persisted factor only (`pest-desk.tsx:1606-1637`); no rotate row in the compare (`pest-plan.ts:1418-1441`).
- **Alert copy leaks tool names.** `scout_field then spray_field` (`pests.ts:794`) via `AlertRow` (`game-ui.tsx:103-113`).

## Proposed UX

- **Canopy risk card:** canopy density, wetness hours, temperature and a plain risk sentence; `12+ wet hours at cool temperatures favour sclerotinia`.
- **Pressure gauge:** threshold notch plus an advisory ghost; accrued vs `380 maturity` as a bar with text value.
- **Efficacy honesty panel:** keep `efficacyHonesty` and add the prompt's wording - `About 60 of 100 pressure points are controlled - residual risk remains`. If the engine band is genuinely provisional, show the same `provisional · no settlement` badge used for PVY/blackleg (`pest-desk.tsx:1530-1532`) until the flag is set.
- **Treatment compare:** Spray `$32/acre, 60%, resistance +`; Rotate mode; Wait (up to 25% loss), each showing pressure removed and residual left.
- **Harvest inspection card:** stem symptoms, sclerotia, grade deduction and a `found / not found` result; an uninspected lot reads `inspection pending` and the sell control waits.
- **Primary flow:** damp-canopy banner -> chip -> drawer -> Compare -> curated form with acres (1..field, default all) and host/mode pickers -> Review pairing `$32/acre x acres` with the residual-risk sentence -> receipt leading with `Treated - about 60 of 100 controlled; the harvest inspection still decides` -> inspect at harvest -> read settled grade.
- **Empty state:** `No sclerotinia inspections yet - scout a damp canopy to start a watch.`

## Data and server needs

- Publish canopy density and wetness hours with a `not reported` state; the 12-hour threshold is already published (`observation.ts:4504-4508`).
- Reconcile the provisional band: either set `provisional: true` on `dry_bean_sclerotinia` (`pests.ts:490-505`) or remove the comment so the UI's settled presentation is honest. This is an engine-side decision, listed here as a dependency, not a frontend workaround.
- Publish a harvest-inspection action and `found / not found` result, plus an `inspection pending` state that gates sale.
- Publish accrued degree days, the 380 threshold and a maturity day (`pests.ts:850`).
- Publish the economic threshold and crop value (`pests.ts:1055-1117`) and a resistance preview.
- Carry the residual-risk line into receipt details so it can be restated after commitment (`settlement-preview.ts:63-65`).
- Redaction: show disease and lot names, never profile ids or tool names; use `toolLabel` for alerts (`tool-labels.ts:60-64`).

## Accessibility

- Keyboard path through canopy card, gauge and confirm; action dialog focus trap and return (`action-dialog.tsx:264`, `:284`).
- Status uses icon + word + colour; the harvest result's accessible name includes `found` or `not found`; units are hours, `$`, acres, `bu`, days.
- Reduced motion (`global.css:216-233`) makes deltas static and chart summaries remain available.
- Compare, honesty panel and harvest inspection stack at 360 px with no horizontal overflow; 44 px targets on mode chips and confirm; axe clean with the drawer open.

## Player mental model and learnability

- **Prerequisites:** the student has scouted a crop and seen a canopy risk card.
- **Likely misconception:** a spray ends the disease. The honesty panel and harvest card together correct it.
- **First success:** scout a damp canopy, spray inside the window, then inspect at harvest and read the grade result.
- **Teaching order:** canopy and wetness -> gauge -> 60% efficacy -> window and PHI -> harvest inspection.
- **Safe practice:** a refused spray changes nothing and the harvest inspection happens before any sale.

## Usability risks

- **Believing treated means safe** - prevention: residual-risk language before and after; recovery: harvest inspection shows the settled level.
- **Being surprised at completion** - prevention: harvest card announces sclerotinia at completion; recovery: grade deduction explained beside season history.
- **Spraying past PHI** - prevention: PHI shown in the window strip; recovery: harvest and inspect offered instead.
- **Repeating one mode** - prevention: resistance meter; recovery: rotate offered in compare.
- **Uninspected lot read as disease-free** - prevention: `inspection pending` and the sell control waits; recovery: Inspect runs first.
- **Trust risk: a provisional band presented as settled** - prevention: honor the engine flag if set; recovery: label the band as an estimate until the engine settles it.

## Emotional experience and pacing

- **Before:** watchfulness as the bean canopy closes in cool damp weather.
- **During:** sober hedging - a decent but imperfect tool.
- **After:** honest acceptance; no false safety.
- **Peak and ending:** the spray decision is the peak; the harvest inspection is the ending.
- **Feeling to remove:** the false certainty that a 60% spray makes the crop safe.

## Juice and feedback moments

- **Spray work order** (level 2): ledger and journal post once with the efficacy note; reduced motion: instant; sound: mist, opt-in.
- **Harvest inspection** (level 2): stem symptoms and grade deduction in plain text; reduced motion: static; sound: none.
- **Canopy risk card** (level 1): wetness and canopy update with a sentence; reduced motion: same; sound: none.

## Open questions

- Should dry beans and sunflowers share one tutorial, given the same disease story?
- Does the completion-time reveal teach more than a mid-season gauge?
- Is 60% efficacy better taught as a number or as a worked example?

## Acceptance criteria

- [ ] A student understands the 60% efficacy and 25% maximum loss.
- [ ] Damp canopy conditions visibly raise risk on both host crops.
- [ ] The preview shows cost, window, PHI and resistance.
- [ ] Harvest-time disease reaches grade and sale; advisory band never money.
- [ ] Resistance is visible; rejections are specific and recoverable.
- [ ] An uninspected lot is `inspection pending`, not clean; a disabled spray states its PHI block.
- [ ] Acres bounded/defaulted; hours, `$` and days carry units.
- [ ] Review shows cost, window and PHI before commitment; receipt repeats the residual-risk line.
- [ ] No tool name, JSON or raw resistance value appears on player surfaces; efficacy reads as words.
- [ ] The engine's provisional-band comment is reconciled with the published flag.
- [ ] At 360 px no overflow, axe clean with the drawer open; a test names the completion-time harvest message.

## Core dependencies (out of scope)

- Pressure math, the harvest-time sclerotinia path, wetness thresholds and the 380-degree-day band are engine-owned (`src/farmbench/engine/pests.ts`).
- Threshold formula, resistance constants and grade-loss settlement at each outlet are engine policy; the UI shows settled values only.
- The provisional flag on `dry_bean_sclerotinia` is an engine/catalog decision; this report flags the discrepancy rather than changing it.
- A harvest-inspection action and `inspection pending` gate require tool/engine support; this report does not invent a settlement path.
