# Thermal index early warning - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/31-thermal-index-early-warning-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine computes heat index (THI), wind chill, heat and cold danger flags and a humidity-adjusted heat threshold, and the herd page's Grazing tab lists them as plain rows, but there is no gauge, no named bands with meanings, no danger card carrying the enabling response, no forecast strip and no season band calendar, and the THI colour uses UI-fixed 80/72 cutoffs rather than the engine's own threshold.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/31-thermal-index-early-warning-farmer.e2e.ts` · 13 expected · 1 unexpected · 0 flaky · 63 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Heat and cold indices appear on the herd card with named bands and thresholds | UNEXPECTED FAIL | Error: THI and wind chill are published · expect(received).toMatch(expected) · Expected pattern: /thi\|windChillC/ · Received string: "{\"turnId\":\"cd3e0a99-b1bb-4b87-a0d2-996f5fb755d2\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}" (artifact: ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-31-t-5f046-named-bands-and-thresholds-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-019/environmental-prompts-31-t-5f046-named-bands-and-thresholds-/error-context.md) |
| Each band has a one-line meaning in herd terms | gap holds | gap: no band legend exists anywhere - nothing says what caution, danger or extreme mean for intake, milk and condition [assertion: Error: expect(locator).toBeVisible() failed] |
| A danger flag is accompanied by an enabling response or a stated reason there is none | gap holds | gap: danger appears as 'Heat danger: yes' / 'Cold danger: yes' rows with no action beside them, and the global suggestion is not attached to the flag (TIE-04: the danger booleans carry no enabling tool) [assertion: Error: expect(locator).toBeVisible() failed] |
| Every warning records when it fired and whether it was answered | gap holds | gap: no advisory record exists - the journal alerts tab has no fired/answered state, so an unanswered warning cannot be told from an answered one [assertion: Error: expect(locator).toBeVisible() failed] |
| The index is visually and verbally distinct from the herd's observed condition | gap holds | gap: no index is rendered beside the herd's observed condition, and the index label gives no source, so nothing distinguishes weather-derived from observed [assertion: Error: expect(locator).toBeVisible() failed] |
| A loss after an unanswered warning is attributed to it | gap holds | gap: no loss record links back to an unanswered warning, so the attribution cannot be read [assertion: Error: expect(locator).toBeVisible() failed] |
| Herd and response option are pickers, and a response already in place is disabled with… | gap holds | gap: there is no response form with a herd picker and an option select, and an already-housed option is not kept in the list disabled with its reason [assertion: Error: expect(locator).toBeVisible() failed] |
| The danger card shows the index, band and expected relief before a response is chosen,… | gap holds | gap: there is no danger card, so it shows no index, band or expected relief, and no receipt records answered or declined [assertion: Error: expect(locator).toBeVisible() failed] |
| The index is labelled weather-derived and kept visually distinct from the observed herd… | gap holds | gap: no index label says it is weather-derived, and no observed herd condition sits beside an index for contrast [assertion: Error: expect(locator).toBeVisible() failed] |
| The thermal card at 360 px has no horizontal overflow, and the response controls are 44… | gap holds | gap: there is no thermal card and no response controls, so their 360 px fit and 44 px targets cannot be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| Axe reports no serious or critical violations with the danger card open | gap holds | gap: there is no danger card to open, so axe cannot be run against it [assertion: Error: no serious or critical axe violations] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Heat and cold indices appear on the herd card with named bands and thresholds` fails before its gap marker: Error: THI and wind chill are published · expect(received).toMatch(expected) · Expected pattern: /thi|windChillC/ · Received string: "{\"turnId\":\"cd3e0a99-b1bb-4b87-a0d2-996f5fb755d2\",\"ok\":true,\"code\":\"OK\",\"roundsUsed\":1,\"roundsLeft\":9,\"results\":[{\"ok\":true,\"name\":\"get_herd_status\"}]}".



### Notes
- `get_herd_status` returns no `details` - `/thi|windChillC/` does not match results `[{"ok":true,"name":"get_herd_status"}]`.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Heat index and wind chill on the herd card, computed from today's weather, with danger bands and thresholds stated in words.
- A one-line meaning per band ("Danger: intake falls, milk can drop, watch water") without requiring THI arithmetic.
- A danger flag that offers the response which reduces it, with the response changing herd state.
- Delivery the day the warning can still be answered, and a journal of when each warning fired and when it was answered.
- Each index labelled as a weather-derived index, visually and verbally separate from the herd's observed condition.
- A season view of days in each band and what the responses bought.
- Response controls (shade, cooling, shelter, bedding) with herd picker, relief and cost preview; an in-place option stays listed, disabled with its reason.
- An unanswered warning that stays unanswered until an explicit answer, and a loss attributed to an unchecked warning.
- Empty state "No thermal danger today", a herd exposure strip, and a seven-day band range with uncertainty.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat index and wind chill on the herd card | partial | partial | no | `animals-desk.tsx:1655-1668` GrazingPanel rows; values computed in `observe-views.ts:4186-4200` |
| Named bands with thresholds in words | no | partial | no | only a numeric `Heat threshold` row `animals-desk.tsx:1669-1672`; UI-fixed 80/72 tone `1662` |
| One-line meaning per band | no | no | no | no band legend anywhere; the tab hint is one line total `herd-plan.ts:1024` |
| Danger flag with an enabling response | partial | partial | no | `suggestions.ts:229-260` maps heatDanger to the `water` action; `observe-alerts.ts:4480` sends COLD_STRESS_DANGER to `manage_livestock` |
| Warning delivered in time and journal of fired/answered | partial | no | no | night notice `livestock-tick.ts:294-305`; alerts tab `journal-panel.tsx:137-143`; no answered state |
| Index labelled weather-derived, separate from observed condition | partial | no | no | computed from today's weather `observe-views.ts:4168-4200`; label `animals-desk.tsx:1660` gives no source |
| Seven-day band range with uncertainty | no | no | no | `weather-strip.tsx:76-96` has 7-day temperature bands but no THI or chill band |
| Response options with relief and cost preview | partial | partial | no | shelter relief `livestock-ration.ts:1060-1095`; bedding action `action-catalog.ts:622-630`; no thermal response dialog |
| Herd exposure strip (outside / shade / housed) | partial | partial | no | housing occupancy only `animals-desk.tsx:3070-3105` |
| Season band calendar and outcome of responses | no | no | no | `season-recap.tsx:119-159` has no thermal section |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- The only thermal readout is the Grazing tab, two clicks into the herd page (`animals-desk.tsx:1655-1712`); the Animals board itself shows no heat or cold badge, so a danger flag never reaches the first screen.
- `animals-desk.tsx:1662` tones THI at fixed 80/72, while the engine's danger is `heatStressDanger` against the humidity-adjusted `thermalThreshold` (`observe-views.ts:4196-4200`, `livestock-depth.ts:274-283`); a humid 78 can be dangerous and read "warning".
- `windChillC` and `thermalThreshold` are not typed members of `HerdView`; they arrive only through the index signature (`protocol.ts:3437-3445`), so no component can rely on them.
- Bands exist only in engine constants - `HEAT_BANDS` (`livestock-ration.ts:844-856`), `HEAT_DANGER_THI = 80` and `COLD_DANGER_WINDCHILL_C = -12` (`livestock-depth.ts:255-260`) - and no word for a band is ever shown.
- Danger appears as `Heat danger: yes` / `Cold danger: yes` rows with no action beside them (`animals-desk.tsx:1673-1678`); the global suggestion is not attached to the flag.
- No thermal empty state, no danger card, no advisory inbox row with fired/answered, no seven-day band, no season calendar.
- The Weather strip shows the heat dome and spike probability (`weather-strip.tsx:120-140`) but not the index the herd actually feels.

## Proposed UX

- Add a **Thermal card** to the Animals desk, above the herd board, in the same card family as the Predation and Housing cards: today's heat gauge and cold gauge, each with named bands (Comfort / Caution / Danger / Extreme), a threshold tick and today's value, the active one emphasized.
- Each gauge carries a text band line, e.g. `Heat index 82 · Danger · intake falls, milk can drop, watch water`, and a source line `Weather-derived from today's 33 °C and 62% humidity - not a herd measurement` with the observed condition shown separately as the welfare badge already on the herd row.
- **Band legend** as a collapsible two-row strip under the gauges: one sentence per band per index in herd terms; keep it closed by default once seen.
- **Danger card** appears once per index crossing: which index fired, the threshold crossed ("82 against a threshold of 80"), the herds in the band, and response buttons (Shade, Cool, Shelter, Bed, Noted). Every response is a real action; `Noted` records answered or declined with an optional note.
- **Response dialog:** herd picker, option select with each option's relief estimate and cost, and a disabled row that stays visible with its reason ("already housed", "no crew until 16:00"). Confirm repeats the index and band before → expected after; the receipt keeps the estimate until the next-day settled check.
- **Advisory inbox row:** the full advisory text, fired day, band, and an answered/declined chip that only changes on an explicit answer; unanswered stays unanswered.
- **Exposure strip** inside the card: `34 head · 12 outside · 10 shaded · 12 housed`, from housing and shelter data.
- **Seven-day band strip:** tomorrow and the following days as band words with the engine's uncertainty range, clearly labelled forecast versus today's settled index.
- Empty state: "No thermal danger today. Indices are on each herd's Grazing tab."
- **Season recap Thermal block:** days per band, warnings fired and answered, and the band outcome after each response.

## Data and server needs

- Type `windChillC` and `thermalThreshold` on `HerdView` (`protocol.ts:3437-3445`) and carry both into `HerdDetailView` so the frontend stops reading the index signature.
- Publish one band word per index with its cutoff, or the cutoff list, from the engine (`livestock-depth.ts:255-283`, `livestock-ration.ts:844-856`); the UI must never invent a cutoff as it does at `animals-desk.tsx:1662`.
- Publish tomorrow's THI and wind-chill band with the uncertainty already used by the weather band (`weather-strip.tsx:52-96`).
- Publish exposure counts per herd: head outside, shaded and housed, with shelter kind.
- Publish an advisory record (id, index, value, band, fired day, answered day, response, outcome) so fired → answered is auditable.
- Publish the response catalogue with expected relief and cost per option, and the settled next-day check.
- Publish the season band-day aggregate for the recap.
- Keep the index formulas, thresholds and herd outcomes engine-owned.

## Accessibility

- Keyboard path: Thermal card → danger card → response dialog → confirm; focus returns to the gauge that fired, Escape closes the dialog and keeps the advisory.
- Bands use a name, an icon and a text value on the gauge; never colour alone, and the gauge's accessible name includes value and band ("Heat index 82, danger"), matching visible text.
- °C, THI as a plain number, km/h and money in tabular figures with units; estimates carry the word.
- Reduced motion: gauges snap to their value and the band word changes in place; shimmer and snow are decorative and off.
- Plain words: "heat index", "wind chill" and "danger band" explained once with a what-it-means-for-the-herd line.
- At 360 px the two gauges and danger card stack in one column with no horizontal overflow; response and acknowledge controls are 44 px targets.
- Axe clean on the Animals desk with the danger card open.

## Player mental model and learnability

- **Prerequisites:** heat and cold stress animals, shade, wind and bedding change how they feel, and stock can be housed.
- **Likely misconception:** that THI is the animal's health score; the card separates the weather-derived index from the observed welfare band and says which is which.
- **First success:** answering one danger flag and seeing the gauge fall a band the next day with the herd holding condition.
- **Teaching order:** heat gauge → band meaning → one response → cold gauge → danger flags → band calendar, over one week.
- **Safe practice:** Practice mode with a small herd and previewed responses; acknowledging a warning costs nothing.

## Usability risks

- **A danger flag has no action beside it** - prevention: every flag card carries at least one enabling response or says why none exists; recovery: the inbox keeps the flag until answered.
- **The colour disagrees with the engine** - prevention: band words and cutoffs come from the published threshold, not a UI constant; recovery: the detail shows the threshold used.
- **The index is read as certain** - prevention: label it weather-derived and show tomorrow as a band; recovery: the seven-day strip shows the range.
- **Heat and cold warnings collide** - prevention: separate cards per index with their own bands; recovery: the inbox lists each with its day.
- **A response is disabled with no reason** - prevention: "already housed" or "no crew until 16:00" written beside it; recovery: the card shows remaining options and who can respond.
- **An unanswered warning is read as answered** - prevention: the inbox row keeps "unanswered" until an explicit answer, and a loss links to it; recovery: the timeline shows fired → answered.

## Emotional experience and pacing

- **Before:** calm attention to a warm or cold morning, with the gauge already readable.
- **During:** a clear, answerable tension when a band crosses - what do I do, and can I do it now.
- **After:** relief when the band eases, and a fair accounting when it did not.
- **Peak and ending:** the peak is the response that keeps the herd in the safe band; the ending is the season band calendar. Remove alarm fatigue: few warnings, each actionable.

## Juice and feedback moments

- **Index crosses a threshold** (level 1): the gauge steps into the next named band and the threshold tick passes; reduced motion: the band word changes in place; sound: none.
- **Danger flag fires** (level 2): the danger card appears once with affected herds and response buttons; reduced motion: static card; sound: one low note, opt-in.
- **Response takes effect** (level 2): the gauge eases and the exposure strip updates; reduced motion: final values; sound: none.
- **Season band calendar** (level 3, milestone): the year's band days fill in and count once; reduced motion: static calendar; sound: a short calm tone, opt-in.

## Open questions

- Should the index be a raw number, a band, or both for a student audience?
- How many warnings per week can a player answer before fatigue sets in?
- Does the cold index need a different warning cadence from the heat index?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Heat and cold indices appear on the herd card with named bands and thresholds.
- [ ] Each band has a one-line meaning in herd terms.
- [ ] A danger flag is accompanied by an enabling response or a stated reason there is none.
- [ ] Every warning records when it fired and whether it was answered.
- [ ] The index is visually and verbally distinct from the herd's observed condition.
- [ ] A loss after an unanswered warning is attributed to it.
- [ ] Herd and response option are pickers, and a response already in place is disabled with its reason visible.
- [ ] The danger card shows index, band and expected relief before a response is chosen, and the receipt records answered or declined.
- [ ] The THI band agrees with the engine's humidity-adjusted threshold, not a UI constant.
- [ ] The thermal card at 360 px has no horizontal overflow, and response controls are 44 px targets.
- [ ] Axe reports no serious or critical violations with the danger card open.

## Core dependencies (out of scope)

- The heat and cold index formulas, danger thresholds and herd effects are engine calibration; the UI displays them.
- The nightly herd pass owns condition and production outcomes after a warning; the UI reports them.
- Weather generation decides the days that drive the indices; the UI attributes them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
