# Soil-lab-latency farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/information/15-soil-lab-latency-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already models the whole wait honestly (composite cost, seeded 1-3 business-day turnaround, an availability date, sampling invalidation and a Night-settled nitrate credit), but the dashboard shows almost none of it: there is no pending card, no report drawer and no credit line, and the sample form asks for conditions the engine explicitly ignores.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/extra-prompts/information/15-soil-lab-latency-farmer.e2e.ts` · 10 expected · 2 unexpected · 0 flaky · 177 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| A pending sample shows no value until its available day | gap holds | gap: no pending soil sample card exists, so no "in the lab, available day N" state withholds a value [assertion: Error: expect(locator).toBeVisible() failed] |
| The report shows the sampling conditions, confidence and age | gap holds | gap: no soil report drawer exists with sampling conditions, a confidence band and an age [assertion: Error: expect(locator).toBeVisible() failed] |
| The nitrate credit appears only after the report is available and cites it | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--e883e--is-available-and-cites-it-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--e883e--is-available-and-cites-it-/error-context.md) |
| Different sampling conditions visibly change the reported reading | gap holds | gap: the sample form asks for sampling conditions the engine explicitly ignores and echoes, there is no composite cost preview, and no two reports exist to compare - L2 shows scout_field_visit cannot vary conditions, and L1 shows the waterlogging warning is unreachable [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw sample id, tool name or JSON appears on the lab card, pending card or report… | gap holds | gap: there is no Soil lab card, and the information record list prints raw record ids in monospace [assertion: Error: expect(locator).toBeVisible() failed] |
| The pending card shows a day count and no numeric value before the available day; it… | gap holds | gap: no pending sample card exists, so neither the "day 3 of 4 business days" count nor the "day unknown" fallback is rendered [assertion: Error: expect(locator).toBeVisible() failed] |
| The nitrate credit line carries its unit, its source report day and a link, and the… | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--7fe63-efore-and-after-the-credit-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-031/extra-prompts-information--7fe63-efore-and-after-the-credit-/error-context.md) |
| The report drawer works at 360 px with no horizontal overflow and closes on Escape with… | gap holds | gap: the soil report drawer does not exist, so it cannot be measured at 360 px or closed with Escape back to the inbox card [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the latency rule: the credit is absent before the available day and… | gap holds | gap: with no pending sample and no nitrate credit, the before/after availability rule cannot be observed [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The nitrate credit appears only after the report is available and cites it` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements:.
- **New truth** - `The nitrate credit line carries its unit, its source report day and a link, and the…` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Quick actions') resolved to 2 elements:.



### Notes

- Both unexpected failures (2 tests) share one cause: `office.getByText('Quick actions')` is ambiguous - it resolves to 2 elements: the card title `Quick actions` and the paragraph `No specialist consultations on the books. Book one from the quick actions below.`
<!-- test-run-evidence:end -->

## What the prompt asks for

- A deliberate sampling action that shows its composite cost and records where and how the sample was taken.
- A pending card with days elapsed, expected business days and the day the result becomes available.
- A report drawer with the reading, units, sampling conditions, confidence band, age and a plain "this is an estimate from a sample" note.
- A nitrate credit line in the fertilise dialog that appears only after the report is available, cites the report and previews the rate before and after.
- A field picker of fields without a recent test, each with its last test date and acres - never a free-text id.
- A bounded sampling plan (depth, points) with units, defaults and a live composite cost.
- An in-dialog receipt: sample in words, cash line, day taken, business-day count and available day, linked to the pending card.
- Warnings for an old report against the crop stage and for poor sampling conditions.
- Honest unavailable states when the lab publishes no turnaround or credit.
- Warnings and failures that never charge early: a failed request leaves cash untouched.
- No raw sample id, tool name or JSON on the lab card, pending card or report drawer.
- Text-plus-icon progress, labelled confidence ranges, a credit with unit and source, keyboard paths and 360 px layouts.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sample deliberately with composite cost and recorded conditions | partial | partial | no | `soil_test` is a mapped chore (`action-catalog.ts:323-327`); cost is computed server-side (`soil-test.ts:427`) and returned (`field-work.ts:1348`), but the form shows no live cost and asks for ignored condition fields (`field-work.ts:1030-1146`) |
| Wait honestly: pending card with business days and available day | no | no | no | `turnaroundBusinessDays` and `availableAt` are returned (`field-work.ts:1349-1353`) and in the report (`observe.ts:987-988`); no surface renders a pending card |
| Read a noisy value with conditions, confidence and age | partial | partial | no | `get_soil_report` returns all of it (`observe.ts:977-1072`); the crop desk gauges merge lab analytes into N/P/K with no age or source (`crop-desk.tsx:715-716`; `input-plan.ts:204-254`) |
| Apply the nitrate credit late, never early | partial | partial | no | The engine settles at Night (`soil-test.ts:527-577`) and publishes the credit in the fertiliser recommendation (`observe.ts:770-776,844-861`); no frontend reads `nitrateCredit` |
| Credit can adjust a real nitrogen rate | partial | partial | no | The server adjusts min/max/rate (`observe.ts:799-843`); the fertilise form's `rate_lb_ac` is free text with no credit citation (`action-fields.ts:557-564`) |
| Stay honest when no turnaround or credit is published | partial | partial | no | Reason codes are in the report (`observe.ts:1040-1051,1071-1072`); no UI state shows them |
| Choose a field from a picker, not a free-text id | yes | partial | no | `targetArg: 'field_id'` with target entity field (`action-catalog.ts:323-327`) renders a target select (`action-dialog.tsx:542-563`); `get_soil_report` has no curated form |
| Set a bounded sampling plan with units and a live cost | partial | partial | no | `samplingMode` is schema-derived (`field-work.ts:1114-1129`); depth is engine-fixed and there is no probe count or live composite cost |
| In-dialog receipt with cash line, day, business days and available day | partial | partial | no | The generic receipt prints only `*Cents` fields (`action-dialog.tsx:905-934`); `availableAt` is an object and is dropped |
| Compare with a scout and age the report | no | no | no | No scout comparison and no report history in the client |
| Manual forms for test, report and status | partial | yes | no | `soil_test`, `get_soil_report` and the `get_soil_status` alias are tools (`observe.ts:904-909`; `observability.ts:2298-2309`), reachable only as raw schema forms (`PlayScreen.tsx:759-809`) |
| AI cockpit call rows | no | no | partial | The decision trace names the call and any rejection (`decision-trace-panel.tsx:273-292`); no soil result view exists |

Legend: yes = a designed surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`RunDetail`.

## Gaps

- The sample form asks for conditions the engine ignores. `samplingConditions` is deconstructed into child fields by `inputsForArg` (`action-catalog.ts:2410-2416`), yet the tool description says supplied conditions are ignored and echoed (`field-work.ts:1030-1037`), the engine validates then discards them (`:1130-1146`) and reports `ignoredArgs` (`:1354-1356`). Asking a student for water content fraction, saturation and water-filled pore space is homework with no effect.
- No pending card. `availableAt`, `turnaroundBusinessDays` and `resultAvailable` are in the result payload (`field-work.ts:1348-1353`), but the inbox renders generic entries and the field card has no "in the lab" state, so the wait is invisible.
- No report drawer. `get_soil_report` is not in `DEFINITIONS` - only `soil_test` is mapped (`action-catalog.ts:323-327`) - so it appears solely as a specialist row in the tool index (`:2656-2688`) with an auto-generated schema form.
- No nitrate credit line. `nitrateCredit` is published by `get_fertilizer_recommendation` (`observe.ts:844-861`) and never read in `src/_astro/src`; the fertilise dialog cannot cite the report or show the rate before and after.
- The gauges mix the live pool with lab analytes. `nutrientGauges` merges `soil`, `topsoil`, `soilTest` and `analytes` (`input-plan.ts:207-212`) and shows no age, source or confidence, so a fresh lab reading and a stale one look identical (`crop-desk.tsx:802-848`).
- Nothing previews the composite count or price before commitment; `soilTestCompositeCount` (`soil-test.ts:227-239`) and `costCents = compositeCount * SOIL_TEST_COST_CENTS_PER_COMPOSITE` (`:427`) exist only on the server.
- Business-day arithmetic is explained nowhere. `addSoilTestBusinessDays` skips weekends (`soil-test.ts:325-350`); the glossary has no "business day", "composite" or "soil test" entry.
- No scout comparison, no age warning in the fertilise context, and no resample link from an old report.
- Trust risk: the pending record is indistinguishable from a finished one in the generic inbox, and a nitrate credit could be assumed the moment a test is ordered.

## Proposed UX

- **Soil lab card** in the Crop desk's Crop inputs section (where the gauges already live): one row per field with last test date, latest pending available day, an "Order a sample" button priced "$15 × 4 composites = $60" from acres and mode, and a one-line note on what changes the reading (rain, recent fertiliser, waterlogging).
- **Sample dialog**: field picker; sampling mode as two radio cards (Standard, 20 ac per composite; Precision grid, 2.5-acre cells) with the composite count, acres per composite and total cost updating live; depth and probe count shown read-only as the engine's fixed plan; a collapsible read-only "Conditions the lab will record" summary ("12 days since fertiliser · 8 mm rain in 7 days") instead of editable, ignored inputs.
- **Pending card** in the Info desk inbox and on the field card: sample in words, day taken, "3 of 4 business days", the available day, no value, and a link to the report. If the lab publishes no turnaround, "day unknown".
- **Soil report drawer**: value with unit and analyte, "this is an estimate from a sample, not the whole field", the confidence band as a labelled range, sampling conditions, age, invalidation warnings, and a scout reading beside it when one exists.
- **Nitrate credit line** in the fertilise dialog: "Nitrate credit from the day-14 report: -18 kg N/ha" with a report link; when pending, the line is greyed and says "available when the day-14 report arrives"; the rate preview shows before and after.
- **History strip** on the field card: the last four reports with their ages and a "Resample" action when the newest is older than the crop stage.
- **Primary flow**: notice the card -> order a sample -> track the pending card -> read the report -> fertilise with the credit -> resample when stale.
- **Empty state**: "No soil samples yet. Order one from the lab card to start a report." **Unavailable**: "This lab does not publish a turnaround. The pending card shows 'day unknown'."

## Data and server needs

- No new engine data is needed for the pending card: the `soil_test` payload already carries `costCents`, `turnaroundBusinessDays`, `availableAt`, `resultAvailable` and `appliedNitrateCreditKgHa` (`field-work.ts:1344-1353`); the client only has to render them.
- Add a `SoilLabDeskView` to `DeskViews` (`protocol.ts:2352-2408`) with the per-field latest test, pending available day, composite count, cost and credit reason; `DeskViews` has no soil slice today.
- Project the fertiliser recommendation's `nitrateCredit` (`observe.ts:844-861`) into `TurnContext` so the fertilise dialog can cite the report without a separate call.
- The report drawer needs `get_soil_report`'s per-test fields (`observe.ts:977-1072`) bounded the way the memory desk bounds its archive (`sessions/memory-desk.ts:15-18`).
- If `samplingConditions` stays in the schema, mark it server-derived in `ToolView` rather than echoing it back as if the player's input mattered (`field-work.ts:1354-1356`).

## Accessibility

- Pending status is text ("day 3 of 4 business days") plus an icon, never a spinner alone.
- The confidence band is a labelled range, and the nitrate credit carries its unit and source report day.
- Business days are explained once as "days the lab is open, not calendar days".
- Reduced motion: the progress line updates in place with no pulsing.
- The report drawer is keyboard navigable, Escape closes it, and focus returns to the inbox card.
- "Composite cost" is explained once as "one price for the whole sample, not per probe".
- At 360 px the pending line and the conditions list wrap without horizontal scroll, order and resample buttons are 44 px targets, and the credit line's accessible name includes amount, unit and source report day.
- Money uses tabular figures, the currency symbol and cents everywhere.

## Player mental model and learnability

- **Prerequisites:** a lab result takes time, and a sample is not the whole field.
- **Likely misconception:** "The credit is available as soon as I order the test." The pending card and the greyed credit line show the wait.
- **First success:** ordering a sample and seeing the nitrate credit appear in the fertilise dialog after the report lands.
- **Teaching order:** what a soil test is -> what it costs -> how long it takes -> what the report says -> when the credit applies -> how to use it.
- **Safe practice:** Practice mode with a one-day turnaround and free samples.

## Usability risks

- **The credit is assumed before the result** - prevention: the credit line is greyed with the pending day; recovery: the report link explains availability.
- **A noisy reading is treated as exact** - prevention: conditions and confidence sit on the report; recovery: the scout comparison shows the spread.
- **A stale report is used for a later crop** - prevention: age is beside the value and the fertilise dialog warns; recovery: one click resamples.
- **Trust risk: a pending sample looks like a finished report** - prevention: the pending card shows no value and a clear status; recovery: the availability check is one click away.
- **A missing value is read as zero** - prevention: a pending sample says "no value yet", never "0 kg N/ha"; recovery: the credit stays greyed with the available day.
- **A disabled credit line has an invisible reason** - prevention: it says "available when the day-14 report arrives" and links it; recovery: one click opens the pending card.
- **Dialog trap in the report drawer** - prevention: Escape closes it, focus returns, and a visible close button exists; recovery: reopen from the pending card.
- **Mobile overflow in the conditions table** - prevention: conditions become stacked labelled rows at 360 px.

## Emotional experience and pacing

- **Before:** the mild gamble of taking a sample.
- **During:** a patient wait with a visible clock.
- **After:** the pleasure of a report that arrives and a credit that actually changes the rate.
- **Peak and ending:** the peak is the report landing the day before a fertiliser decision; the ending is a field with a fresh, honest reading. Remove the suspicion that the game is holding back the number for drama.

## Juice and feedback moments

- **Sample sent** (level 1): the bag is logged and the pending card appears; reduced motion: card appears; sound: none.
- **Report arrives** (level 2): the inbox card flips to ready with the reading; reduced motion: static flip; sound: a soft lab bell, opt-in.
- **Credit applied** (level 2): the nitrogen rate adjusts with the credit line highlighted once; reduced motion: static highlight; sound: none.

## Open questions

- Should students see the sampling conditions before or after the report?
- Is a business-day count clearer than a calendar date for the wait?
- How old should a report get before the game forces a resample?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pending sample shows no value until its available day.
- [ ] The report shows the sampling conditions, confidence and age.
- [ ] The nitrate credit appears only after the report is available and cites it.
- [ ] Different sampling conditions visibly change the reported reading.
- [ ] No raw sample id, tool name or JSON appears on the lab card, pending card or report drawer.
- [ ] The pending card shows a day count and no numeric value before the available day; it says "day unknown" when the lab publishes no turnaround.
- [ ] The nitrate credit line carries its unit, its source report day and a link, and the fertilise rate previews the nitrogen rate before and after the credit.
- [ ] The report drawer works at 360 px with no horizontal overflow and closes on Escape with focus returned to the inbox card.
- [ ] A test names the latency rule: the credit is absent before the available day and present after it.

## Core dependencies (out of scope)

- Turnaround, business-day arithmetic, interpolation, sampling uncertainty and the nitrate credit are engine-owned (`soil-test.ts`); the UI displays them and never estimates a missing value.
- Whether the credit reaches a fertiliser rate is an engine decision path; the UI shows the credit it is given and its source.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
