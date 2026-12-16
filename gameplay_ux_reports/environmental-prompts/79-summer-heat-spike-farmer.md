# Summer heat spike - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/79-summer-heat-spike-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Weather strip now carries a heat-spike chip with the probability and the uplift band, and the herd already publishes a heat index and a danger flag, but the chip has no unit or estimate label, nothing marks or attributes a spike day, the flowering-crop hot days are published and unread, the crew has no heat surface at all, and the recap makes no spike claim.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/79-summer-heat-spike-farmer.e2e.ts` · 3 expected · 9 unexpected · 0 flaky · 238 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The heat spike outlook shows a probability and an uplift band labeled as an estimate | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').getByText(/heat spike \d+%/) · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-5ef1e-and-labeled-as-an-estimate-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-5ef1e-and-labeled-as-an-estimate-/error-context.md) |
| The spike day report shows the realized maximum and minimum and the losses attributed… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').getByText(/\d+°\/\d+°/).first() · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-a27f4-s-attributed-on-each-front-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-a27f4-s-attributed-on-each-front-/error-context.md) |
| Crop, livestock and crew each have a visible mitigation with cost and estimated relief | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-327e7--cost-and-estimated-relief-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-327e7--cost-and-estimated-relief-/error-context.md) |
| The recap never claims a spike-versus-no-spike difference the engine did not run | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-78897-nce-the-engine-did-not-run-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-78897-nce-the-engine-did-not-run-/error-context.md) |
| Each mitigation ends in a receipt with the cost posted, the band after and the residual… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-f93b4-ps-the-same-front-selected-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-f93b4-ps-the-same-front-selected-/error-context.md) |
| The mitigation dialog shows cost, estimated relief and residual risk against the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-0d1f1-he-action-can-be-confirmed-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-0d1f1-he-action-can-be-confirmed-/error-context.md) |
| Field, herd and crew are pickers with readable labels; water and hours are bounded,… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-bcdde-ted-and-no-raw-id-is-typed-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-bcdde-ted-and-no-raw-id-is-typed-/error-context.md) |
| A mitigation the farm cannot afford stays visible with its reason on the face, never a… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-8743b-a-silently-disabled-button-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-8743b-a-silently-disabled-button-/error-context.md) |
| The three-front panel at 360 px has no horizontal overflow, the mitigation dialog is… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden (artifact: ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-dfd29-returned-to-the-front-card-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-028/environmental-prompts-79-s-dfd29-returned-to-the-front-card-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The heat spike outlook shows a probability and an uplift band labeled as an estimate` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').getByText(/heat spike \d+%/) · Expected: visible · Received: hidden.
- **New truth** - `The spike day report shows the realized maximum and minimum and the losses attributed…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]').getByText(/\d+°\/\d+°/).first() · Expected: visible · Received: hidden.
- **New truth** - `Crop, livestock and crew each have a visible mitigation with cost and estimated relief` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `The recap never claims a spike-versus-no-spike difference the engine did not run` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Season recap' }) · Expected: visible · Timeout: 20000ms.
- **New truth** - `Each mitigation ends in a receipt with the cost posted, the band after and the residual…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `The mitigation dialog shows cost, estimated relief and residual risk against the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `Field, herd and crew are pickers with readable labels; water and hours are bounded,…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `A mitigation the farm cannot afford stays visible with its reason on the face, never a…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.
- **New truth** - `The three-front panel at 360 px has no horizontal overflow, the mitigation dialog is…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: locator('[aria-label="Weather strip"]') · Expected: visible · Received: hidden.



### Notes

- 8 of 9 tests share one cause: `locator('[aria-label="Weather strip"]')` resolves to `<div class="pt-1 font-sans" aria-label="Weather strip">` but stays hidden across 43 polls (`unexpected value "hidden"`), and in 2 of them the text itself resolved yet was hidden - `<span class="rounded border px-1.5 py-0.5 text-[10px]">` for `/heat spike \d+%/` and `<div class="tabular-nums">13°/2°</div>` for `/\d+°\/\d+°/` - while the snapshot's visible weather line carries no `heat spike` text.
- 1 test: `getByRole('dialog', { name: 'Season recap' })` is never found after `advanceDay(page)` (20 s timeout; the snapshot stays on `Day 1 · Year 1`).
<!-- test-run-evidence:end -->

## What the prompt asks for

- Read the odds: the spike probability and the uplift band before the hot day, as a range with an estimate label.
- See the trigger honestly: the seeded draw adds the published maximum and minimum uplift only on eligible summer days, and a day without the spike stays normal.
- Feel it reach the crop: higher maximum changes flowering heat loss and final grade on the affected field, attributed to the day.
- Feel it reach animals and people: livestock heat load and crew heat risk rise through documented bands, each with an enabling mitigation.
- Settle the difference: the year's result against an honest counterfactual, or an honest statement that no counterfactual seed was run.
- Never fake precision: the spike is a probability and a band, the forecast is a range, the loss report uses settled values.
- Three-front panel (crops, livestock, crew), mitigation dialogs with cost and estimated relief, a spike day report and a season recap.
- Receipts per mitigation, bounded unit-labelled inputs defaulted to the day's need, pickers instead of raw ids, and disabled options that keep their reason visible.
- Accessibility: keyboard path, °C tabular figures, bands as text, a linear screen-reader list, reduced motion, 360 px one column, axe-clean dialog.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Heat spike chip with probability and uplift band | partial | partial | partial | `heat spike 5% · +5-9°C · months 6,7,8` (`weather-strip.tsx:128-136`) from `spikeProbabilityBand` (`observe-views.ts:1055-1063,2323-2331`, typed `protocol.ts:2127-2134`) |
| Probability labelled as an estimate with its unit | no | no | no | The chip prints a bare `5%` with no per-day unit and no estimate title, while the forecast rows do label `est.` (`weather-strip.tsx:55-61`) |
| Honest trigger: uplift only on eligible summer days | partial | partial | partial | 5% per day in crop-year months 6-8, applied to tMax fully and tMin at 40% (`weather.ts:218-223,1340-1351,1400-1403`); the chip shows month numbers but never marks a day or publishes the applied uplift |
| Crop front: flowering heat loss attributed | no | no | no | `floweringHotDays` is published per stand (`observe-views.ts:3877-3880`) and no component reads it; heat stress enters yield through `heatStressFactor` (`yield.ts:112-121`, `agronomy.ts:1636-1641`) |
| Livestock front: heat load band | partial | partial | partial | Herd tab shows THI, heat threshold and heat danger (`animals-desk.tsx:1655-1712`) from `thi`/`heatDanger` (`observe-views.ts:4179-4202`); the farm board flags `Heat danger` (`farm-board.tsx:199`) |
| Crew front: heat band and hours | no | no | no | `heatInjuryFactor` and worker strain exist in the engine (`safety-system.ts:40-77`, `labor-system.ts:842`); the People desk shows fatigue only (`people-desk.tsx:341`) |
| Mitigation dialogs with cost and estimated relief | partial | partial | no | `Irrigate a field` (`action-catalog.ts:250-258`), `Water a herd` (`:396-404`) and `rest_worker` (`tools/registry/labor.ts:830`) exist; the irrigation wizard previews volume, energy and cost only (`irrigation-pass-wizard.tsx:320-419`) |
| Spike day report with realized max/min and attributed losses | no | no | no | Today's temperatures render (`weather-strip.tsx:37-64`) but the applied uplift is not published, so a spike day cannot be told from a hot day |
| Season recap with spike days and honest counterfactual | no | no | no | The recap's weather rows cover rain, regime and heat dome only (`season-recap.ts:355-413`) |
| Empty state | no | no | no | No spike surface to be empty; the chip is the whole outlook |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The chip is the whole outlook and it is ambiguous: `heat spike 5%` reads as a season probability, but the engine draws 5% per eligible day (`weather.ts:218-223,1340-1351`); a season figure would be a UI computation and must not be shown, while the per-day unit is missing.
- The prompt's example `about 1 in 4 summers` does not match this engine; the honest copy is `5% each day in Jun-Aug`, with a note that the odds compound across the season.
- `activeMonths` renders as `months 6,7,8` (`weather-strip.tsx:132-134`), raw month numbers rather than `Jun-Aug`, and the chip gives no hint that tMin rises less than tMax (`weather.ts:1403`).
- The uplift actually applied on a day is never published: `heatSpikeC` stays inside `applyClimateRegime`/`applyClimateRegimeState` (`weather.ts:1401-1403,1947-1949`), so no `+5 °C` badge can appear on the day and no spike day can be marked in the 7-day outlook.
- The heat-dome chip sits beside the spike chip (`weather-strip.tsx:115-127`) with no distinction in words; two heat hazards share one strip and one vocabulary.
- Crop attribution is missing even though the data exists: `floweringHotDays` is on the field stand (`observe-views.ts:3877-3880`) and no desk renders it.
- Herd heat is real but buried in a herd tab; the weather strip does not say which herds are in danger, and `heatDanger` is a bare flag on the board (`farm-board.tsx:199`).
- Crew heat has no surface: the heat injury factor is applied in the Night labour roll (`labor-system.ts:842`) and the only mitigation is the generic `rest_worker` tool with no heat reason in the UI.
- No mitigation is heat-aware: the irrigation wizard has no expected relief or residual risk, watering a herd is a bare verb, and no shade action exists (shelter is housing-derived, `housing.ts:44-67`).
- No receipt ties a mitigation to a front, and no "Do another" keeps the front selected.
- No empty state, no spike days count and no counterfactual note in the recap; the counterfactual exists only in the benchmark runner (`runner/lifecycle-drivers-environmental.ts:19-46,148-199`), never in the dashboard.

## Proposed UX

- Upgrade the existing chip first, then add one surface behind it - no new always-visible panel.
- **Chip:** `Heat spike possible · 5% each day, Jun-Aug · +5 to +9 °C (estimate)` with a hatched band rather than a solid number; a title explains `The draw is per day; the season odds compound. The minimum rise is about 40% of the maximum.` The heat-dome chip keeps its own words (`Heat dome`) so the two hazards never blur.
- **Front panel (one sheet, three rows):** opened from the chip. Each row is one line plus one verb: `Flowering crop - Elm field, 2 hot days at flowering` -> `Irrigate`; `Herd - Dairy herd, THI 84 (danger)` -> `Water`; `Crew - 3 workers, heat band high` -> `Shorten hours`. A row with no data says `not published` instead of hiding.
- **Progressive disclosure:** a first-season player sees the crop row only; the crew row unlocks with the first hired hand, the herd row with the first herd, and multi-front budgeting later.
- **Spike day report:** on the day, a single card `Maximum 38 °C (+5), minimum 26 °C (+2)` with three attributed lines `Elm field: grain-set loss (flowering hot day 3)`, `Dairy herd: intake down, THI 84`, `Crew: 1 heat-risk worker`. If the uplift is not published, the card says `Uplift not published - read the settled temperature only`.
- **Mitigation dialog:** cost, estimated relief, residual risk and the front it protects, together before confirmation - `Irrigate 12 mm · $96 · expected relief: 1 hot day of flowering exposure · residual: heat above 35 °C still shatters`. Buy on a spike that does not fire -> the receipt says `No spike today; shade and water stay ready`.
- **Receipts:** each mitigation ends with the cost posted, the band after and the residual risk, with `Do another` keeping the same front.
- **Recap:** `Heat spike: 2 days · crop loss line · herd intake line` and, in the same slot, `No counterfactual seed was run - no difference is claimed`.
- **Empty state:** `No heat spike this summer so far. The outlook updates as the season is drawn.`

## Data and server needs

- Publish the applied daily uplift and a boolean spike-day marker from `heatSpikeUpliftC` (`weather.ts:1340-1351`) in the weather observation, so the day can be marked and attributed without recomputing the draw.
- Publish the per-day probability with an explicit unit and the eligible months as calendar labels in `spikeProbabilityBand` (`observe-views.ts:1055-1063`); the `basis` string already names the draw (`:1060-1061`) and is never rendered.
- Surface `floweringHotDays` (`observe-views.ts:3877-3880`) on the field card and in the spawn-day report.
- Publish the crew heat band and heat-risk worker count from `heatInjuryFactor` and `workerStrainExposure` (`safety-system.ts:40-77`) in the labour desk (`protocol.ts` labour block).
- The herd `thi`, `heatDanger`, `thermalThreshold` fields already exist (`observe-views.ts:4179-4202`); the front panel reads them rather than deriving a band.
- Mitigation estimates need a dry-run that prices irrigation relief and `rest_worker` hours against the heat band; the existing wizard estimates volume, energy and cost (`irrigation-pass-wizard.tsx:320-419`) but no relief.
- The counterfactual stays a runner concern (`runner/lifecycle-drivers-environmental.ts:19-46`); the recap prints a difference only when one was actually run.

## Accessibility

- Keyboard path: Weather strip -> heat chip -> front sheet -> mitigation dialog -> confirm -> spike day report, with focus restored to the chip.
- Temperatures in °C with tabular figures; bands written as text ranges (`+5 to +9 °C`, `THI 84, danger`); severity as icon plus word.
- The three-front sheet has a linear list view, front by front, for screen readers.
- Reduced motion: the chip appears statically and loss numbers snap to their value; the hatch pattern is never the only carrier of the band.
- Plain copy for "uplift", "heat load" and "counterfactual", each explained on first use and in the glossary, which currently has no heat entries (`glossary.ts`).
- The sheet and dialog reflow to one column at 360 px with 44 px verbs and steppers, and the dialog is axe serious/critical clean with Escape closing to the front row.

## Player mental model and learnability

- **Prerequisites:** the student knows hot weather can hurt plants, animals and people.
- **Likely misconception:** that a spike is a certain extra number of degrees every hot day, or that animals and crew are fine if the crop looks fine - the hatched band corrects the first, the three rows the second.
- **First success:** seeing one spike day hit all three fronts and choosing one mitigation that visibly steps a band down.
- **Teaching order:** probability -> uplift band -> crop -> crew -> herd -> mitigation -> settlement.
- **Safe practice:** Practice mode with a guaranteed spike and free mitigations, unranked.

## Usability risks

- **The spike is treated as certain once the season is hot** - prevention: the chip says `5% each day` and never counts down; recovery: the season's draw result.
- **The uplift is read as exact** - prevention: a band on the chip and in the report, the settled value only after the day; recovery: the day report.
- **One front is managed and the others forgotten** - prevention: all three fronts in one sheet with unmanaged rows flagged; recovery: the spike day report names each.
- **Trust risk: the recap overclaims a loss difference** - prevention: `No counterfactual seed was run` in the same slot a difference would occupy; recovery: only settled lines beside it.
- **A mitigation disabled with no visible reason** - prevention: the verb stays visible with the gap on its face (`costs $220, cash is $140`) and the default skips it; recovery: the receipt and the recap list what was not bought.
- **A missing counterfactual is read as zero difference** - prevention: the explicit note; recovery: the settled season lines stand alone.

## Emotional experience and pacing

- **Before:** summery calm with a glance at the odds.
- **During:** urgency as the temperatures lift and three fronts light up at once - busy, not chaotic.
- **After:** a tired, informed read of what it cost and what the mitigations bought.
- **Peak and ending:** the peak is the spike day landing; the ending is the recap. Remove spectacle - a probabilistic event does not get screen shake.

## Juice and feedback moments

- **Spike day lands** (level 2): the temperature chip steps up once and the three front rows settle in turn; reduced motion: final values only; sound: one dry heat shimmer, opt-in.
- **Mitigation pays off** (level 2): the affected row's band steps down and the receipt shows the relief; reduced motion: final band; sound: none.
- **Herd cooled** (level 2): the herd row settles from danger to watch; reduced motion: static; sound: none.
- **Season recap** (level 1): the settled lines appear quietly beside the counterfactual note.

## Open questions

- Is a per-day probability more teachable than a range of expected extra degrees?
- Should the three fronts be shown together or one at a time for a new player?
- How can an animal heat-load band feel concrete without a health screen?
- Is a counterfactual seed comparison something a student should ever see, or a benchmark-only idea?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The heat spike outlook shows a probability and an uplift band labelled as an estimate, with the probability's unit in words.
- [ ] The spike day report shows the realized maximum and minimum and the loss attributed on each front, or says the uplift is not published.
- [ ] Crop, livestock and crew each have a visible mitigation with cost and estimated relief.
- [ ] The recap never claims a spike-versus-no-spike difference the engine did not run.
- [ ] Each mitigation ends in a receipt with the cost posted, the band after and the residual risk; "Do another" keeps the same front selected.
- [ ] The mitigation dialog shows cost, estimated relief and residual risk against the current probability band before the action can be confirmed.
- [ ] Field, herd and crew are pickers with readable labels; water and hours are bounded, unit-labelled and defaulted; no raw id is typed.
- [ ] A mitigation the farm cannot afford stays visible with its reason on the face, never a silently disabled button.
- [ ] The front sheet at 360 px has no horizontal overflow, the mitigation dialog is axe serious/critical clean, and Escape closes it with focus returned to the front row.

## Core dependencies (out of scope)

- The spike probability, uplift and eligible days are engine weather decisions (`weather.ts:218-223,1340-1351`); the UI displays them and never recomputes them.
- Whether the spike reaches temperature, yield, livestock health and worker safety is engine behaviour (`agronomy.ts:1636-1641`, `livestock-tick.ts:876-949`, `labor-system.ts:842`); the UI reports the settled effects.
- Counterfactual comparison runs are engine or benchmark tooling (`runner/lifecycle-drivers-environmental.ts:19-46`); the UI can only report one that was actually run.
- Forecast temperatures come from the weather engine; the UI always shows a band, never a false precise number.
