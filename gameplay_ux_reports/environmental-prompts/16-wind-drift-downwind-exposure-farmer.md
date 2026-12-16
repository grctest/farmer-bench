# Wind drift and downwind exposure - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/16-wind-drift-downwind-exposure-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A spray-stop drift code with risk and tolerance reaches the Field desk, apiary drift geometry and neighbour standing are shown, and a complaint event exists, but there is no wind compass, setback ring, deposition split, spray-preview deal or complaint inbox that ties a complaint to its cause.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/16-wind-drift-downwind-exposure-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 271 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Wind speed in mph and direction are visible before a spray is confirmed | gap holds | gap: the Weather strip omits wind entirely even though the projection carries windMs and windDirectionDeg, and the desk never shows a direction or a speed in mph; the forecast has a point direction but no direction band (WD-08), the same degree value is read as "toward" by one leg and "from" by another (WD-01), and the observation geometry readout disagrees with settlement (WD-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| The setback ring scales with wind and follows direction on the map | gap holds | gap: the farm board has no weather overlay and no neighbour geometry, so there is no setback ring to scale or swing with the wind; the setback formula is real (base + max(0, windMs - 5) * 6) but its pivot is 5 m/s while the drift minimum is 5 mph (WD-10), and the readout hardcodes a 30 m buffer (WD-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| The spray preview splits target and off-target deposition and labels it as an estimate | gap holds | gap: the engine computes deposition but no projection or UI splits it into on-target and off-target, and no estimate label exists; the deposition leg and the complaint leg peak 180 degrees apart (WD-01), and at settlement the distance decay never falls below 0.5 (WD-03) [assertion: Error: expect(locator).toBeVisible() failed] |
| Neighbour exposure and complaint risk are shown before spraying, and a complaint's… | gap holds | gap: neighbour standing is a table of scores and bands with no bearing, distance, exposure band or complaint risk, and a complaint is a count with no standing delta; a drift complaint really does debit 6-9 standing points, but the two drift tolerances (0.35 at booking, 0.25 in the advisory tool) contradict each other (WD-04) and feedback into spray pricing is opt-in (WD-07) [assertion: Error: expect(locator).toBeVisible() failed] |
| Holding a spray is presented as a legitimate choice with its own cost | gap holds | gap: the action catalog offers the spray but no hold verb, so there is no legitimate choice with its own cost; once an order is active, rising wind or a shift toward a neighbour never pauses it (WD-06). [assertion: Error: expect(locator).toBeVisible() failed] |
| A spray ends in an in-dialog receipt with the settled target and off-target split, any… | gap holds | gap: the receipt stage exists, but it reports neither a settled split, nor a complaint, nor a standing delta, and offers no "Spray another field"; booking reads regional weather while settlement uses field weather, so the receipt cannot reconcile the decision it was shown (WD-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The preview shows the wind reading's age and the deal (setback, split, complaint risk,… | gap holds | gap: the spray preview never repeats the drift decision, the wind snapshot or its age, and shows no per-neighbour setback, split, complaint risk or standing deal; the tolerance behind the decision is not even single-valued (WD-04) and the readout uses a different geometry from settlement (WD-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| A stale wind reading is visibly aged and Confirm names the reading it will use | gap holds | gap: the wind reading is a single daily settled value - it has no age shown anywhere, and Confirm never names the reading it uses; even the forecast direction is a point with no uncertainty band (WD-08). [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing deposition figure reads "unavailable" with its reason, never 0% off-target | gap holds | gap: no deposition figure is shown at all, so a missing one cannot read "unavailable" with its reason; the settlement deposition is a real continuous value, but its distance term floors at 0.5 (WD-03). [assertion: Error: expect(locator).toBeVisible() failed] |
| The preview at 360 px has no horizontal overflow, is axe serious/critical clean, and… | gap holds | gap: there is no drift preview dialog with a wind deal to reflow, axe-check or Escape back to the field card. [assertion: Error: expect(locator).toBeFocused() failed] |
| A test names the behaviour: the receipt reconciles the preview estimate with the… | gap holds | gap: there is no deposition preview and no receipt to reconcile it with the settled value; the preview and the settlement would not even use the same weather object (WD-02) or the same distance curve (WD-03). [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Continuous wind: speed in mph, direction and trend, not a single "windy" badge.
- A setback ring around each downwind neighbour that grows with wind speed and swings with direction, drawn on the field map.
- Deposition split between the target field and off-target drift, labelled an estimate.
- A hold-or-proceed spray decision driven by the computed drift risk, not a binary gate.
- Neighbour exposure from distance and direction, and a complaint that changes community standing.
- The standing feedback loop made visible as a settled change, not implied.
- A spray preview that shows the wind reading and its age, the setback, the split, the complaint risk and the standing consequence before Confirm is live.
- An in-dialog spray receipt with the settled split, any complaint and the standing delta, plus "Spray another field".
- A stale reading visibly aged, a missing deposition figure reading "unavailable" with a reason, never 0% off-target.
- 360 px stacking, 44 px picker rows, axe-clean preview, Escape with focus restored to the field card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wind speed and direction | no | partial | no | The Manual weather card shows `wind N m/s` (`weather-card.tsx:80,99-107`); the apiary weather tab shows wind (`apiary-desk.tsx:580-615`); the Guided weather strip shows none (`weather-strip.tsx:95-141`) |
| Wind trend | no | no | no | No trend or sparkline anywhere; one reading per day (`observe-views.ts:2273-2274`) |
| Setback ring on the map | no | no | no | The engine has setback constraints (`application-constraints.ts:334-343,627`; `crop-interventions.ts:339`); the farm board has no overlay (`farm-board.tsx`) |
| Deposition split, target versus off-target | no | no | no | The engine computes deposition (`bees.ts:251`; `crop-operations.ts:1018`); no projection or UI shows a split |
| Drift risk and tolerance at the spray stop | partial | partial | no | The Field environment board prints `drift CODE · risk n / tolerance m` (`field-desk.tsx:1304-1313`) from the spray stop (`field-desk.tsx:1059-1123`) |
| Hold or proceed as a real choice | no | partial | no | The action catalog offers the spray but no hold verb (`action-catalog.ts:231-238`); a drift rejection is one generic line (`language.ts:157`) |
| Neighbour exposure card | partial | no | no | The Neighbours desk shows standing, band and complaints per neighbour (`neighbours-desk.tsx:124-149,406-456`) with no bearing or distance |
| Complaint with cause and standing delta | partial | partial | no | The standing strip counts complaints (`neighbours-desk.tsx:243-270`); the complaint event carries no wind or off-target replay in the UI |
| Spray preview with the deal | partial | partial | no | The action dialog has a deal block (`action-dialog.tsx:693-731`) and dry-run preview (`action-dialog.tsx:443-520`), but no drift fields |
| Spray receipt | partial | partial | partial | The receipt stage exists (`action-dialog.tsx:883-930`); it does not report a settled split or standing delta |
| Apiary drift geometry | partial | no | no | `driftExposureFactor` and `nearestTargetDistanceKm` with a basis line (`apiary-desk.tsx:180-183,776-804`; `apiary-plan.ts:19-76,189-337`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The weather strip omits wind entirely even though the projection carries `windMs` and `windDirectionDeg` (`observe-views.ts:2273-2274`), so the spray decision has no wind context on the Guided surface.
- The drift code, risk and tolerance are one sentence in the Field environment board (`field-desk.tsx:1304-1313`); there is no direction, no neighbour, no deposition and no age of the reading.
- No field map overlay exists; the farm board draws field blocks only (`farm-board.tsx`), so the setback ring has no home.
- The spray action asks for machine, operator, product and rate (`action-catalog.ts:231-238`); it never shows the wind snapshot the pass will use.
- The spray stop's drift decision is published per field (`field-desk.tsx:1108-1123`) but not repeated in the spray preview, so the player cannot see it at the moment of commitment.
- Neighbour standing is a table of scores and bands (`neighbours-desk.tsx:406-456`); a complaint is a count with no field, wind at the time, off-target estimate or standing delta.
- Apiary drift geometry is a good pattern confined to the hive tab (`apiary-desk.tsx:776-804`), not connected to spraying.
- The generic drift rejection copy (`language.ts:157`) names no mph, no neighbour and no next window.
- No hold verb, so there is no legitimate choice with its own cost.
- No stale-reading treatment, because the reading is only a daily settled value.

## Proposed UX

- **Wind compass** on the Spray desk and the field card wind block: an arrow with `from SW, 12 mph`, a gust band and a small trend sparkline; the arrow is an icon, never the only channel.
- **Setback ring** around each downwind neighbour on the field map, captioned with metres and `grows with wind, swings with direction`; the ring is also a table row `Elm farmhouse · NE · 240 m · setback 180 m`.
- **Spray preview dialog**, the centre of the flow: field and product pickers (`North 40 · 40 ac`, `Captan 80 · label 2 lb/ac`), a read-only wind row `from SW · 12 mph · read 6 min ago`, the deposition bar split into on-target and off-target with both numbers and an estimate tag, the neighbour exposure row, and the deal block with complaint risk and standing consequence.
- **Confirm vs Hold:** Confirm is enabled with the deal shown; Hold queues the order with a chip for the next acceptable window and states the cost (`missed today's window; next calm window +2 days`).
- **Receipt** inside the dialog: the settled target/off-target split, any complaint and the standing delta (`-4 standing`), `Spray another field` and `Done`.
- **Neighbour exposure card:** each neighbour with bearing, distance, exposure band and complaint risk, plus what a complaint would change.
- **Complaint inbox:** one card per complaint with the field, the wind at the time, the off-target estimate and the standing delta; opening it replays the cause and the path back.
- **Standing ledger:** current standing, recent changes and the operations they affect, in plain language.
- **Empty state:** `No drift complaints this season. Wind is the risk to watch: the plume shows where the spray would go before you confirm.`
- **Progressive disclosure:** one field and one far neighbour on a steady wind first; a close neighbour and shifting wind mid game; several neighbours and a standing history later.

## Data and server needs

- Publish the wind snapshot used by the pass with its direction, speed, gust band, trend and age; the projection already has `windMs` and `windDirectionDeg` (`observe-views.ts:2273-2274`), the age is new.
- Publish the computed setback distance per neighbour and the deposition split (target and off-target) as engine values with an estimate basis.
- Publish neighbour geometry (bearing, distance) with each standing record so the map and card agree.
- Publish complaint cause records linking event id, field, wind at the time, off-target estimate and standing delta.
- Publish the standing consequence of a complaint as a settled delta after settlement, and an expected band before.
- Keep label and settlement authorities separate: the receipt shows the settled value, the preview the estimate.

## Accessibility

- Keyboard path: field -> wind block -> Preview -> Confirm/Hold, with focus trapped in the preview and restored on close.
- Direction is text plus arrow (`from SW`), never the arrow alone; target and off-target use pattern as well as colour.
- Numbers carry units (mph, metres, %) with tabular figures; estimates carry an estimate tag and a different weight.
- Reduced motion: the plume and compass snap to the current reading with a short highlight.
- At 360 px the preview stacks the deposition bar, the setback caption and the deal block above a sticky footer with no horizontal overflow, and every picker row is at least 44 px tall.
- Axe serious/critical clean with the preview open; Escape closes it back to the field card with focus restored, and the compass's accessible name is the text reading (`from SW, 12 mph`), never the arrow alone.
- Plain copy: "setback", "deposition" and "off-target" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** spray droplets travel with the wind, and the neighbour downwind is the one at risk.
- **Likely misconception:** "low wind means no drift"; direction and distance matter as much as speed, and the preview's split breaks that assumption with a number.
- **First success:** choosing a window where the plume stays on the field and the neighbour card drops to low risk.
- **Teaching order:** wind compass -> setback ring -> deposition split -> neighbour exposure -> complaint -> standing.
- **Safe practice:** a practice run with the first neighbour far away and a steady wind; the first real complaint is previewed as a "what if".

## Usability risks

- **The arrow is read as "wind goes this way"** - prevention: the caption says `from SW` and the plume is drawn from the field toward the neighbour; recovery: the neighbour card repeats the bearing in words.
- **One wind reading is trusted for the whole pass** - prevention: show the reading's age and trend; recovery: the receipt shows the wind actually used.
- **The deposition estimate is read as settled** - prevention: estimate styling, the wind snapshot and a "may differ at settlement" note; recovery: the receipt reconciles it.
- **A complaint looks arbitrary** - prevention: the complaint card replays wind, direction, distance and off-target amount; recovery: the standing history shows the cause and the path back.
- **A stale wind reading trusted as current** - prevention: the reading shows its age, greys past a threshold, and Confirm names the age it uses; recovery: the receipt reports the wind actually used.
- **A missing deposition value read as zero off-target** - prevention: `Deposition unavailable` with the reason, never a 0% off-target slice; recovery: the spray can be held without penalty until a figure publishes.

## Emotional experience and pacing

- **Before:** focused optimism - the tank is full and the forecast has a gap.
- **During:** a held breath as the wind veers; the preview numbers are the tension.
- **After:** either the clean satisfaction of a plume that stayed home, or the sting of a complaint with a clear cause.
- **Peak and ending:** the peak is the deposition bar settling with the neighbour still green; the ending is the standing ledger at season close. Remove guilt without explanation - every consequence names its cause.

## Juice and feedback moments

- **Wind compass settles on a reading** (level 1): the needle eases to the value while the mph counts to the final number; reduced motion: final needle and number; sound: none.
- **Deposition plume preview** (level 2): the plume bends toward the neighbour and the off-target slice grows with a soft colour shift; reduced motion: static split bar; sound: a faint wind bed, opt-in.
- **A complaint is filed** (level 2): the complaint card lands in the inbox with the standing delta counting down; reduced motion: final delta; sound: one low note, opt-in.

## Open questions

- Is continuous wind wobble teachable, or does it make the spray decision feel random?
- Should neighbour complaint risk read as a band or as a single labelled number?
- How much standing detail stays legible before the community system becomes a second spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Wind speed in mph and direction are visible before a spray is confirmed.
- [ ] The setback ring scales with wind and follows direction on the map.
- [ ] The spray preview splits target and off-target deposition and labels it an estimate.
- [ ] Neighbour exposure and complaint risk are shown before spraying, and a complaint's standing delta after.
- [ ] Holding a spray is presented as a legitimate choice with its own cost.
- [ ] A spray ends in an in-dialog receipt with the settled split, any complaint and the standing delta, plus "Spray another field".
- [ ] The preview shows the wind reading's age and the deal (setback, split, complaint risk, standing) before Confirm is live, with field and product as pickers.
- [ ] A stale wind reading is visibly aged and Confirm names the reading it will use.
- [ ] A missing deposition figure reads "unavailable" with its reason, never 0% off-target.
- [ ] The preview at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape closes it with focus restored to the field card.
- [ ] A test names the behaviour: the receipt reconciles the preview estimate with the settled deposition.

## Core dependencies (out of scope)

- Continuous drift setback, deposition and complaint risk are engine models; the UI displays their values and never recomputes them.
- Community standing settlement after a complaint is engine-owned; the UI attributes and explains it.
- Where label and settlement authorities disagree, the receipt shows the settled value; the UI never invents a number.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
