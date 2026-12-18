# Potato late-blight wet-canopy farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a blight-specific experience — only the generic scaffolding exists. The Pest desk compares an anonymous pressure number with a threshold and reports `above / near / below` (`src/_astro/src/game/pest-plan.ts:147-191`), and the spray triage offers a cost/efficacy/loss/resistance readout (`src/_astro/src/components/game/pest-triage-wizard.tsx:136-157`), but after the refactor there is no Low/Watch/High band, no wet-canopy counter, no prior-potato pressure history, no product/rate/window dialog, no honest "lowers versus protects only" line and no cure or grade line at harvest (`src/_astro/src/components/game/pest-desk.tsx:445-467`, `src/_astro/src/components/game/pest-triage-wizard.tsx:207-305`). The server projects catalogue thresholds only (`src/_elysia/app/src/sessions/observation.ts:4430-4515`), so even the engine's blight inputs are mostly unavailable to a player.

## What the prompt asks for

- A blight pressure readout with a plain Low / Watch / High band, built from consecutive wet-canopy days, canopy hours and the temperature band.
- Prior potato seasons on the field raising pressure, stated on the field card before seed goes in.
- A spray dialog naming product, mode of action, label rate, window position, cost and resistance state — and an honest statement of what the pass will and will not change.
- A clear distinction between a protective pass and a curative one, so a spray is never sold as a cure.
- Harvest grade and cure outcome carrying a blight-attributed quality line, reconciled once at sale.
- Back-to-back potato planting warned with the rotation reason before confirmation.
- A scouting action that costs scouting, not sprays, and records visible symptoms and threshold state.
- Resistance management across products with a named alternative mode of action.
- Empty state, keyboard/360 px/axe-clean access, estimates labelled with their inputs, and no product ids or mode-of-action codes.
- A season comparison of rotated versus repeated fields without inventing an unrun counterfactual.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is generic, raw or unlabelled; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pressure band Low/Watch/High | no | no | no | `src/_astro/src/components/game/pest-desk.tsx:445`, `src/_astro/src/game/pest-plan.ts:147-191` returns only `above/near/below` |
| Wet-canopy days, hours, temperature band | no | no | no | Only a static `leafWetnessThresholdHours` profile reaches the desk (`src/_elysia/app/src/sessions/observation.ts:4504-4508`); no counter exists |
| Prior-potato rotation history | partial | no | partial | Field history shows prior crops (`src/_astro/src/components/game/crop-desk.tsx:1894-1912`, `src/_elysia/app/src/sessions/observation.ts:4689-4717`) but no pressure or grade from those years |
| Scout action | partial | yes | no | Generic scout tool in `src/_astro/src/game/action-catalog.ts:245-252`; desk hints at `src/_astro/src/components/game/pest-desk.tsx:1146-1168`; no scouting record surface |
| Spray dialog: product, mode of action, rate, window | no | partial | no | Triage opens a generic form (`src/_astro/src/components/game/pest-triage-wizard.tsx:225-231`); action fields carry only a rate minimum (`src/_astro/src/game/action-fields.ts:565-576`) |
| Honest "lowers vs protects only" line | no | no | no | Triage states `nothing is projected` (`pest-triage-wizard.tsx:305`); no effect line exists anywhere |
| Resistance warning + alternative mode | partial | partial | no | Resistance risk computed (`src/_astro/src/game/pest-plan.ts:406`, `pest-triage-wizard.tsx:201-205`), shown as a generic note, not a named alternative product |
| Spray window closed, disabled + reason | partial | no | no | Desk shows a closed-window note (`pest-desk.tsx:1154-1155,1865`); no disabled control carrying the reason |
| Pressure labelled an estimate with inputs | no | no | no | Outlook calls pressure `Observed` and compares to a threshold (`pest-desk.tsx:140-154`); no wet-day or rotation inputs shown |
| Grade / cure outcome at harvest attributed | partial | no | partial | Harvest attribution names causes but not a final loss number (`src/_astro/src/components/game/pest-desk.tsx:467-595`, `src/_astro/src/game/harvest-attribution.ts:146,180-213`); no cure state |
| Sale ticket reconciles blight quality once | no | no | partial | `reconcileTicket` compares net against posted cash only (`src/_astro/src/game/ticket-reconcile.ts:41-66`); no grade line |
| Back-to-back potato warning | partial | no | no | Field history lists crop years (`crop-desk.tsx:1894-1912`) but planting does not warn |
| Empty state | partial | n/a | n/a | `No pest records match` (`pest-desk.tsx:358-361`), not a teaching empty state |
| Season recap blight cost | no | no | no | No blight row in the recap (`src/_astro/src/game/season-recap.ts:461-616,916-964`) |
| Picker over id / no raw codes | no | no | no | Record ids in monospace (`pest-desk.tsx:378,405,1111`), raw `labelGateInputs` (`209-211`), snake_case prefills `field_id/beneficial_id` (`94-101,193-203`) |

## Gaps

- **The pressure number is anonymous.** `thresholdStatus` (`src/_astro/src/game/pest-plan.ts:147-191`) scans any field with a `pressure` or `threshold` key and outputs `above/near/below` with a ratio; it never knows the value is late blight, has no Low/Watch/High band and no confidence note.
- **Wet canopy never becomes a player number.** The only wetness value in the projection is a catalogue `leafWetnessThresholdHours` (`src/_elysia/app/src/sessions/observation.ts:4504-4508`); `pestDeskView` (`4430-4515`) omits consecutive wet days, canopy hours and the temperature band.
- **Rotation memory is not pressure memory.** Field history (`crop-desk.tsx:1894-1912`) lists crop years, but no prior-potato pressure or harvest grade is projected beside them, and the planting form has no back-to-back warning.
- **There is no spray decision surface.** `bestAction`/`confirm` in the triage (`pest-triage-wizard.tsx:207-231`) opens whichever spray-like tool is available; `sprayValues` (`136-157`) shows cost, efficacy, expected loss and resistance only — no product, mode of action, label rate, window day or effect statement.
- **"Protective, not curative" cannot be said.** `pest-triage-wizard.tsx:305` explicitly says nothing is projected, so a pass that leaves persisted pressure unchanged is indistinguishable from a broken game.
- **Harvest has no quality line.** `pest-desk.tsx:467-595` deliberately names causes without a loss number; `harvest-attribution.ts:146,180-213` has no blight quality factor or cure outcome.
- **The sale ticket does not carry grade.** `ticket-reconcile.ts:41-66` reconciles net against posted cash only; grade and dockage are not one line.
- **The recap makes no blight claim.** `season-recap.ts:795-801` declares no counterfactual was run; there is no rotated-versus-repeated row.
- **Raw identifiers reach the player.** Record ids (`pest-desk.tsx:378,405,1111`), lot/field/product ids (`525,527,535`), a factor id (`588`), snake_case prefills (`94-101,193-203`) and the raw `v6.labelGateInputs` (`209-211`) all bypass `toolLabel` (`src/_astro/src/game/tool-labels.ts:51-67`).

## Proposed UX

- **Blight card** on the Pest desk, one per potato field: a gauge with Low / Watch / High bands and the numeric pressure beside the band; a wet-canopy counter `6 wet days · 41 canopy hours · 12 °C band`; and a one-line source `3 mild wet days this week + potatoes here 2 years ago`. The whole card carries an `estimate` stamp because the value is weather-driven, with its inputs one expand away.
- **History strip** on the same card: tiles for each prior potato season with pressure at harvest and the grade it achieved, so rotation reads as memory rather than a penalty. A back-to-back planting chip warns in the planting dialog with the same reason.
- **Scout action** on the card: records visible symptoms and the threshold state, costs scouting (not spray), and is offered as the in-game check against the estimate. An unscouted field is marked, never silently assumed clean.
- **Spray dialog** in the shared `step | preview | receipt` shell (`src/_astro/src/components/game/action-dialog.tsx:115,474-506`): a field picker (name, acres, years since potatoes, pressure band), a product picker by name with mode of action on each option, a label-rate stepper bounded to min/max in `L/ha` or `kg/ha`, the window position `day 4 of 9`, cost and resistance state. Above Confirm, one honest effect line: `Pressure falls from High to Watch` **or** `This pass is recorded but does not lower stored pressure — it protects the canopy from further rise`. The second line must be selectable by the engine's real behaviour, never hidden.
- **Disabled spray** when the window is shut stays visible with `Window closed — reopens at flowering, estimated 6 days` on its face, and `Scout` remains enabled beside it (`action-dialog.tsx:846` is the existing disabled gate pattern).
- **Harvest summary** with a blight quality line itemised once, grade and cure outcome named, and a sale ticket (`grain-sale-wizard.tsx` / `receipt-celebration.tsx`) that repeats the grade and reconciles price with dockage.
- **Season recap** row comparing rotated and repeated fields where the engine publishes those runs; otherwise a `Not published` note, never a made-up difference (`season-recap.ts:795-801`).
- **Per-mode:** Guided Farm gets the card, history strip, scout, honest spray dialog and grade line; Manual keeps the schema form but gains the same rate bounds, window reason and persisted-pressure readout; the AI cockpit lists the pressure read, alert, spray call, persisted state and harvest grade as sober status rows with no effect animation.

## Data and server needs

- Project a named blight pressure band, the numeric pressure, its inputs (consecutive wet days, canopy hours, temperature band, prior-potato years) and an `estimate` flag from the engine into `pestDeskView` (`src/_elysia/app/src/sessions/observation.ts:4430-4515`), which currently carries only catalogue and threshold fields.
- Publish the persisted pressure before and after a spray, the window position and a `protectsOnly` flag, so the dialog's effect line cannot contradict settlement.
- Publish a blight quality contribution and cure outcome on the harvest record (`observation.ts:383,1067` currently projects grade as a lot field only) and a grade line in the settlement receipt (`observation.ts:914-942` projects net only; `lineItems`/`estimateStamp` are unpublished).
- Add a planting-time back-to-back potato warning to the observation's field history slice (`observation.ts:4685-4717`) so the dialog can warn before confirmation.
- Replace raw ids and `labelGateInputs` on the Pest desk with the existing humanising helpers (`tool-labels.ts:51-67`) and entity pickers.
- Privacy: product costs and field histories are farm data, not secrets; no operator credentials or model prompts should appear on the card.

## Accessibility

- Keyboard path: Blight card → Scout or Spray → product select → rate stepper → Review → Confirm, with Escape closing the dialog (discard guard when the rate changed) and focus returning to the Blight card.
- Bands are text plus icon plus colour; the numeric pressure is always shown beside the band; resistance and window position are text first.
- Units are consistent — days, canopy hours, °C, % pressure and dollars — with tabular figures and `aria-live="polite"` on the posted grade.
- Reduced motion: the gauge snaps to its value and the grade flips without a reel; existing reduced-motion rules already suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for late blight, canopy hours and cure via the glossary (`src/_astro/src/game/glossary.ts`).
- At 360 px the gauge, counter and dialog fields stack in one column with no horizontal overflow; product rows and Confirm are 44 px targets.
- Axe serious/critical clean with the spray dialog open; accessible names match the visible band, count and rate unit.

## Player mental model and learnability

- **Prerequisites:** moisture favours plant disease and potatoes are a susceptible crop.
- **Likely misconception:** "Spraying always lowers the disease number." The correction: a pass may protect the canopy and leave stored pressure unchanged — the dialog says which honestly — and harvest grade is the real settlement.
- **First success:** reading the pressure source line and predicting a rise after three wet days, then scouting to confirm it.
- **Teaching order:** wetness → pressure → band → scout → window → spray → grade → rotation.
- **Safe practice:** practice mode with a small potato field; scouting carries no spray cost and the first spray is previewed against the resistance check.

## Usability risks

- **Spraying below the threshold** — prevention: the card shows the threshold line and the cost of the pass against the pressure; recovery: the preview states the expected effect honestly rather than promising a drop.
- **A protective spray looks broken** — prevention: the effect line distinguishes `protects` from `lowers` before the pass; recovery: the harvest quality line and history show whether protection paid.
- **Trust risk: the pressure looks like a confirmed diagnosis** — prevention: label it a weather-driven estimate with its wet-day and rotation inputs; recovery: a scout record is the in-game check and the harvest grade settles what the estimate could not.
- **Rotation memory is forgotten between seasons** — prevention: the history strip sits on the card before planting; recovery: the planting dialog warns on back-to-back potatoes.
- **The spray button is disabled with no reason** — prevention: the disabled control carries `window closed — reopens at flowering, estimated 6 days` and Scout stays enabled; recovery: the refusal is journaled with the window state.
- **A missing readout is read as zero pressure** — prevention: `pressure not published`, never 0; recovery: the card keeps the wet-canopy counter readable.

## Emotional experience and pacing

- **Before:** watchfulness — the weather is doing something and the player suspects it.
- **During:** a tense, deliberate spray decision with a cost and a closing window, on a calm level-1 decision surface.
- **After:** the quiet satisfaction of a protected crop or the honest sting of a poor grade — never a shrug.
- **Peak and ending:** the peak is a timely spray inside the window; the ending is the graded sale that shows the season's worth. Remove panic-spraying pressure and hidden-number frustration.

## Juice and feedback moments

- **Pressure band rises after wet days** (level 2): the gauge steps from Watch to High with the band name spelled out and the source line updating; reduced motion: final band; sound: soft rain, opt-in.
- **Spray recorded inside the window** (level 2): the pass stamps on the card and the cost posts; reduced motion: static stamp; sound: a short spray hiss, opt-in.
- **Harvest grade posts** (level 3): the grade letter and the price settle together with the quality line itemised; reduced motion: final values; sound: one quiet, warm note, opt-in.
- **Scout record** (level 1): a plain row appears with symptoms and threshold state; reduced motion: static row; sound: none.

## Open questions

- Should pressure be a 0-100 number with bands, or bands alone with the number one layer down?
- How do we teach "the spray protects, not cures" without making spraying feel pointless?
- What visual makes rotation memory feel like memory rather than a penalty — tiles, a timeline, or a field-card chip?
- At what canopy-hour count does a Watch alert become useful rather than noisy?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation, ending in a receipt stage.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field readout shows wet-canopy days, prior-potato history and pressure before any treatment decision.
- [ ] Pressure is an estimate with its inputs, and a scout record is offered as the in-game check.
- [ ] The spray dialog states honestly whether the pass lowers stored pressure or only protects, and shows the persisted value afterwards.
- [ ] The harvest summary and sale ticket attribute the blight quality effect once, with grade and price reconciled.
- [ ] A back-to-back potato planting warns with the rotation reason before confirmation.
- [ ] No raw tool name, JSON, product id, field id or mode-of-action code appears; field and product are pickers.
- [ ] Rate is bounded to the label, unit-labelled and defaulted, with the reason written at the input when it clamps.
- [ ] The preview shows cost, window position and the honest effect line before Confirm; the receipt repeats the persisted pressure.
- [ ] Pressure is labelled an estimate everywhere; a missing readout is not shown as zero and an unscouted field is not assumed clean.
- [ ] At 360 px the card and dialog do not overflow, targets are 44 px, and axe is serious/critical clean with the dialog open.
- [ ] A test names the behaviour: the dialog distinguishes `lowers` from `protects` and the persisted pressure matches the receipt line.

## Core dependencies (out of scope)

- The blight pressure curve, quality factor, timing adjustment and cure outcome are engine calibration; the UI displays them and never recomputes them.
- Whether a spray or resistant variety mutates persisted pressure is engine behaviour; where it does not, the UI must say so rather than animate a fake drop.
- Pest settlement economics at harvest and the market price ladder are engine authority.
- Where the engine publishes no counterfactual, the recap shows only the actual season and labels any comparison as `Not published`.
