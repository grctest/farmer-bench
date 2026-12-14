# Summer heat spike - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/79-summer-heat-spike-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the seeded spike really lifts daily maximum and minimum temperatures and the heat reaches crops, herds and workers, and heat alerts already fire for flowering fields and livestock, but the dashboard has no probability chip, uplift band, three-front panel, per-front mitigation preview, spike-day report or counterfactual note.

## What the prompt asks for

- Read the odds: the spike's probability and uplift band disclosed before the hot day, as a range with an estimate label.
- See the trigger honestly: the seeded draw adds the published maximum and minimum uplift only on eligible summer days, and a day without the spike stays normal.
- Feel it reach the crop: the higher maximum changes flowering heat loss and final grade on the affected field, attributed to the day.
- Feel it reach animals and people: heat load and crew heat risk rise through documented bands, each with an enabling mitigation.
- Settle the difference: the year's result versus an honest counterfactual, or an honest statement when no comparison seed was run.
- Never fake precision: the spike is a probability and a band, the forecast is a range, the loss report uses settled values.
- Screens: Heat spike chip, three-front panel, spike day report, mitigation dialog, season recap, empty state.
- Warnings: spike possible, uplift at the top of the band, a flowering crop in the hot window, herd water low, crew hours over the heat limit.
- Accessibility: keyboard path from Weather strip to report, °C with tabular figures, bands as text ranges, a linear list view of the three fronts, reduced motion, plain words for "uplift", "heat load" and "counterfactual".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat spike outlook chip: probability and uplift band, labelled estimate | no | partial | no | Published as `spikeProbabilityBand` (`observe-views.ts:830-836,1848-1861`, constants `551-553`); no frontend consumer (`grep` finds none); `get_weather_forecast` can return bands (`observe.ts:496-540`) |
| Honest trigger: seeded draw on eligible summer days, no spike on other days | partial | partial | no | `heatSpikeUpliftC` draws once per day for months 6-8 (`weather.ts:1340-1351`) and applies `tMax += uplift`, `tMin += 0.4*uplift` (`:1401-1403,1947-1949`); the UI shows only resulting temperatures (`farm-summary.tsx:83-89`) |
| Crop front: flowering heat loss attributed to the day | partial | partial | no | `crop:flowering_heat` alert names hot flowering days (`observe-alerts.ts:1264-1272`); `heatStressFactor` is engine math (`yield.ts:112-184`, `agronomy.ts:1605`); no per-day attribution |
| Livestock front: heat load band with mitigation | partial | partial | no | THI, heat-band and danger are published per herd (`observe-views.ts:3551-3568`); the farm board shows "Heat danger" (`farm-board.tsx:100-106`) and the herd flag (`entity-choices.ts:106`); water action exists (`action-catalog.ts:225-233`) |
| Crew front: heat risk band and hours mitigation | partial | partial | no | `heatInjuryFactor` from 32 °C (`safety-system.ts:69-77`); `heat_stress` injury kind (`labor-system.ts:309`); `rest_worker` exists as a raw tool (`labor.ts:830`); no crew heat UI |
| Mitigation dialogs with cost and estimated relief | partial | partial | no | `irrigate` action (`action-catalog.ts:125-131`) and herd water are generic forms; no relief estimate or residual risk |
| Spike day report: realized max/min and losses per front | no | no | no | `DayRecapDialog` shows cash and message deltas only (`feedback.ts:76-120`, `day-recap-dialog.tsx:23-58`) |
| Season recap with settled result and honest counterfactual note | no | no | no | `SeasonRecap` has summary, money, score and decisions (`season-recap.ts:17-39`); the runner has no heat-spike lens (`lifecycle-drivers-environmental.ts:831-890`) |
| Forecast as a band, never a false point | partial | yes | no | Field outlook shows a band with an uncertainty label (`field-stand-card.tsx:69-95,133-145`, `observe-views.ts:3180-3209`); the header weather line is a point (`farm-summary.tsx:83-89`) |
| Accessibility: keyboard path, °C tabular, text bands, linear front list, reduced motion, plain words | partial | partial | no | Generic forms are keyboard operable; no heat components exist and the glossary has no "uplift" or "counterfactual" entry |

Legend: yes = fully supported for that mode; partial = some support with a named gap; no = not supported.

## Gaps

- `spikeProbabilityBand` is already in `desks.infrastructure.derived` (`observe-views.ts:830-836`) but nothing in `components/game/` reads it.
- No heat-spike chip or three-front panel exists; heat information is scattered across alerts, the farm board and the herd flags.
- The spike's contribution is never attributed: the weather line shows final temperatures only (`farm-summary.tsx:83-89`), so the player cannot tell a spike day from a hot day.
- Mitigations are generic forms with no estimated relief, residual risk or front linkage (`action-catalog.ts:125-131`).
- There is no crew heat surface at all: the heat-injury factor and `rest_worker` are engine/tool facts with no Guided representation (`safety-system.ts:69-77`, `labor.ts:830`).
- The day recap has no per-front loss lines (`feedback.ts:76-120`), and the season recap has no counterfactual section.
- The probability copy must be careful: the engine draws 5% per day in June-August (`weather.ts:219,1340-1351`), so "about 1 in 4 summers" would be dishonest - the chip has to say what the number means.

## Proposed UX

- **Heat spike chip (Weather strip):** "Heat spike possible: 5% per June-August day, +5 to +9 °C" with a hatched band, never a single degree, plus a tooltip explaining that the season odds compound over many days.
- **Three-front panel:** three cards side by side - Flowering crop (stage, heat outlook), Herd (heat band), Crew (heat band and hours) - each with one mitigation verb and an unmanaged flag.
- **Mitigation dialog:** cost, expected relief as an estimate, residual risk and the front it protects; "Irrigate Elm field" and "Water the herd" reuse existing actions, "Shorten crew hours" uses `rest_worker`.
- **Spike day report:** "Maximum 38 °C (+5), minimum 26 °C (+4)" with the resulting lines: grain-set loss on Elm field, herd intake down, one crew heat incident risk raised.
- **Season recap:** settled lines plus "No counterfactual seed was run" when that is true.
- **Empty state:** "No heat spike this summer so far. The outlook updates as the season is drawn."
- Progressive disclosure: new players get the outlook and the crop front first, then crew, then herd, then multi-front budgeting.

## Data and server needs

- Consume `spikeProbabilityBand` from the infrastructure desk (`observe-views.ts:830-836`, passed bounded at `observation.ts:627`, typed `unknown` at `protocol.ts:937`).
- Publish the per-day uplift actually applied (`heatSpikeC` in `weather.ts:1401-1403,1947-1949`) in the weather observation so the day report can say "+5 °C" without recomputing the draw.
- Attribute crop loss to the spike day: the flowering-heat alert already carries hot days (`observe-alerts.ts:1264-1272`); add the settled loss line from the harvest/settlement record.
- Publish the crew heat band from `heatInjuryFactor` (`safety-system.ts:69-77`) alongside herd THI (`observe-views.ts:3551-3568`).
- Add a heat-spike counterfactual lens to the runner or keep the "no counterfactual was run" note; the UI must never compute a difference itself.
- Forecast bands already exist (`field-stand-card.tsx:69-95`, `get_weather_forecast` at `observe.ts:496-540`); no new route is needed.

## Accessibility

- Keyboard path: Weather strip -> heat chip -> front panel -> mitigation dialog -> confirm -> spike day report.
- Temperatures in °C with tabular figures; bands written as text ranges; severity as icon plus word.
- The three-front panel has a linear list view for screen readers, front by front.
- Reduced motion: the uplift chip appears statically; loss numbers snap.
- Plain copy for "uplift", "heat load" and "counterfactual", each explained on first use with glossary entries.

## Player mental model and learnability

- **Prerequisites:** the student knows hot weather can hurt plants, animals and people.
- **Likely misconception:** a spike is a certain extra temperature every day, or animals and crew are unaffected if the crop looks fine - the hatched band corrects the first, the three-front panel the second.
- **First success:** seeing one spike day hit all three fronts and choosing one mitigation that visibly helps.
- **Teaching order:** probability -> uplift band -> crop -> crew -> herd -> mitigation -> settlement.
- **Safe practice:** practice mode with a guaranteed spike and free mitigations.

## Usability risks

- **The spike is treated as certain once the season is hot** - prevention: a probability chip stating its unit ("per summer day"), not a countdown; recovery: the season's draw result.
- **The uplift is read as exact** - prevention: a band on the chip and the report, with the settled value only after the day; recovery: the day report.
- **One front is managed and the others forgotten** - prevention: the three-front panel shows every front together with unmanaged fronts flagged; recovery: the spike day report names each.
- **Trust risk: the recap overclaims a loss difference** - prevention: "no counterfactual was run" when true; recovery: only settled numbers are shown.

## Emotional experience and pacing

- **Before:** summery calm with a glance at the odds.
- **During:** urgency as temperatures lift and three fronts light up at once - busy, not chaotic.
- **After:** a tired, informed read of what it cost and what the mitigations bought.
- **Peak and ending:** the peak is the spike day landing; the ending is the recap. Remove spectacle: a probabilistic event does not get screen shake.

## Juice and feedback moments

- **Spike day lands** (level 2): the temperature chips step up once and the three front cards glow in turn; reduced motion: final values only; sound: one dry heat shimmer, opt-in.
- **Mitigation pays off** (level 2): the affected front's band steps down and the receipt shows the relief; reduced motion: final band; sound: none.
- **Herd cooled** (level 2): the herd card settles from high to moderate; reduced motion: static; sound: none.
- **Season recap** (level 1): settled lines appear quietly, with the counterfactual note if any.

## Open questions

- Is a probability of a spike more teachable than a range of expected extra degrees?
- Should the three fronts be shown together or one at a time for a new player?
- How do we make an animal heat-load band feel concrete without a health screen?
- Is a counterfactual seed comparison something a student should ever be shown, or a benchmark-only idea?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The heat spike outlook shows a probability and an uplift band labelled as an estimate.
- [ ] The spike day report shows the realized maximum and minimum and the losses attributed on each front.
- [ ] Crop, livestock and crew each have a visible mitigation with cost and estimated relief.
- [ ] The recap never claims a spike-versus-no-spike difference the engine did not run.
- [ ] The probability copy names its unit (per eligible summer day) and does not imply a certain spike.

## Core dependencies (out of scope)

- The spike probability, uplift and eligible days are engine weather decisions (`weather.ts:219-223,1340-1351`); the UI displays them and never recomputes them.
- Whether the spike reaches temperature, yield, livestock health and worker safety is engine behaviour; the UI reports settled effects.
- Counterfactual comparison runs are engine or benchmark tooling; the UI can only report one that actually ran.
- Forecast temperatures come from the weather engine; the UI always shows a band, never a false precise number.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `spikeProbabilityBand` is already in `desks.infrastructure.derived` (`observe-views.ts:830-836`) but nothing in `components/game/` reads it.
  - No heat-spike chip or three-front panel exists; heat information is scattered across alerts, the farm board and the herd flags.
  - The spike's contribution is never attributed: the weather line shows final temperatures only (`farm-summary.tsx:83-89`), so the player cannot tell a spike day from a hot day.
  - Mitigations are generic forms with no estimated relief, residual risk or front linkage (`action-catalog.ts:125-131`).
  - There is no crew heat surface at all: the heat-injury factor and `rest_worker` are engine/tool facts with no Guided representation (`safety-system.ts:69-77`, `labor.ts:830`).
  - The day recap has no per-front loss lines (`feedback.ts:76-120`), and the season recap has no counterfactual section.
  - The probability copy must be careful: the engine draws 5% per day in June-August (`weather.ts:219,1340-1351`), so "about 1 in 4 summers" would be dishonest - the chip has to say what the number means.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
