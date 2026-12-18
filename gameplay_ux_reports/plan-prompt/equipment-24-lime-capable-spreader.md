# Lime-capable spreader - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-24-lime-capable-spreader.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and materially better than the older audit suggests. A dedicated `LimeCard` now reads the engine's per-field lime advisory (pH, target band, verdict, tons/acre, total tons, expected pH and delta, stale flag), shows kit state and tons on hand, and prefills a guided `apply_lime` action that now exposes `tonsPerAcre` and `spreaderId` (`lime-card.tsx:51-205,208-382`; `action-catalog.ts:336-346`; `action-fields.ts:586-589`). What is missing is the promised deal block (hours, diesel, dollars, lime left), a forecast label on the pH delta, and removal of raw field ids from the card.

## What the prompt asks for

- Guided Farm: "Lime needed" card, Lime Planner with pH gauge and expected delta, kit-required card and next-season pH response card.
- Manual: spreader in machinery roster, `fertilize`/`apply_lime` work-order form with field/product/rate/tractor, factory-option panel for the kit, lime inventory, repair and lay-up.
- AI cockpit: lime job view with field, tonnage, expected vs actual pH, kit status and cost.
- Tons stepper bounded to the recommendation band (and hopper only if it binds), unit chip `t`, default at recommendation; field and operator pickers; lime lot picker showing freshness date, not an id.
- pH gauge with coloured band, field marker, target range and plain verdict ("Acidic - lime will help" / "In band - skip" / "Too fresh - wait").
- Kit card with one-click add, explanation "The spreader needs the lime kit to carry lime"; inventory panel with tons, freshness date, source and buy action.
- Pre-commit: tons, hours, diesel, cost, expected pH delta, and stale-lime / sufficient-field / wet-field warnings.
- Post-commit: inventory drops, field records date and tons, pH forecast moves, ledger posts; in-dialog receipt keeps settled tons, forecast, cost and date with "Lime another field".
- 7-day lead shown before purchase and tracked after; retry never double-applies or double-charges.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| "Lime needed" card with pH verdict | yes | yes | no | `lime-card.tsx:130-150,275-287` `limeVerdict` |
| pH gauge with target band + text verdict | yes | partial | no | `lime-card.tsx:321-336` `MetricGauge` with `target` |
| Kit state + one-click Add lime kit | yes | yes | no | `lime-card.tsx:93-115,232-248,363-378` `limeKitPrefill` |
| Kit refusal copy | yes | yes | no | `language.ts:193-194` `LIME_SPREADER_REQUIRED`; `registry-work-order-lime.ts:166` gate |
| Tons recommendation + expected delta | yes | yes | no | `lime-card.tsx:63-66,337-352`; advisory from engine |
| Stale lime warning | yes | partial | no | `lime-card.tsx:85,288-290` "Lime stale" badge |
| Sufficient-field / at-ceiling verdict | yes | partial | no | `lime-card.tsx:137-147` "In band - lime is unlikely to pay" |
| No pH / no rate honesty | yes | yes | no | `lime-card.tsx:134-136,337-341` "No pH reported - run a soil test" |
| Tons stepper bounded + defaulted | partial | yes | no | `action-fields.ts:586-589` min 0, step 0.1 t/ac; default from `limePrefill` (`lime-card.tsx:153-172`) |
| Pre-commit deal: hours/diesel/$/inventory left | no | partial | no | Generic preview `action-dialog.tsx:506-541`; no lime-specific cost block |
| pH delta labelled forecast | partial | partial | no | `lime-card.tsx:347-352` shows `est. +delta` text but no explicit forecast badge |
| Lime inventory + buy action | yes | yes | no | `lime-card.tsx:117-127,249-263` `limeTonsOnHand` + "Buy lime" |
| 7-day lead before purchase / tracker | partial | partial | no | `shop-dialog.tsx:169-173`; catalog `equipment.json:636-660` lead 7 |
| In-dialog receipt "Lime another field" | no | yes | partial | `action-dialog.tsx:1043-1134` generic receipt + "Do another" |
| No raw ids on lime surface | partial | partial | partial | `lime-card.tsx:286` raw field id; `limePrefill` uses id internally |
| AI job view of expected vs actual pH | no | no | partial | `decision-trace-panel.tsx:48-57,115-190` |

## Gaps

- The pH delta is shown as `pH 5.6 -> 6.1 (est. +0.5)` (`lime-card.tsx:347-352`) but has no forecast badge distinct from settled values, and the next-season measured response is not connected back to it.
- No cost deal block: `LimeCard` shows rate and expected delta but not hours, litres, dollars or lime left after the pass; the dialog preview (`action-dialog.tsx:506-541`) is generic.
- The field is printed as a raw id in `font-mono` (`lime-card.tsx:286`), and "Most acidic: {fieldId}" (`358-362`) uses the id rather than a human label.
- The disabled "Spread lime" button carries its reason only in a `title` tooltip (`lime-card.tsx:302-309`) — discoverable by hover/focus, but not a persistent visible reason text as the prompt requires.
- The lime lot picker showing freshness date is not exposed: `limePrefill` (`lime-card.tsx:153-172`) prefills field, tons and spreader, but no freshness-dated lot selection.
- The 7-day lead is on the shop row (`shop-dialog.tsx:169-173`) but no on-order tracker parallel to the equipment-desk delivery window (`equipment-desk.tsx:1578-1607`) is tied to the lime spreader.
- The receipt is generic (`action-dialog.tsx:1043-1134`), so "settled tons, date and pH forecast" and "Lime another field" are absent.

## Proposed UX

- **Lime Planner:** reuse `LimeCard` (`lime-card.tsx:208-382`) and expand each acidic field into a deal block: `tons @ $/t`, hours, litres, dollars, lime left in inventory, pH now → expected (forecast), and the stale/sufficient/wet warnings attached to those numbers. Start is disabled with the reason written below the button, not only in `title`.
- **pH gauge:** keep `MetricGauge` with `target` (`lime-card.tsx:321-336`) and add a visible `Forecast` chip on the delta plus a next-season response card sourced from the engine's measured pH when published.
- **Kit card:** keep the one-click `limeKitPrefill` action (`lime-card.tsx:190-205,363-378`) and the `LIME_SPREADER_REQUIRED` copy (`language.ts:193-194`); when a kit-less spreader is chosen, the refusal carries the kit action inside it.
- **Lots and freshness:** expose a lime-lot picker with freshness date from inventory; if no lot is published, say "lime lot not published" rather than an id.
- **Lead:** reuse the equipment-desk `DateWindow` (`equipment-desk.tsx:1578-1607`) for the spreader's 7-day delivery, with a contractor alternative when the window misses the field's lime window.
- **Receipt:** make the action dialog's receipt stage (`action-dialog.tsx:1043-1134`) carry settled tons, application date, cost and pH forecast, with "Lime another field" and "Done".
- **Manual / AI cockpit:** Manual keeps `apply_lime` with bounded `tonsPerAcre` and spreader picker (`action-fields.ts:586-589`); the AI cockpit shows kit status, tonnage and expected/actual pH as level-0 chips (`decision-trace-panel.tsx`).

## Data and server needs

- The engine advisory is already projected into `limeAdvice` (`lime-card.tsx:51-90` reads ph, targetPh, optimalBand, status, tonsPerAcre, totalTons, expectedPh, expectedPhDelta, stale). No new tool is needed for the gauge itself.
- Project hours, litres, dollars and post-pass inventory for the deal block; or state them not published rather than deriving from a flat rate.
- Project the next-season measured pH response so the forecast can be reconciled (`lime-card.tsx:347-352` currently only has the estimate).
- A freshness-dated lime-lot picker needs lot identity/date in the observation; `limeTonsOnHand` (`lime-card.tsx:117-127`) sums a single product id.
- `installedOptions` carries `lime_spreader_kit` (`protocol.ts:3477-3478`, `lime-card.tsx:107`); ontology is present.
- Repair quotes, downtime and auction economics are engine-owned.

## Accessibility

- Keyboard: planner fully operable, primary action follows the preview; focus trapped and restored (`action-dialog.tsx:166`).
- pH gauge announces value, target band and verdict as text (`lime-card.tsx:321-336` uses labelled `MetricGauge`); no colour-only bands.
- Units: t, t/ac, ac, h, L, hp, m; tabular figures and money separators.
- Warnings icon + text; reduced motion removes gauge animation (`styles/global.css:216-217,263`).
- 360 px: gauge, stepper and preview stack with no horizontal overflow, 44 px targets, axe clean with the planner open.
- "Spread lime" accessible name matches its visible label; disabled reason must be visible text, not only `title`.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be acidic or sweet and that crops have a preferred pH.
- **Likely misconception:** lime fixes a field instantly, or any field benefits. The gauge's target band and the "slow" note (`lime-card.tsx:265-268`) teach the correction.
- **First success:** lime one deficient field with the guided rate and see the pH forecast move and the date recorded.
- **Teaching order:** pH gauge and band → tons recommendation → kit requirement → freshness → lead time.
- **Safe practice:** a rejected job does not double-apply or double-charge; stale/sufficient warnings appear before confirm.

## Usability risks

- **Spreading on a field already in band** - prevention: "In band - lime is unlikely to pay" verdict (`lime-card.tsx:147`); recovery: planner suggests a different field.
- **Missing the lime kit** - prevention: kit badge and `LIME_SPREADER_REQUIRED` copy plus one-click fix; recovery: kit action inside the refusal.
- **Trust risk — delta read as settled** - prevention: label the delta a forecast with the slow-response note; recovery: next-season card shows measured response.
- **Stale lime** - prevention: "Lime stale" badge (`lime-card.tsx:288-290`) with buy-fresh shortcut; recovery: inventory shows freshness.
- **Disabled option with invisible reason** - prevention: move the `title` reason text onto the row (`lime-card.tsx:302-309`); recovery: "Add lime kit / buy lime / wait" link.
- **Untested field treated as neutral** - prevention: "No pH reported - run a soil test" (`lime-card.tsx:134-136`), never a mid-band marker; recovery: soil test action.

## Emotional experience and pacing

- **Before:** diagnosis - the crop is telling you the soil is sour.
- **During:** measured, intentional spreading.
- **After:** patient hope - the pH response comes next season.
- **Peak and ending:** the pH delta preview settling is the peak; the next-season response card is the ending. Remove the waste of liming a sweet field.

## Juice and feedback moments

- **Lime applies** (level 2): tons counter falls and pH marker nudges toward the band; reduced motion: final marker; sound: opt-in spreader fan.
- **pH verdict** (level 1): marker and verdict text update; reduced motion: same; sound: none.
- **Kit required card** (level 1): one-click kit action highlighted; reduced motion: same; sound: none.
- **Stale lime warning** (level 1): freshness chip turns amber; reduced motion: same; sound: none.

## Open questions

- How quickly does pH respond, and will a student see the benefit in the same playthrough?
- Is the lime kit requirement memorable, or does it feel like arbitrary friction?
- Should the spreader carry other products as well, and does that dilute the lime story?

## Acceptance criteria

- [ ] A student can lime a deficient field without reading JSON or a tool name.
- [ ] The kit requirement is explained and fixable in one click.
- [ ] The expected pH delta is shown and labelled a forecast before tons are spent.
- [ ] Stale lime and an in-band field produce plain warnings.
- [ ] The 7-day lead is visible before purchase and tracked after.
- [ ] Tons are bounded, unit-labelled and defaulted to the recommendation.
- [ ] Lime tons, hours, diesel and cash change exactly once; retry does not double-charge.
- [ ] No raw field/lot id appears on the lime surface.
- [ ] The receipt keeps settled tons, date and pH forecast with a next action.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the kit refusal path.

## Core dependencies (out of scope)

- pH buffering, lime dissolution, crop response and staleness math are engine-owned.
- Whether hopper capacity caps per-pass tonnage is engine-dependent; do not draw a fill bar unless it binds (`protocol.ts:3490-3491` publishes tank capacity for grain, not lime hopper).
- Whether pH sufficiency or staleness is a hard booking gate is engine-dependent (`registry-work-order-lime.ts:166`); the UI warns rather than promising a block it cannot enforce.
- Working width, tractor requirement, kit terms and lead time come from the catalog (`equipment.json:636-660`).
- Repair quotes, downtime and auction economics are engine numbers.
