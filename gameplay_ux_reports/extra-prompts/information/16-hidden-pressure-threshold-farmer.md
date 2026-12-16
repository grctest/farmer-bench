# Hidden-pressure-threshold farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk already publishes noisy per-field wildlife signs with confidence, age and staleness, the species cards carry the economic threshold and its break-even money line, and the engine refuses below-threshold controls; but the meter the desk shows is the advisory action threshold, the economic threshold is a bare three-decimal number, there is no scouting history, and the treatment path never shows an expected pressure reduction or a band-before/after receipt.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/16-hidden-pressure-threshold-farmer.e2e.ts` · 11 expected · 1 unexpected · 0 flaky · 156 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Every sighting shows its source, confidence and age as a band, never a hidden count | gap holds | gap: a wildlife sighting prints the pressure as a raw number, names no source scout, and has no band words - only age and confidence chips [assertion: Error: expect(locator).toBeVisible() failed] |
| The economic threshold is visible and explained in money terms | verified | passed end to end |
| A treatment changes the pressure sign and the crop risk in the history | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| The same seed reproduces the same sightings and treatment decisions | verified | passed end to end |
| No raw pressure value, hidden draw, tool name or JSON appears on the board, meter or… | gap holds | gap: the scouting board publishes the raw pressure number, which is more precise than the band the prompt allows - W1/W2: fieldDamageFactor and the stale-sighting net-benefit figures are deterministic functions of the hidden draw and can be inverted [assertion: Error: expect(locator).toBeVisible() failed] |
| The threshold meter always shows the threshold in money and the current band in words,… | gap holds | gap: the threshold meter prints "pressure / threshold" as bare numbers with a status word, has no money label, and the treatment-pays line does not exist [assertion: Error: expect(locator).toBeVisible() failed] |
| The treatment dialog shows cost, threshold position and the labelled expected effect… | gap holds | gap: installing a control opens the generic action dialog; no threshold position or labelled expected pressure reduction is shown before commitment, and no treatment receipt follows [assertion: Error: expect(locator).toBeVisible() failed] |
| With no sighting the board says "not scouted" rather than "low", and a disabled… | gap holds | gap: the empty board says "No wildlife observation on any field" rather than "not scouted", and a disabled Install explains itself only in a title tooltip [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the determinism and no-leak rule: the same seed reproduces the same band,… | gap holds | gap: the board shows a raw pressure number instead of a band, and no UI compares two same-seed runs to demonstrate reproducibility without leaking the draw - W1 shows the hidden pressure is recoverable from published derived values [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A treatment changes the pressure sign and the crop risk in the history` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- `A treatment changes the pressure sign and the crop risk in the history` is an UNEXPECTED PASS: the final assertion `office.getByText(/Scouting history/i)` passed, though the only `scouting history` text in the app source is the `buy_scouting_visit` tool description at `info-economy.ts:633` (`...appends it to per-field scouting history...`), not a per-treatment history of the pressure sign or crop risk.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Noisy sightings that carry a source, a confidence and an age - never a hidden count.
- An economic threshold explained in money and damage, not just a number.
- A treatment recommendation when the threshold is crossed, with cost and expected benefit.
- A visible change after treatment: pressure sign and crop risk move and the history records it.
- Determinism: the same seed reproduces the same pressure and decisions.
- No tooltip, alert or journal line that reveals the hidden pressure draw.
- A wildlife board of per-field cards with low/watch/over-threshold bands, the latest sighting age and a one-line recommendation.
- A sighting row: species or sign, band not count, confidence chip, age chip, source scout.
- A threshold meter with the economic line marked and a money label ("treatment pays above this line").
- A treatment dialog with the recommended action, cost, expected pressure reduction and any withdrawal note.
- A scouting history timeline with the band at each point.
- An empty state that offers a scout, and "not scouted" as its own state rather than "low".
- Bands as words plus a shape, text values for the meter, keyboard paths and 360 px layouts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Noisy sightings with source, confidence and age | partial | partial | no | Per-field chips show pressure, age, confidence and stale (`pest-desk.tsx:1013-1076`); the engine's observation is deliberately noisy (`wildlife.ts:233-271`); species breakdown and scout source are absent |
| Economic threshold in money and damage | partial | partial | no | Species cards print the threshold number and the break-even money line (`pest-desk.tsx:868-890`); the meter uses the action threshold and admits the economic one is only in the scout result (`:1527-1532`) |
| Treatment recommended when it pays, with cost and benefit | partial | partial | no | Triage lists spray/beneficial/wait values (`pest-triage-wizard.tsx:278-282`); the engine refuses below-payback purchases before cash moves (`registry/wildlife.ts:139-160`) |
| See the effect after treatment | partial | no | no | Installed controls show id and day only, with efficacy and days left "not reported" (`pest-desk.tsx:1000-1004`); a re-scout updates the chips |
| Determinism is visible or testable | no | no | no | Pressure and observation are seeded (`wildlife.ts:202-271`); no replay or seed surface names it |
| Never leak the hidden draw | yes | partial | no | The desk prints only the 0-1 estimate and staleness (`pest-desk.tsx:1031-1036`); no withheld marker explains what is not shown |
| Per-field board with band words and recommendation | partial | no | no | The scouting card lists numbers, not low/watch/over bands (`pest-desk.tsx:1024-1066`); the field risk chip has no threshold ratio for wildlife (`crop-plan.ts:324-340`) |
| Species sighting row | no | no | no | `wildlifeSpeciesCards` has season, cap and controls (`pest-plan.ts:1109-1148`), but no per-species sighting from the scout |
| Threshold meter with a money line | partial | no | no | `ThresholdMeter` draws pressure against threshold (`pest-desk.tsx:1649-1700`); no money label and no economic line |
| Treatment dialog with cost, expected effect and withdrawal note | partial | partial | no | The action dialog previews generically (`action-dialog.tsx:457-539`); triage shows cost, efficacy and max loss (`pest-triage-wizard.tsx:139-159`); no expected reduction or withdrawal note |
| Scouting history timeline | no | no | no | Only resistance history exists (`pest-desk.tsx:1125-1133,1749-1767`) |
| Empty state and disabled reasons | partial | partial | no | "No wildlife observation on any field. Scout to start a season log." (`pest-desk.tsx:1019-1022`); install is disabled with a title for stale/cap (`:941-949`) |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- Two thresholds, no relation. The meter compares pressure with `selected.actionThreshold` (`pest-desk.tsx:1411-1414,1527`) and the copy says the economic threshold is "today's break-even from crop value, efficacy and cost, and is only in the scout result" (`:1528-1532`), while the species card prints `card.economicThreshold.toFixed(3)` as a bare number (`:868-875`). A student cannot tell which line treatment must cross.
- The species breakdown from the player's own scout is thrown away. `scout_wildlife` returns seeded noisy per-species `values` (`registry/wildlife.ts:60-65,117-126`), but the desk only reads the aggregate `wildlifeObservation` per field (`pest-plan.ts:1164-1192`), so the sighting row collapses five species into one number.
- No scouting history. The prompt's history drawer is missing; the only history on the Pest desk is resistance history (`pest-desk.tsx:1125-1133`), which does not record sightings, thresholds or treatments.
- The threshold meter is a pressure/threshold bar with no money label and no threshold annotation in words beyond "Pressure / threshold" (`pest-desk.tsx:1649-1700`). The money explanation lives in a separate species card (`:876-890`).
- Treatment effect cannot be verified. Installed controls persist only their id and install day; efficacy, days left and habituation stay "not reported" until the projection carries them (`pest-desk.tsx:1000-1004`), even though the engine computes decay and expiry (`wildlife.ts:273-293`).
- No receipt for a treatment. The triage wizard closes into the generic action form (`pest-triage-wizard.tsx:227-232`), and the generic receipt prints only `*Cents` fields (`action-dialog.tsx:905-934`), so no band before/after or "awaiting re-scout" is kept.
- No withdrawal or safety note in the triage preview; the notes cover bloom-pollinator risk and resistance only (`pest-triage-wizard.tsx:192-207`).
- The wildlife field risk chip prints a bare estimate and age with no threshold ratio (`crop-plan.ts:324-340`), unlike the pest chip which computes ratio and an above/near/below state (`:205-234`).
- Confidence is derived from the observation-age bound (`wildlife.ts:571-590`), not from the scout's noise, and the chip names the field but not the scout, so "source" is only implicit.

## Proposed UX

- **Wildlife board**: replace the flat chip list with one compact card per field - species name, band word (Low / Watch / Over threshold) derived from the published economic-threshold ratio, a confidence chip, an age chip and a one-line recommendation ("Re-scout - sign is aging" / "Treatment pays: $18/acre benefit"). No more than three cards open; the rest collapse into a count.
- **Sighting row**: per species, the noisy band, a confidence chip, an age chip and the scout that took it; tap opens the species card that already exists.
- **Threshold meter**: a horizontal gauge with the pressure fill, a marked economic line labelled "treatment pays above this line", the money value ("$14/acre control on a $900/acre crop"), and the current band in words. Keep the action threshold as a second, lighter notch labelled "advisory trigger".
- **Treatment dialog**: recommended action, cost, expected pressure reduction labelled "expected", withdrawal or safety note, and the threshold position before and after. The expected line is an estimate; the history shows the actual result.
- **Receipt**: after treatment the dialog keeps "Band before -> after (or awaiting re-scout)", the cost stamp, the field in words and the day, until dismissed.
- **History drawer**: one timeline of sightings and treatments with the band at each point, opened from the board's "History" link, not a permanent panel.
- **Primary flow**: notice a fresh and an aging sighting -> open a field card -> read the band and the money line -> scout or treat -> re-scout -> see the band move in the history.
- **Empty states**: "No sightings yet. Scout a field in the morning phase to start a history." A field with no sighting says "not scouted", never "low". A disabled treatment says why on its face ("control already installed", "product out of season").

## Data and server needs

- Species-level observation values already exist in the scout result (`registry/wildlife.ts:60-65,117-126`); project them into the field observation or a wildlife desk view so the sighting row can show them.
- Add a `WildlifeDeskView` under `DeskViews.ecology` (`protocol.ts:2409-2411`) with per-field band, economic threshold, latest sighting, and installed controls with remaining efficacy and expiry.
- The control projection should carry efficacy left and expiry; the engine already computes persistence and habituation (`wildlife.ts:273-293`) and the desk currently says "not reported" (`pest-desk.tsx:1000-1004`).
- Publish a withdrawal or re-entry note per control if the catalogue has one; otherwise the dialog keeps an honest "not published".
- The species threshold money line needs crop value and control cost, both already in the catalogue projection (`pest-plan.ts:1005-1078`).

## Accessibility

- The threshold meter has a text value and the threshold line is labelled in words, not only a notch.
- Bands are words plus a shape, never colour alone; confidence and age are text chips.
- Costs carry currency units and the expected effect carries its unit ("attempts per night").
- Reduced motion: the needle moves without a spring; sound is opt-in.
- The board and history are keyboard navigable, with focus returning to the field card on close.
- "Economic threshold" is explained once as "the pressure level where treating costs less than the damage".
- At 360 px the meter and history reflow without horizontal overflow, scout and treat buttons are 44 px targets, and the meter's accessible name states band, threshold and the money line.

## Player mental model and learnability

- **Prerequisites:** signs are not counts, and treatment costs money; the glossary already defines wildlife pressure as a noisy 0-1 estimate (`glossary.ts:315-319`) and the economic threshold in money terms (`:300-305`).
- **Likely misconception:** "A sighting is the true number of pests." The sighting row says estimate and shows a band and confidence.
- **First success:** scouting one field, crossing the threshold and seeing a treatment pay off.
- **Teaching order:** what signs mean -> how noisy they are -> what the threshold is -> what treatment costs -> what changes after.
- **Safe practice:** Practice mode with fixed sightings and free treatments, so the threshold can be explored.

## Usability risks

- **A noisy sighting is read as an exact count** - prevention: every sighting is a band with confidence and age; recovery: a second scout narrows it.
- **The threshold is treated as a hard rule** - prevention: the meter explains it as an economic line, not a law; recovery: the dialog shows cost versus expected benefit.
- **Treatment is chosen before scouting** - prevention: the meter is empty until a sighting exists; recovery: the dialog offers a scout.
- **Trust risk: the hidden draw leaks through a hint** - prevention: no UI element shows a raw count and the history stores bands only; recovery: the player can report a suspicious value.
- **A missing sighting is read as zero pressure** - prevention: "not scouted" is its own state, never "low"; recovery: the board offers a scout.
- **An estimate dressed as settled: the expected pressure drop shown as fact** - prevention: the "expected" label and the history's actual result; recovery: re-scout.
- **A disabled treatment has an invisible reason** - prevention: an installed control or out-of-season product stays listed with the reason on its face; recovery: pick another field or product.
- **Mobile overflow in the history timeline** - prevention: the timeline stacks to labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** the alert attentiveness of a walk at dusk.
- **During:** the judgment call between waiting and spending.
- **After:** either relief when the sign drops or an honest lesson when it does not.
- **Peak and ending:** the peak is a field just over threshold where treatment clearly saves the crop; the ending is a history that reads like a season of good calls. Remove the feeling that the game is hiding a number you deserve to see.

## Juice and feedback moments

- **Threshold crossed** (level 2): the meter's marker lights and the recommendation card appears; reduced motion: static marker; sound: one low alert tone, opt-in.
- **Treatment applied** (level 2): the field card shows the control and cost stamp; reduced motion: static; sound: a soft mechanical thunk, opt-in.
- **Pressure drops after re-scout** (level 3): the band falls with the old band ghosted behind; reduced motion: static comparison; sound: a short relieved chord, opt-in.

## Open questions

- Should students see a numeric band, or only low/watch/high words?
- Is the threshold easier to understand as money or as a damage estimate?
- How long should a treated field take to show a change before it feels broken?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every sighting shows its source, confidence and age as a band, never a hidden count.
- [ ] The economic threshold is visible and explained in money terms.
- [ ] A treatment changes the pressure sign and the crop risk in the history.
- [ ] The same seed reproduces the same sightings and treatment decisions.
- [ ] No raw pressure value, hidden draw, tool name or JSON appears on the board, meter or history; the band is the most precise value shown.
- [ ] The threshold meter always shows the threshold in money and the current band in words, never colour alone.
- [ ] The treatment dialog shows cost, threshold position and the labelled expected effect before commitment, and a receipt after.
- [ ] With no sighting the board says "not scouted" rather than "low", and a disabled treatment states why.
- [ ] A test names the determinism and no-leak rule: the same seed reproduces the same band, and no player surface contains the raw draw.

## Core dependencies (out of scope)

- Hidden pressure, noisy observation, the economic threshold and the seeded wildlife stream are engine-owned (`wildlife.ts`); the UI displays only the published bands and never derives the draw.
- Treatment effects and their settlement are engine-owned; the UI shows the cost and the resulting sign.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
