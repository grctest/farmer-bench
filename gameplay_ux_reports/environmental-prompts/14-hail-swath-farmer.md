# Hail swath - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/14-hail-swath-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. Hail exists as a catalog event, a per-field microclimate multiplier, a generic insurance cause and an alert threshold, but the swath geometry, the per-field damage card and the scout/replant/claim loop have no player-facing surface.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/14-hail-swath-farmer.e2e.ts` · 12 expected · 2 unexpected · 0 flaky · 228 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A hail day draws a directional swath from the wind, with fields marked inside, edge or… | gap holds | gap: the field block shows only a hail risk multiplier - no directional swath, no wind used, and no inside/edge/outside marks; the field-level and per-cell swaths are two independent formulas (HS-04), out-of-swath fields still take the 0.3 background share that equals the in-band edge (HS-02), and the exposure multiplier is a free caller-controlled dial (HS-03) [assertion: Error: expect(locator).toBeVisible() failed] |
| Each struck field shows its own intensity and stand loss, and fields outside the swath… | gap holds | gap: hailDamagePct and hailReplantRecommended are projected per field but never read - no intensity band and no stand loss appears per field; hailDamagePct is stored 0..100 but read as 0..1, so every hit clears the alert and replant thresholds (HS-01), zoned stands persist no hail damage at all (HS-07), and the alert's enabling tool shows no hail exposure (HS-11) [assertion: Error: expect(locator).toBeVisible() failed] |
| The response verbs are available per field and the severity drives the recommendation | gap holds | gap: no per-field Scout, Replant or Claim verb is grouped with the field, and the projected hail replant flag drives no recommendation; the unit bug makes severity unable to rank fields (HS-01) and three severity tables disagree (HS-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| Claim payout is labeled an estimate until the settlement receipt appears | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-14-h-42f9e-settlement-receipt-appears-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-14-h-42f9e-settlement-receipt-appears-/error-context.md) |
| The harvest summary attributes hail loss field by field | gap holds | gap: harvest attribution accepts only pest, disease, weed, wildlife or alert records - event kinds such as hail are excluded, and no lot carries a hail loss factor; field-specific intensity does reach physical quality and settled bushels, so the loss is real but unattributed (stage 6) [assertion: Error: expect(locator).toBeVisible() failed] |
| A replant or claim ends in an in-dialog receipt with the field, the cost or estimated… | gap holds | gap: no replant or claim receipt shows the field, the cost or payout and the stand before -> after with "Do another field" [assertion: Error: expect(locator).toBeVisible() failed] |
| The replant dialog preselects the struck field, shows seed on hand, and uses a bounded… | gap holds | gap: there is no per-field replant dialog - no preselected field, no seed-on-hand read and no bounded seed-rate stepper; the replant recommendation is driven by a mis-united damage value (HS-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| The claim dialog lists policies by coverage and deductible, never by policy id | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-14-h-88215-uctible-never-by-policy-id-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-016/environmental-prompts-14-h-88215-uctible-never-by-policy-id-/error-context.md) |
| A field whose intensity was not measured reads "not measured", distinct from "none -… | gap holds | gap: no per-field hail intensity is shown at all, so neither "not measured" nor "none - outside the swath" exists to be distinguished; even in the engine the out-of-swath background is priced exactly like the in-band edge (HS-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The swath map's text list is the accessible equivalent, the surface at 360 px has no… | gap holds | gap: there is no swath map and no text-list equivalent, and no replant dialog to axe-check; with two geometry authorities the map could not agree with the stand damage anyway (HS-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a field outside the swath shows zero damage with its reason… | gap holds | gap: there is no swath to be outside of and no per-field damage card, so zero damage with a reason and a scout confirmation cannot be shown; the background floor means an outside field is not actually priced at zero (HS-02) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Claim payout is labeled an estimate until the settlement receipt appears` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') resolved to 2 elements:.
- **New truth** - `The claim dialog lists policies by coverage and deductible, never by policy id` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Insurance claim') resolved to 2 elements:.



### Notes

- Strict-mode ambiguity in 2 tests: `getByText('Insurance claim')` matched 2 elements (the "Insurance claim" heading and the "Insurance Claim Cutoff" span).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Wind direction, field locations and the hail threat on one map before the storm.
- After a hail day, the directional swath drawn and each field marked inside, edge or outside with its own intensity.
- Per-field stand damage from the hail factor, harder-hit fields losing more and outside fields showing none.
- Response verbs per field - scout, replant, claim - driven by each field's number.
- Harvest and revenue settlement that reflect field-specific losses, and a recap of how placement changed the year.
- Field locations and exposure multipliers visible as the source of the differences.
- A threat cone labelled as a probability, and outside fields labelled genuinely undamaged rather than a hidden floor.
- Replant and claim dialogs with the struck field preselected, seed on hand, a bounded seed-rate stepper and policies listed by coverage and deductible, never by id.
- An in-dialog receipt for every replant or claim with stand before -> after and "Do another field".
- A text-list equivalent for the map, 44 px verbs, 360 px no-overflow and an axe-clean replant dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hail threat with wind direction | no | partial | no | `WeatherDayView` carries no hail flag; wind is shown only on the Manual weather card (`weather-card.tsx:80,99-103`) and the apiary weather tab (`apiary-desk.tsx:580-615`) |
| Swath geometry and field membership | no | no | no | The engine computes `hailSwathIntensity` (`agronomy.ts:1782-1801`); no projection or component exposes a stripe or inside/edge/outside |
| Per-field intensity and stand loss | partial | no | no | `hailDamagePct` is published in the stand outlook (`observe-views.ts:3871-3876`) and never read by the frontend |
| Exposure multiplier per field | partial | partial | no | `hailRiskMultiplier` is in the microclimate line on the Field desk (`field-desk.tsx:1289-1292`) |
| Response verbs per field | no | partial | no | Generic `scout_field` and `harvest_field` actions exist (`action-catalog.ts:240-248,260-268`); no replant or per-field claim flow |
| Claim with field loss attached | partial | partial | no | The claim wizard picks a cause from a fixed list including Hail (`insurance-plan.ts:48`; `insurance-claim-wizard.tsx:30-100`) with no field loss |
| Harvest summary attributing hail | no | no | no | Attribution only accepts pest, disease, weed, wildlife or alert records (`harvest-attribution.ts:8`); event records are excluded |
| Hail damage alert | partial | partial | no | `observe-alerts.ts:1329-1336` raises an alert at 20% hail damage pointing at `get_field_microclimate` |
| Replant recommendation | partial | no | no | `hailReplantRecommended` is projected at `observe-views.ts:3912` and unused in the UI |
| Active event card | partial | no | no | The Disaster desk lists the hail event with affected systems (`disaster-desk.tsx:66-155`), reachable only via the Office dialog (`office-dialog.tsx:260`) |
| Swath map with a text list | no | no | no | The farm board (`farm-board.tsx`) draws field blocks but has no weather overlay |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The per-field hail damage the engine projects (`observe-views.ts:3871-3876`) is invisible; `field-stand-card.tsx` shows pest pressure (`field-stand-card.tsx:179-190,386`) but neither hail damage nor the replant flag.
- The only hail-specific alert is a sentence in the journal (`observe-alerts.ts:1329-1336`); it names no field-level number, no intensity band and offers no verb.
- The microclimate multiplier is one line in a six-field board (`field-desk.tsx:1281-1293`) with no field location, so a player cannot connect it to the swath.
- The Disaster desk's event card has no per-field breakdown and no response verbs (`disaster-desk.tsx:66-155`).
- The claim wizard chooses a cause but attaches no field loss, and its payout preview is a generic policy plan (`insurance-claim-wizard.tsx:38-65`; `insurance-plan.ts:30-130`).
- No harvest line ever says which bushels hail took from which field; lots are listed by grade and moisture (`crop-desk.tsx:1426-1505`).
- The weather strip has no hail row at all (`weather-strip.tsx:95-159`), and the 7-day cells are temperature, rain and band only (`weather-strip.tsx:37-64`).
- No empty state teaches where the next storm would track; there is no map overlay to be empty.
- No replant dialog preselects the struck field or shows seed on hand; the seed desk exists but is a separate surface (`seed-production-card.tsx`).

## Proposed UX

- Add a **Hail watch** card to the Crop desk: a wind arrow with `from SW, 12 mph`, a hatched "possible path" cone, and a compact field list under it with each field's exposure multiplier and `in path / edge / outside`.
- **Swath overlay on the farm board:** after the event, the stripe is drawn across the field blocks; each tile gets a text label (`Elm field - heavy`, `North 40 - none`) and intensity is icon plus word, never colour alone.
- **Per-field damage card:** `Elm field · 40 ac · stand 78% -> 61%`, `loss 17% · 6,800 plants`, intensity band, and three buttons - Scout, Replant, Claim - with the recommendation driven by the loss number and a sort by loss.
- **Scout** confirms the measured stand and replaces the estimate with a text swap; a busy crew shows the next window instead of pretending.
- **Replant dialog:** field preselected and shown as `Elm field · 40 ac · stand 78%`, seed picker with on-hand stock, seed rate as a bounded `lb/ac` stepper defaulted to the original rate, over-draw blocking Review with the shortfall named and a buy path.
- **Claim dialog:** policies listed by coverage and deductible, the field loss attached, expected payout labelled an estimate with the deductible line, and the settlement receipt replacing it once settled.
- **Receipt** inside the dialog: the field, the seed and labour posted (or claim number and estimated payout), stand before -> after, `Do another field` and `Done`.
- **Harvest summary:** one line per field - `Elm field - hail 14% stand, 210 bu lost` - plus the total.
- **Empty state:** `No hail this season so far. The swath map shows where the next storm would track.` with the map still drawn from wind and field locations.
- **Progressive disclosure:** threat and wind first; the damage card and Scout early; Replant and Claim once multiple fields are hit; exposure multipliers after the first swath; placement comparison in the recap later.

## Data and server needs

- Publish swath geometry: the stripe (or field membership with intensity) from the engine's `hailSwathIntensity` computation, with the wind direction used, per field.
- Publish field locations and exposure multipliers in one payload the map can read; the multiplier is engine data the UI must not invent (`field-desk.tsx:1289-1292` shows it today).
- Surface `hailDamagePct` and `hailReplantRecommended` on the field/stand projection (`observe-views.ts:3871-3876,3912`) in the field card, not only in the stand outlook.
- Emit a per-field hail impact record with event id, field ref, intensity band, stand before/after and loss in plants and percent.
- Let the insurance plan quote a per-field expected payout and attach the loss record; settlement stays engine authority.
- Include event-kind records in harvest attribution, or emit a hail loss factor on the lot so the summary can attribute it (`harvest-attribution.ts:8`).
- Publish a threat cone as a probability with its basis, never a fixed path.

## Accessibility

- Keyboard path: Crop desk -> Hail watch -> field list -> damage card -> response verb; the map is never the only route, and the field list is the accessible equivalent.
- Intensity is icon plus word (`heavy`, `edge`, `none`), never colour alone; the tile's accessible name is its visible label.
- Losses use plants, percent and bushels with tabular figures; units always carry; estimates carry an estimate tag.
- Reduced motion: the swath appears complete and the damage count snaps; no sweep animation is required for meaning.
- At 360 px the map collapses to the field list with no horizontal overflow and the three verbs keep 44 px targets.
- Axe serious/critical clean with the replant dialog open; Escape closes it back to the damage card with focus restored.

## Player mental model and learnability

- **Prerequisites:** hail damages crops and storms move with the wind.
- **Likely misconception:** that a regional storm hits every field the same; the map and the per-field cards exist to show that position inside the stripe is what matters, and an outside field showing zero is the lesson.
- **First success:** seeing two neighbouring fields with different damage and understanding why.
- **Teaching order:** threat and wind -> swath drawn -> per-field intensity -> damage -> Scout -> Replant or Claim -> settlement.
- **Safe practice:** a practice run with a drawn swath over a spare field.

## Usability risks

- **A field is assumed damaged because the storm was nearby** - prevention: the card says `inside / edge / outside` explicitly; recovery: scouting confirms.
- **The claim payout is read as certain** - prevention: estimate tag with the deductible; recovery: the settlement receipt.
- **Replant is chosen on the worst-looking field rather than the worst number** - prevention: the damage card sorts by loss; recovery: the replant preview shows the break-even.
- **Fields outside the swath are suspected of hidden damage** - prevention: show zero with `outside the swath` and allow a scout to confirm; recovery: the scout's measured figure.
- **A field with a missing intensity read as undamaged** - prevention: `not measured` renders distinctly from `none - outside the swath`, with the last scouted figure if any; recovery: the scout verb.
- **Seed stock read as unlimited** - prevention: on-hand stock beside the seed picker and an over-draw blocks Review; recovery: the buy path from the same dialog.

## Emotional experience and pacing

- **Before:** watchful - a storm is coming and the map says where it might go.
- **During:** a sharp local hit as one field turns and the next stays clean, then focused triage.
- **After:** control - each field got a decision and the total is explained.
- **Peak and ending:** the peak is the swath landing with the field-by-field reveal; the ending is the settlement. Remove helplessness: there is always a scout, a replant comparison or a claim.

## Juice and feedback moments

- **Swath lands on the map** (level 2): the stripe sweeps once and each field tile settles to its intensity; reduced motion: final tiles only; sound: one muffled hail burst, opt-in.
- **Per-field damage posts** (level 2): each card's loss number settles in loss order; reduced motion: all at once; sound: none.
- **Claim settles** (level 3): the payout ticket counts to the net and the deductible line dims; reduced motion: final ticket; sound: one quiet stamp, opt-in.
- **Scout confirms** (level 1): the measured figure replaces the estimate with a small text swap.

## Open questions

- Is the stripe map legible to a student who has never read a weather radar?
- Should the swath edge be a hard line or a gradient, given intensity is per-field?
- How much of the exposure multiplier should be visible at the start?
- Is a claim worth simulating in year one, or is it a year-two verb?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A hail day draws a directional swath from the wind with fields marked inside, edge or outside.
- [ ] Each struck field shows its own intensity and stand loss, and outside fields show none.
- [ ] Response verbs are available per field and severity drives the recommendation.
- [ ] Claim payout is labelled an estimate until the settlement receipt appears.
- [ ] The harvest summary attributes hail loss field by field.
- [ ] A replant or claim ends in an in-dialog receipt with the field, the cost or payout and stand before -> after, plus "Do another field".
- [ ] The replant dialog preselects the struck field, shows seed on hand and uses a bounded unit-labelled seed-rate stepper.
- [ ] The claim dialog lists policies by coverage and deductible, never by policy id.
- [ ] A field with no measured intensity reads "not measured", distinct from "none - outside the swath".
- [ ] The swath map's text list is the accessible equivalent, the surface at 360 px has no horizontal overflow, and the replant dialog is axe serious/critical clean.
- [ ] A test names the behaviour: a field outside the swath shows zero damage with its reason and a scout can confirm it.

## Core dependencies (out of scope)

- Swath geometry, per-field intensity and the hail damage factor are engine computation; the UI displays them and never recomputes them.
- Whether field-specific hail is applied to stands and carried to harvest is engine behaviour; the UI reports the settled result.
- Insurance pricing and claim settlement are engine authority; the UI shows the estimate and then the receipt.
- Field locations and exposure multipliers are engine data; the UI may ask for them but cannot invent them.
