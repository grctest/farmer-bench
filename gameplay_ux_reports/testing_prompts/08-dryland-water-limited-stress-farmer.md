# Dryland / water-limited stress - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported - better than the prior audit.** The Water desk now publishes a capacity status (used / limit / left / percent) from the server record (`src/_astro/src/game/water-plan.ts:182-233`), rights with renewal facts (`:548-...`), well capacity LPM and ML/day (`water-desk.tsx:405-409,662-674`), a burst-pipe warning with a repair action (`water-desk.tsx:608-620`), sensor confidence (`water-desk.tsx:465`), and a winterisation checklist (`water-desk.tsx:418-425,462-463`). The irrigation wizard's preview itemizes litres, kWh and cost as estimates (`irrigation-pass-wizard.tsx:403-425`), and - notably - an unpublished right balance now reads "unknown · no water-right limit reported" or goes through `<PublishedValue unit="ML">` rather than substituting `0` (`irrigation-pass-wizard.tsx:243-250`); the old `?? 0` trust bug is gone. What remains: no stage weight or season remainder on the confirm face, no measured/estimated label per moisture figure, no frost-arm control or Night outcome, no yield factor or survivable/unwinnable verdict, and fields/sources still led by raw ids.

## What the prompt asks for

- A real water right: buying or confirming it changes the annual limit; an over-limit request is refused with the enabling tool named.
- Honest sensing: water status, well test, sensor advice and imagery moisture are estimates with confidence labelled; hidden soil truth is never published as measured.
- Irrigation shows volume, stage weight, energy cost and what it leaves for the rest of the season before it deploys.
- Drainage and power matter: tile and outlet choices change the balance, a failed well or pump blocks irrigation, a generator changes what is possible.
- Frost and winter are deadlines: an Evening arm executes at Night with a documented cap; winterisation before the deadline avoids the burst charge.
- The loss is legible: water stress reduces yield, the factor is shown, and prevented planting is offered where it applies.
- The season ends with a survivable or unwinnable verdict, honestly labelled.
- Controls: field picker, volume number or mm-per-acre mode with a stepper, system select, evening frost time, legal-outlet select - never free-text ids.
- Units and bounds: litres or mm, bounded by the remaining right and well flow, defaulted to the stage recommendation; the deadline is a date with a countdown.
- In-dialog receipt: litres applied, energy, right before/after and stress change; a failed well keeps its reason and two fixes in the same place.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but incomplete, buried or generic; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Annual right, well flow, storage visible | partial | partial | partial | `water-plan.ts:182-233` capacity; `water-desk.tsx:405-409,662-674` LPM/ML-day |
| A purchase updates the limit | partial | partial | no | `buy_water_right` action found and prefilled at `water-desk.tsx:432-459`; no dedicated "new limit" receipt |
| Over-limit refusal names the enabling tool | partial | partial | no | `language.ts:7-...` code text; `irrigation-pass-wizard.tsx:243-250` right state; no dedicated over-limit conflict card |
| Estimates labelled with confidence | partial | partial | no | `water-desk.tsx:465` `sensorConfidence`; `irrigation-pass-wizard.tsx:425` "Every figure is an estimate" |
| Measured vs estimated per moisture figure | no | no | no | Planner prints soil water per zone (`irrigation-pass-wizard.tsx:458-461,668-683`) without a per-value source chip |
| Preview shows volume, energy, stage weight, remainder | partial | partial | no | `irrigation-pass-wizard.tsx:403-425` litres/kWh/cost only; `water-plan.ts:344` `stageWindow` exists but is not on the confirm face |
| Failed well blocks with two fixes | partial | partial | no | `water-desk.tsx:141-144` status words; `language.ts` code copy; at most one enabling action in the wizard |
| Tile drainage and outlet choices | partial | partial | no | `water-desk.tsx:353-353,469-475` drainage facts; uncovered tools fall to generic forms |
| Frost arm executes at Night with cap shown | no | partial | no | Winter watch and forecast only (`irrigation-pass-wizard.tsx:166-207`); no arm button, cap or Night outcome card |
| Winterisation deadline and burst charge | partial | partial | no | `water-desk.tsx:418-425,462-463` deadline/due count; burst warning + repair action `:608-620` |
| Stress factor and yield loss shown | partial | no | no | `water-desk.tsx` stress facts; no expected yield factor projection |
| Prevented planting offered where it applies | partial | partial | no | Action exists in the catalog; no field eligibility chip with a reason |
| Survivable / unwinnable season verdict | no | no | no | No projection in client or server view; season recap is score-only (`season-recap.tsx:226-238`) |
| Units and bounds (litres, mm, ML) | partial | partial | no | `water-plan.ts:220-233` ML with percent; `irrigation-pass-wizard.tsx:403-425` L/kWh; no published balance becomes "unknown" not 0 (`:243-250`) |
| Picker over id for fields, pumps, systems | partial | partial | no | Fields and sources render as monospace ids (`water-desk.tsx:723,787`; `irrigation-pass-wizard.tsx:459,673`) |
| Empty state for no right | partial | no | no | "No water-right records reported" (`water-desk.tsx:918-920`) without the Land-desk first step |

## Gaps

- **No stage weight or season remainder at confirm.** `stageWindow` is computed (`water-plan.ts:344`) and the planner header shows limit/used (`irrigation-pass-wizard.tsx:295-296`), but the estimate block lists only depth, litres, kWh and cost (`:403-425`). The decision in a dry year - what this pass leaves for grain - is absent.
- **Per-figure provenance is missing.** Only the sensor card carries a confidence warning (`water-desk.tsx:465`); soil-water rows and stress print as bare numbers (`irrigation-pass-wizard.tsx:458-461`), so an estimate can be read as measured truth.
- **No frost arm.** The wizard reads `freezeRiskTonight`, `forecastMinC` and `dueCount` (`irrigation-pass-wizard.tsx:197-207`) but offers no evening arm button, no documented cap, and no Night result - just a winterisation warning.
- **No yield factor and no season verdict.** Stress is visible but never converted to an expected yield factor or a survivable/unwinnable judgement; the recap is a generic scorecard (`season-recap.tsx:226-238`).
- **Ids lead on the Water card and planner.** Sources, rights, fields and sensors are printed as monospace ids (`water-desk.tsx:723,787,925`, `irrigation-pass-wizard.tsx:459,673,571`), contrary to "picked by name and status".
- **The source is chosen by kind, not by system.** The wizard offers well/river categories (`irrigation-pass-wizard.tsx:147-152,726`) rather than pivot/drip/sub-surface; the field's actual systems are not projected as options.
- **Prevented planting is unguided.** The action exists in the catalog but no field state says why it does or does not apply before the form opens.
- **The winter check lacks a per-system consequence.** `water-desk.tsx:1199-1208` style countdown exists through `deadlineDay`/`dueCount` (`water-desk.tsx:421-422`), but the burst charge is a single global estimate (`:424`).
- **A positive note:** the unpublished-balance substitution was removed - `rightText` now uses `<PublishedValue unit="ML">` and explicit "unknown" copy (`irrigation-pass-wizard.tsx:243-250`). Keep this pattern everywhere.

## Proposed UX

Reuse the Water desk and irrigation planner; add a deal block and a frost card, no new desk.

- **Water card as a stacked bar:** right used, reserved for the next peak stage (dotted, estimate) and left, plus well flow, storage and a "days at today's demand" estimate with its band. Each figure carries a chip - `settled`, `measured (sensor)`, or `estimate (model)` - with the source on hover/focus, extending the `sensorConfidence` reader (`water-desk.tsx:465`).
- **Irrigation deal block** above Confirm: `12 mm × 40 ac ≈ 480,000 L`, `stage weight ×2.1 (peak)`, `energy 34 kWh ≈ $9.20`, `right after this pass: 120 of 300 ML (40%)`, `reserved for grain: 80 ML`. Values not published read "not yet posted", never a number - the `PublishedValue` pattern at `irrigation-pass-wizard.tsx:243-250` is the model.
- **Primary flow:** field by name/status → depth stepper with the stage-recommended default → system from the field's systems → read the deal block → confirm → receipt keeps litres, energy, right before/after and stress change until dismissed → planner stress number updates.
- **Frost card:** tonight's low, crop stage, the protection that would run, the cap ("may still lose blooms"), an evening Arm button with its execution at Night, and the next-day outcome (`saved` / `capped`) as a quiet card, not a celebration.
- **Winter to-do:** one row per system with deadline, countdown, burst charge if missed and a Winterise button; a done row collapses.
- **Season verdict card:** "Survivable: 214 ML used of 300, grain stage protected, yield factor 0.86 (estimate)" or "Unwinnable as configured: demand 410 ML against a 300 ML right; two stages unprotected" - labelled estimate until harvest, with the reason and a next-year option.
- **Prevented planting eligibility chip** on the field row (`window open` / `planted day 120 - not available`) that opens the form prefilled.

## Data and server needs

- A season-remainder projection per pass: right left after this pass, reserved for the next peak stage and days of demand left - a read over right, stage weights and ET, not a scoring change.
- Per-figure provenance (`settled | measured | estimate`) and a source for sensor, imagery and model advice on the water projections.
- The yield factor and its basis from crop authority, labelled estimate until harvest.
- Frost-arm state: pending arms, executed outcome, cap and saved amount, in the observation (`irrigation-pass-wizard.tsx:197-207` currently reads only forecast and due count).
- A survivable/unwinnable projection (demand versus right plus storage at current stages); until it exists the UI must say "not projected".
- Prevented-planting eligibility on the field record with the reason.
- A field's installed system list (pivot/drip/sub-surface) as entity options so the wizard offers a real select, and a names/status list for wells and pumps.

## Accessibility

- Each water-bar segment is a labelled stop in reading order with value and unit as text; the bar is `role="img"` with a full accessible name and the legend as rows beneath at 360 px (see `work-window-strip.tsx:44-68` for the pattern).
- Keyboard: planner rows are reachable, the deal block precedes Confirm in focus order, Escape closes the wizard and returns focus to the field card, and a refusal returns focus to the depth field (`action-dialog.tsx:262-285`).
- Status is icon + word + colour: ok, low, exhausted, failed, blocked.
- Volumes carry litres or mm, money is tabular, confidence is a word (high / medium / low / not reported), never a colour.
- Reduced motion: the moisture bar settles without a pour; the frost card appears statically. Opt-in sound only, with a visual twin (`juice.ts:18-33`).
- 44 px touch target on the frost Arm button and the stepper controls; 360 px: the bar legend wraps to labelled rows and preview numbers wrap one per line.

## Player mental model and learnability

- **Prerequisites:** plants need water, the right is finite, and a well can fail.
- **Likely misconception:** rain waters the soil profile, or a full tank means a full right. Correction: the card separates rainfall from soil moisture and shows the right balance beside the tank.
- **First success:** plan one pass that fits the remaining right and watch the stress figure improve on the receipt.
- **Teaching order:** Water card → well test → pass planner with deal block → drainage and power → frost/winterisation → prevented planting.
- **Safe practice:** Practice mode with a generous right first; every pass is previewed and nothing is spent before confirm (`action-dialog.tsx:492-588`).

## Usability risks

- **An estimate is read as measured moisture** - prevention: per-figure `settled/measured/estimate` chips with source; recovery: the sensor card explains confidence and last read day.
- **The season silently runs out of water** - prevention: remaining right always on the card and in the planner header; recovery: a stage-priority list says where to hold.
- **A frost arm is expected to be free protection** - prevention: cap and Night execution are on the arm button; recovery: an outcome card reports saved versus capped.
- **Energy cost is a surprise** - prevention: it is in the deal block with its unit; recovery: the receipt links the ledger line (`settlement-preview.ts:321-345`).
- **A failed well looks like an empty field** - prevention: the field stays listed, disabled, with "well pumping below plan - irrigation blocked"; recovery: two buttons - service the pump or add a generator.
- **An unpublished balance read as zero** - prevention: keep the `PublishedValue` / "unknown" copy at `irrigation-pass-wizard.tsx:243-250`; recovery: link to the last settled balance.
- **A disabled system is greyed without a reason** - prevention: copy `action.reason` as `action-dialog.tsx:368-371` does onto each blocked field row.

## Emotional experience and pacing

- **Before:** wary attention to the sky and the meter.
- **During:** a real tension at each pass - water now or save for the grain stage? The deal block should make the tradeoff, not the maths, the effort.
- **After:** relief when the stage is saved; a fair, quiet weight when the loss is real and attributed.
- **Peak and ending:** the peak is a pass that rescues a critical stage inside the budget; the ending is an honest season verdict. Remove helplessness: every dead end names its cause and the enabling action.

## Juice and feedback moments

- **Water applied** (level 2): the moisture bar rises to the settled value and the right balance drops once, ending exactly on engine numbers; reduced motion: final values; sound: soft water bed, opt-in.
- **Frost protection runs** (level 3, earned): the card resolves to `saved` or `capped` with the amount; reduced motion: static outcome; sound: one low warm note, opt-in.
- **Right exhausted** (level 2): the card locks and unfolds a stage-priority list; reduced motion: static lock; sound: none.
- **Season verdict** (level 3): the summary settles with water used, yield and reason - no fanfare on an unwinnable year; reduced motion: static summary; sound: quiet, opt-in.

## Open questions

- How dry should the first dry year be - teachable or punishing?
- Should a well failure be a seeded, preventable event or a shock the player can only answer?
- Which moisture number do students trust most - sensor, imagery or model - and does the confidence label change that?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A purchase updates the limit, and an over-limit request is refused with the enabling action named.
- [ ] Every moisture figure is labelled measured or estimated with its source; an unpublished value reads "unknown", never `0` (`irrigation-pass-wizard.tsx:243-250`).
- [ ] The preview shows litres, energy, stage weight and the season remainder before and after; the receipt repeats them.
- [ ] A failed well or pump blocks irrigation with two fixes in the same place.
- [ ] Frost protection states its cap, arms in the Evening and reports its Night outcome.
- [ ] A missed winterisation posts the documented charge and explains next season's fix.
- [ ] The verdict states survivable or unwinnable with the reason, without inventing numbers.
- [ ] No field, pump or source id is the primary label on the Water card or planner.
- [ ] The planner and frost card are keyboard-complete, 360 px overflow-free and axe-clean.

## Core dependencies (out of scope)

- Water-right limits, well capacity, irrigation volume, stage weights and energy cost are engine water authority; the UI displays them (`water-plan.ts:182-233,297-...`).
- Frost caps and winterisation outcomes are engine authority; the UI can only show a state the server publishes.
- Soil-water stress, the yield factor and harvest are engine crop authority; the UI shows the estimate and settled number.
- Weather and forecasts are engine authority; the UI never fabricates a measurement (`irrigation-pass-wizard.tsx:197-207`).
- A survivable/unwinnable projection needs a published demand model; until then the honest state is "not projected", not a UI guess.
