# Frost chain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/15-frost-chain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Frost appears as a nursery planting gate, a winterisation watch on the Water desk, a stand alert and a microclimate line, but there is no unified frost watch, no arming dialog with protection capacity, and no harvest-grade preview of the chain.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/15-frost-chain-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 271 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The planting gate blocks or conditions a tender crop with the reason and the crop list… | gap holds | gap: only the Nursery card gates a batch (with an override and a failed-stand risk) - the field plant action has no frost gate and no tender-crop list with hardiness is reachable; the kill path also keeps its own hardiness switch (-5 C for winter wheat/oats/barley/canola, -8 C for alfalfa/cover mix, 0 C otherwise) that disagrees with the shared table (FC-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forecast night lows are shown with a band and an estimate label, and the night receipt… | gap holds | gap: the Water desk shows single minimum temperatures with no band or estimate label, it is infrastructure winterisation rather than crop protection, and no night receipt exists; the paid guard is consumed the day after the night it was armed for (FC-01), its survival factor is an unconditional quality penalty (FC-02), forecasts use regional weather not the field microclimate (FC-05), and guard state is absent from the observation (FC-10) [assertion: Error: expect(locator).toBeVisible() failed] |
| Arming shows cost and capacity, and capacity exhaustion forces an explicit priority… | gap holds | gap: no protection method exists as an action, so there is no arming dialog with cost and capacity and no priority choice when capacity runs out; the engine does cap arms at MAX_FROST_ARMS_PER_NIGHT = 4 at 18,000 cents each, but resolved arms are never pruned and the 24-record invariant cap can end the season (FC-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| The harvest preview shows grade and price with and without frost before the player… | gap holds | gap: the harvest action has no grade preview, and the sale ticket names no frost grade gate - there is no with-and-without-frost comparison; the harvest gate also uses a private 5-crop tender list with a hardcoded 2 C threshold (FC-03), a coarse two-level quality risk (FC-08), and perennial-block harvest bypasses it entirely (FC-07). [assertion: Error: expect(locator).toBeVisible() failed] |
| The structural buffer's effect is bounded and stated on the receipt | gap holds | gap: the frost-pocket offset is a buried number with no band, no cap and no receipt that states what the buffer did; frostBufferC itself is a closed bounded table (greenhouse 4 C, high tunnel 2.5 C, nursery 1.5 C, cold frame 1 C), but it is not applied in the arm eligibility or outcome path (stage 6) [assertion: Error: expect(locator).toBeVisible() failed] |
| Arming ends in an in-dialog receipt with the fields armed, capacity before -> after and… | gap holds | gap: there is no arming dialog and no arming receipt with capacity before -> after and cost posted, separate from a night receipt; the armed guard cannot state an honest outcome because it protects the wrong night and penalizes the next one (FC-01, FC-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The arming dialog uses a field picker showing crop, acreage and hardiness, and a method… | gap holds | gap: no arming dialog exists, so there is no field picker with crop, acreage and hardiness and no method picker with cost [assertion: Error: expect(locator).toBeVisible() failed] |
| A field or method that cannot be armed is a disabled option with its reason written out | gap holds | gap: no arming options are rendered, so an unarmable field or method cannot be shown disabled with its reason [assertion: Error: expect(locator).toBeVisible() failed] |
| A missing hardiness value reads "not published", never as zero | gap holds | gap: hardiness is not in any projection, so there is no "not published" state for it - and no -0 °C to guard against either; the shared FROST_CROP_HARDINESS_C table exists but no tool publishes it (stage 1) [assertion: Error: expect(locator).toBeVisible() failed] |
| The arming dialog at 360 px has no horizontal overflow, is axe serious/critical clean,… | gap holds | gap: there is no arming dialog to reflow at 360 px, axe-check or close with Escape back to a Frost watch card [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: capacity exhaustion forces an explicit priority choice… | gap holds | gap: no capacity limit and no arming flow exist, so nothing can force a priority choice before Review; the per-night cap is 4 arms, but the unpruned records can hit the 24-record invariant and end the run (FC-06) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- One card reading the chain before acting: tender crop, stage, forecast night lows with a band, and each crop's hardiness.
- A planting gate that blocks or conditions a frost-tender crop at sowing, with the reason and the crop list reachable.
- Stand kill treated as real: a frost event mutating the stand through a frost factor, with the loss attributed.
- Protection armed from a forecast, consumed correctly overnight, and a clear "out of capacity" state.
- A structural buffer shown as a bounded benefit, not a magic shield.
- A harvest-grade settlement gate with the price effect on the sale ticket.
- Forecast lows as ranges, and an unavailable hardiness value shown as unavailable.
- An arming dialog with a field picker showing crop, acreage and hardiness, a method picker with cost, and capacity as a bounded read-only figure.
- An in-dialog arming receipt (fields armed, capacity before -> after, cost posted) kept separate from the settled night receipt.
- A priority choice when capacity is short, a capacity gauge announced as text, and a 360 px axe-clean arming dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Unified frost watch with night lows and band | partial | partial | no | The Water desk shows tonight and forecast minimums with a freeze-risk badge (`water-desk.tsx:1158-1184`); the weather strip shows per-day bands (`weather-strip.tsx:37-64`) but no frost row |
| Tender crops with hardiness | no | no | no | No hardiness value is projected or shown anywhere; the nursery gate uses a night low only (`nursery-card.tsx:192-213`) |
| Planting gate with reason | partial | no | no | The Nursery card states `Frost gate: an override is required at this low` with failed-stand risk (`nursery-card.tsx:192-203`); the field plant action has no gate |
| Stand kill with attributed loss | partial | no | no | `frostDamagePct` is published (`observe-views.ts:3874-3876`) and unread; an alert fires at 20% injury (`observe-alerts.ts:1338-1343`) |
| Arming protection with cost | no | no | no | No protection action exists; frost appears only as an input option (`action-fields.ts:285`) and a nursery override (`action-catalog.ts:1565`) |
| Capacity gauge | no | no | no | No protection capacity is modelled or shown |
| Structural buffer | no | no | no | Microclimate shows a frost-pocket offset (`field-desk.tsx:1289-1290`); no buffer or its cap |
| Harvest-grade preview with and without frost | no | no | no | The harvest action (`action-catalog.ts:260-268`) has no grade preview; sale tickets grade settled lots (`grain-sale-wizard.tsx:119-165`) |
| Forecast band labelled an estimate | partial | partial | no | Day bands render `p10-p90` (`weather-strip.tsx:50-54`); the frost watch shows single minimums (`water-desk.tsx:1160-1176`) |
| Frost warning to action | partial | no | no | `suggestions.ts:79-96,180-192` maps a frost alert to the spray action; hints mention the nursery gate (`hints.ts:35`) |
| Frost damage alert | partial | partial | no | `observe-alerts.ts:1338-1343`; pumpkin fruit-injury alert `observe-alerts.ts:1529-1548` |
| Perennial and equipment frost echoes | partial | partial | no | `perennial-desk.tsx:233-262` Frost watch badge; `equipment-desk.tsx:1379`; `machine-dossier.ts:1328-1333` |
| Insurance cause | partial | partial | no | Frost is one fixed cause (`insurance-plan.ts:49`) with no field loss attached (`insurance-claim-wizard.tsx:30-100`) |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- No single frost surface: the pieces are spread across the Water desk (`water-desk.tsx:1158-1184`), Nursery card (`nursery-card.tsx:192-213`), Perennial desk (`perennial-desk.tsx:233-262`) and Equipment desk (`equipment-desk.tsx:1379`).
- Hardiness is not in any projection, so the tender-crop list cannot be built and `hardiness -2 °C` cannot be shown.
- `frostDamagePct` and the pumpkin injury alert exist, but the stand card reads pest pressure, not frost (`field-stand-card.tsx:179-190`).
- The frost watch on the Water desk is infrastructure winterisation - `Winterise by day N` - not crop protection; mixing them under one title teaches the wrong model (`water-desk.tsx:1158-1184`).
- No protection methods (irrigation, covers, wind machine) exist as actions, so there is no arming, no capacity and no night receipt.
- The frost suggestion routes to `spray` (`suggestions.ts:94-96`), which is not a frost-protection verb.
- The microclimate frost-pocket offset is buried in a six-field board line (`field-desk.tsx:1281-1293`), with no band and no explanation.
- No harvest preview shows the grade today versus the grade if frost hits first, and the sale ticket never names a frost grade gate.
- No in-dialog receipt or priority choice exists because there is no arming dialog.
- No hardiness "not published" state exists; there is simply no field.

## Proposed UX

- Add a **Frost watch** card to the Crop desk: three night rows (`-2 °C (-4 to 0)`, estimate tag), a tender-crop list with hardiness, and a capacity gauge `2 of 4 fields can be protected tonight` as text plus a native progress element.
- **Planting gate banner** in the plant dialog: `Soybeans can be planted, but frost would kill them: last expected frost in 9 days (estimate).` with the crop list and a `plant anyway` verb that carries the risk into the preview.
- **Arming dialog:** field picker rows `North 40 · soybeans · 96 ac · hardiness -2 °C`, method picker `Covers · $18/ac`, capacity consumed as a bounded read-only figure with remaining capacity beside it, and the expected protection labelled an estimate.
- **Priority choice** when capacity is short: `Frost expected tonight: -3 °C. Capacity for 2 of 3 tender fields. Which two?` - an explicit two-of-three selection before Review, never random coverage.
- **Arming receipt** inside the dialog: fields armed, capacity before -> after, cost posted, `Arm another field` and `Done`.
- **Night receipt**, separate and settled: each armed field `protected` or `not enough capacity`, the temperature reached, and the stand outcome; the buffer line says what it did and its cap.
- **Harvest-grade preview** on the harvest card: `Grade today: 2 · if frost hits first: 3 · -$0.42/bu` before the player commits.
- **Disabled options stay listed:** `covers already armed here`, `no wind machine available`, `hardiness not published`, each with the reason and a link to the blocker.
- **Primary flow:** Crop desk -> Frost watch -> read nights and hardiness -> Arm -> choose fields under capacity -> Confirm -> arming receipt -> next morning night receipt -> harvest preview -> sale ticket.
- **Progressive disclosure:** watch and planting gate on one field first; arming and night receipt early; capacity and buffer mid game; harvest-grade preview and protected-vs-unprotected recap later; hardiness numbers after the first scare.

## Data and server needs

- Publish per-crop hardiness as a number or an honest `not published`, with the basis; never render a missing value as `-0 °C`.
- Publish the next three nights' lows as a band with an estimate basis (the DayCell band already carries `tMinC.p10/p90`; `weather-strip.tsx:50-54`).
- Publish protection capacity, methods with their costs, and per-night arm limits from the engine rules.
- Publish the night outcome per field (protected, failed, stand lost, buffer applied) as a settled receipt separate from the arming receipt.
- Surface `frostDamagePct` (`observe-views.ts:3874-3876`) and the frost alert reason on the field card.
- Publish the harvest-grade gate: grade with and without frost and the price delta, so the preview is settled engine values, not UI arithmetic.
- Attach the field loss record to an insurance claim instead of a bare cause list.

## Accessibility

- Keyboard path: Frost watch -> gate banner -> arming dialog -> field choice -> method -> confirm -> night receipt.
- Temperatures use °C with tabular figures and a text band; capacity is a number and a text bar (`2 of 4 fields protected`), never a bar value alone.
- Frost severity and grade changes use icon plus text, never colour alone.
- Reduced motion: the night receipt appears settled and the capacity gauge does not animate.
- At 360 px the arming dialog and gauge reflow to one column with no horizontal scroll and 44 px field rows.
- Axe serious/critical clean with the arming dialog open; each field option's accessible name includes the crop and hardiness its visible row shows; Escape returns focus to the Frost watch card.
- Plain 8th-grade copy; "hardiness" is explained as "how cold a crop can take".

## Player mental model and learnability

- **Prerequisites:** cold can hurt plants and forecasts are uncertain.
- **Likely misconception:** that any frost kills everything, or that armed protection is a guarantee; the hardiness list and the forecast band correct the first, and the night receipt with its honest outcome corrects the second.
- **First success:** arming two fields on a cold night and reading a receipt that says protected with the stand intact.
- **Teaching order:** frost watch -> planting gate -> stand kill -> arming -> capacity -> buffer -> harvest-grade gate.
- **Safe practice:** a practice run with a guaranteed mild frost where the worst outcome is a lesson, not a loss.

## Usability risks

- **The forecast low is read as exact** - prevention: every night shows a band and an estimate label; recovery: the night receipt uses the observed temperature.
- **Protection is assumed unlimited** - prevention: the capacity gauge is always on the card and the dialog names the fields left out; recovery: the priority choice.
- **The buffer is assumed to be a shield** - prevention: show its cap and its effect on the receipt; recovery: the receipt states what the buffer did.
- **A downgraded grade is blamed on the market** - prevention: the sale ticket names the frost grade gate; recovery: the harvest summary attributes it.
- **A protection method disabled with no visible reason** - prevention: it stays in the picker with `covers already armed here` or `no wind machine available`; recovery: the dialog links to the blocker.
- **A missing hardiness value read as zero** - prevention: `not published` renders distinctly and never as `-0 °C`; recovery: the stage and the forecast band still inform the choice.

## Emotional experience and pacing

- **Before:** quiet vigilance as the first cold nights appear on the watch.
- **During:** a tense evening deciding which fields to protect, then a held breath as the night passes.
- **After:** relief when the receipt says protected, and fair grief when it says the band was colder than expected - all honest.
- **Peak and ending:** the peak is the night receipt; the ending is the harvest grade. Remove helplessness: there is always a choice, even if it is a priority choice.

## Juice and feedback moments

- **Forecast low drops into frost range** (level 1): the night chip turns to a frost icon with text and the band, no alarm; reduced motion: static; sound: none.
- **Night receipt** (level 2): each field's line settles to protected or lost in order; reduced motion: all lines at once; sound: one soft cold-wind hush, opt-in.
- **Protection succeeds** (level 3): the stand stays green and the capacity gauge empties with a single fill animation; reduced motion: final state; sound: one quiet relief note, opt-in.
- **Harvest grade posts** (level 2): the grade chip lands on its final letter and the price line updates.

## Open questions

- Which is more legible: a per-night band or a single "frost risk" word with the band one layer down?
- Should the player be forced into the priority choice, or allowed to cover none and accept the loss?
- How much should a structural buffer feel like an upgrade versus a location choice?
- Is the harvest-grade gate teachable before the player has sold a graded lot once?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting gate blocks or conditions a tender crop with the reason and the crop list reachable.
- [ ] Forecast night lows are shown with a band and an estimate label, and the night receipt reports the observed outcome.
- [ ] Arming shows cost and capacity, and capacity exhaustion forces an explicit priority choice.
- [ ] The harvest preview shows grade and price with and without frost before the player commits.
- [ ] The structural buffer's effect is bounded and stated on the receipt.
- [ ] Arming ends in an in-dialog receipt with fields armed, capacity before -> after and cost posted, separate from the settled night receipt.
- [ ] The arming dialog uses a field picker showing crop, acreage and hardiness, and a method picker with cost, with no id typed.
- [ ] A field or method that cannot be armed is a disabled option with its reason written out.
- [ ] A missing hardiness value reads "not published", never zero.
- [ ] The arming dialog at 360 px has no horizontal overflow, is axe serious/critical clean, and Escape returns focus to the Frost watch card.
- [ ] A test names the behaviour: capacity exhaustion forces an explicit priority choice before Review.

## Core dependencies (out of scope)

- Frost kill, harvest-grade gating, hardiness values and protection outcomes are engine calibration; the UI displays them and never recomputes them.
- Whether the field buffer is packaged into the harvest gate is engine behaviour; the UI reports the settled grade.
- Protection capacity and per-night arm limits are engine rules; the UI shows them but cannot raise them.
- Forecast uncertainty is engine weather data; the UI must always show the band and never a false precise low.
