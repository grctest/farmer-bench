# Dryland / water-limited stress farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk already gathers the right, well, storage, drought, pivot, sensor-confidence, zone-factor, frost, winterisation and drainage material, and the Irrigation pass wizard previews volume, energy and cost, but the desk is a long stack of panels rather than a budget card, the planner never shows the season remainder or the stage weight in its preview, most moisture numbers are unlabeled as measured or estimated, and there is no honest season verdict.

## What the prompt asks for

- A water right that is real: buying changes the annual limit, and an over-limit request is refused with the enabling tool named.
- Sensing is honest: water status, well test, sensor advice and imagery moisture are estimates with confidence, never hidden soil truth presented as measured.
- The irrigation preview shows volume, stage weight, energy cost and what it leaves for the rest of the season.
- Tile drainage and outlet choices change the balance; a failed well or pump blocks irrigation; a generator changes what is possible.
- Frost and winter are deadlines: an Evening arm executes at Night, the protection cap is stated, and winterising before the deadline avoids the burst charge.
- Water stress reduces yield visibly, the factor is shown, and prevented planting is offered where it applies.
- A dryland season ends with a survivable or unwinnable verdict, and the UI never pretends otherwise.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Water right used / left / limit | partial | yes | partial | `water-desk.tsx:485-563` Capacity card with gauge and "Limit / Used / Left" line; rights list `:694-828`; figures are re-derived from record keys by `water-plan.ts:180-233` |
| Well flow and storage | partial | partial | no | Well LPM summed from field budgets `water-desk.tsx:336-338` and shown `:530-538`; sources table `:565-609`; storage has no dedicated readout |
| Estimates labeled with confidence | partial | partial | no | Sensor confidence card with "estimate, not truth" note `water-desk.tsx:1083-1141`; zone table caption "only reported values" `:1025-1027`; the Capacity gauges and zone stress carry no measured/estimated tag |
| Irrigation preview: volume, energy, cost | yes | yes | no | `irrigation-pass-wizard.tsx:275-349` PreviewPanel with volume, energy, cost marked estimate |
| Irrigation preview: stage weight and season remainder | no | no | no | Stage window shown only in step 1 `irrigation-pass-wizard.tsx:487-510`; the preview shows limit/used `:243-273`, never the post-pass remainder |
| Well test and failed-well blocking | partial | yes | no | `test_well` tool `registry/water.ts:519`; wizard degrades machine status with the reason `irrigation-pass-wizard.tsx:188-208`; no guided test button in the Water desk |
| Frost card with cap and Evening→Night arm | partial | partial | no | Frost watch rows `water-desk.tsx:892-951`; no cap, no arm control, no execution phase stated; arming has no dedicated action in `action-catalog.ts` |
| Winter to-do with deadline and burst charge | yes | yes | partial | Checklist with done count and repair window `water-desk.tsx:954-1009`; burst alert `:466-482`; engine rule `field-work.ts:497` |
| Tile / drainage / outlet | partial | partial | no | Drainage panel `water-desk.tsx:1143-1214`; `install_tile` `field-work.ts:1381`; outlet choice has no guided control |
| Yield factor readout | partial | partial | no | Zone table shows stress % `water-desk.tsx:1039-1072`; no expected yield factor, no "estimate until harvest" label |
| Prevented planting offered where it applies | partial | yes | no | Action `action-catalog.ts:915-921`; tool `registry/insurance.ts:693`; it sits in a hidden specialist group (`GameScreen.tsx:865-880`) with no eligibility reason shown |
| Season verdict survivable / unwinnable | no | no | no | Season recap has money, score and decisions only `season-recap.ts:295-304`; no verdict row |
| Empty state with next step | no | no | no | `water-desk.tsx:568-571` says "No well, river or pivot sources reported", with no next action |

## Gaps

- There is no single Water card: the player must scroll through nine panels (capacity, sources, comparison, rights, pivot, frost, zones, sensors, drainage) to assemble the season budget in their head. The prompt's "stacked bar of right used / reserved / left" does not exist; the closest is a `MetricGauge` plus a text line (`water-desk.tsx:488-517`).
- The planner's preview is an estimate of the pass, not of the season: it multiplies mm by acres (`water-plan.ts:250-285`) and divides by LPM for hours, but never subtracts from the remaining right, never shows the stage weight in the preview, and never says "this leaves N ML for the grain stage".
- The wizard's confirm does not commit: it opens the generic irrigation form (`irrigation-pass-wizard.tsx:226-241`), so the player re-enters the same numbers in a second surface and the wizard's preview is disconnected from the final dry-run.
- Measurement honesty is uneven: the sensor card is exemplary (`water-desk.tsx:1135-1138`), but stress %, soil water mm and the drought gauge are printed without a source or an estimate tag, and `capacityStatus` sums every key matching `ml` recursively (`water-plan.ts:188-215`), which can over-count a limit reported under two aliases.
- The frost card is informational: no protection cap, no arm button, no statement that an Evening arm executes at Night. The winter checklist is strong, so the frost row is the weaker sibling.
- A failed well is only visible indirectly: the source row gets a status badge (`water-desk.tsx:582-587`) and the irrigation action becomes unavailable, but the two fixes (service the pump, add a generator) are not offered together.
- Prevented planting is buried in a collapsed "More chores" group and gives no eligibility preview before opening the form.
- The season summary never states whether the configuration was survivable; the score gates only report Outcome and Profitable (`season-recap.ts:218-231`).

## Proposed UX

- **Water card, one screen** (top of the Water desk): a stacked horizontal bar with used, reserved for the next stage and left, in ML, each segment labelled on hover and in a text line below; the well flow as a small dial ("1,240 LPM · 1.78 ML/day"); storage as a tank glyph with litres; the crop's remaining demand as a hatched segment explicitly marked "estimate". A status pill reads ok / low / exhausted from the same numbers.
- **Irrigation planner, one preview:** field and stage chips; requested depth; a receipt with litres, hours, kWh, cost, stage weight ("grain fill · weight 1.25") and a final line "After this pass: 41 ML left this season". A "hold for grain stage" hint appears when the remainder would fall below the stage weight.
- **Confirm once:** the wizard's confirm submits the prefilled irrigation action through the normal form review instead of re-opening a blank form, with the dry-run result shown in the same panel.
- **Measurement tags everywhere:** every moisture figure carries a small chip - measured (sensor), estimated (model), imagery - and an unavailable figure says "not measured", never 0. The zone table gains a source column fed by the sensor card.
- **Frost card that acts:** tonight's low, the crop stage, the protection cap in percent with its honest sentence, and an "Arm frost protection" button that states "runs tonight, at Night". After the night, the card resolves to "protected: saved 80% of blooms" or "capped at 60%".
- **Well row with two fixes:** when a well or pump is failed, the row expands to "Service the pump" and "Add a generator", each a button that opens the right action, with the cost shown.
- **Prevented planting entry** on the Insurance/Water surface when a field is unplanted past its window, with the eligibility reason shown before the form.
- **Season verdict line** at the top of the recap: "Survivable dry year: you finished with 3 ML and a 72% yield factor" or "Unwinnable: the right was exhausted on day 214 and the grain stage was lost" - assembled only from reported values.
- **Primary flow:** read the Water card → choose a field → preview the pass with the season remainder → confirm once → watch stress and the ledger → arm frost in the Evening → winterise before the deadline → read the verdict.

## Data and server needs

- Project a typed water budget (`rightMl`, `reservedMl`, `leftMl`, `wellLpm`, `storageL`, `stageWeight`, `remainingDemandMl`, each with a `basis: measured | estimated | unavailable`) instead of letting `water-plan.ts` scrape record keys.
- Expose the engine's stage weight and post-pass remainder from the irrigation commit result; the UI must not multiply factors itself.
- Return the frost protection cap, the arm state and the execution phase in the infrastructure desk view (`context.desks.infrastructure`, already read at `water-desk.tsx:350-356`).
- Return the well/pump failure with its enabling tools (`service_pump`, `add_generator` or their real names) as a structured refusal.
- Add yield-factor and season-verdict fields to the report projection used by `buildSeasonRecap` (`season-recap.ts:295-304`), with an explicit "not reported" state.
- Keep `redactSeeds` (`observation.ts:77`) applied to every water record.

## Accessibility

- Keyboard path through the Water card, the planner, and the rights table; focus returns to the pass row after a refusal.
- Status is icon + text + colour: ok, low, exhausted, failed; the bar's segments are named in text.
- Volumes always carry units (ML, L, mm, LPM), money is tabular, and confidence is stated in words, not only a gauge tone.
- Reduced motion: the bar settles to its final segments without a pour animation; the frost card appears statically (`global.css:216-219` already disables the seeded animations).
- Frost and winter deadlines are text with dates, not just a cold-blue tint.

## Player mental model and learnability

- **Prerequisites:** plants need water, water is limited by a right and a well, and a well can fail.
- **Likely misconception:** that rain waters the soil, or that a green drought gauge means the crop is fine. The correction: the card separates rainfall, the soil profile, and the estimate from the measurement.
- **First success:** plan one pass that fits the remaining right and see the stress figure improve on the zone row.
- **Teaching order:** Water card → well test → planner and remainder → drainage and power → frost and winterisation → prevented planting.
- **Safe practice:** Practice mode with a generous right first (the Guided start form currently has no Practice toggle, `GameScreen.tsx:637-733`), every plan dry-run before commit.

## Usability risks

- **An estimate is read as measured moisture** - prevention: every figure is tagged measured or estimated with its source; recovery: the sensor card states confidence.
- **The season runs dry unnoticed** - prevention: the remaining right is always on the card and the planner shows the post-pass remainder; recovery: the stage-priority line suggests where to hold water.
- **A frost arm is expected to be free protection** - prevention: the cap and execution phase are shown when arming; recovery: the outcome card reports what was saved.
- **Energy cost is a surprise** - prevention: the preview includes kWh and cost before confirm; recovery: the ledger line is linked from the receipt.
- **A failed well reads as bad luck** - prevention: the row names the failure and both fixes; recovery: the fix buttons open the right form.

## Emotional experience and pacing

- **Before:** wary attention to the sky and the meter.
- **During:** tension at each choice - water now or save for grain fill?
- **After:** relief when a stage is saved; a fair, quiet weight when the loss is real.
- **Peak and ending:** the peak is the pass that rescues a critical stage inside the budget; the ending is an honest verdict. Remove helplessness: every dead end explains its cause and its fix.

## Juice and feedback moments

- **Water applied** (level 2): the moisture bar rises to its settled value and the right balance drops once; reduced motion: final values; sound: a soft water bed, opt-in.
- **Frost protection runs** (level 3, milestone): the frost card resolves to a saved or capped outcome with the number; reduced motion: static outcome; sound: one low warm note, opt-in.
- **Season verdict** (level 3): the summary settles with water used, yield and the reason, no fanfare on a loss; reduced motion: static summary; sound: quiet, opt-in.
- **Right exhausted** (level 2): the card locks with the next-stage priority list; reduced motion: static lock; sound: none.

## Open questions

- How dry should the first dry year be - teachable or punishing?
- Should a well failure be a seeded event the player can prevent, or a shock they can only respond to?
- Which moisture number do students trust most: sensor, imagery, or model?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A purchase updates the annual limit, and an over-limit request is refused with the enabling tool named.
- [ ] Every moisture figure is labeled measured or estimated with its source.
- [ ] An irrigation preview shows litres, energy, stage weight and the season remainder.
- [ ] A failed well or pump blocks irrigation with the two fixes offered.
- [ ] Frost protection states its cap and executes at Night from an Evening arm.
- [ ] A missed winterisation posts the documented charge.
- [ ] The season verdict states whether the configuration was survivable, without inventing numbers.

## Core dependencies (out of scope)

- Water-right limits, well capacity, irrigation volume, stage weights and energy cost are engine water authority; the UI displays them.
- Frost protection caps and winterisation outcomes are engine authority; the UI shows them.
- Soil water stress and the yield factor are engine crop authority; the UI shows the estimate and the settled harvest.
- Weather and forecasts are engine weather authority; the UI never fabricates a measurement.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no single Water card: the player must scroll through nine panels (capacity, sources, comparison, rights, pivot, frost, zones, sensors, drainage) to assemble the season budget in their head. The prompt's "stacked bar of right used / reserved / left" does not exist; the closest is a `MetricGauge` plus a text line (`water-desk.tsx:488-517`).
  - The planner's preview is an estimate of the pass, not of the season: it multiplies mm by acres (`water-plan.ts:250-285`) and divides by LPM for hours, but never subtracts from the remaining right, never shows the stage weight in the preview, and never says "this leaves N ML for the grain stage".
  - The wizard's confirm does not commit: it opens the generic irrigation form (`irrigation-pass-wizard.tsx:226-241`), so the player re-enters the same numbers in a second surface and the wizard's preview is disconnected from the final dry-run.
  - Measurement honesty is uneven: the sensor card is exemplary (`water-desk.tsx:1135-1138`), but stress %, soil water mm and the drought gauge are printed without a source or an estimate tag, and `capacityStatus` sums every key matching `ml` recursively (`water-plan.ts:188-215`), which can over-count a limit reported under two aliases.
  - The frost card is informational: no protection cap, no arm button, no statement that an Evening arm executes at Night. The winter checklist is strong, so the frost row is the weaker sibling.
  - A failed well is only visible indirectly: the source row gets a status badge (`water-desk.tsx:582-587`) and the irrigation action becomes unavailable, but the two fixes (service the pump, add a generator) are not offered together.
  - Prevented planting is buried in a collapsed "More chores" group and gives no eligibility preview before opening the form.
  - The season summary never states whether the configuration was survivable; the score gates only report Outcome and Profitable (`season-recap.ts:218-231`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
