# Weather spray stops and breaches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine checks wind, drift, rainfast and buffer against the label, prices a breach at completion and records it in compliance, and the pest desk publishes the product label terms, but there is no live gauge, no stop dialog, no breach price before the choice, no drift picture and no rainfast countdown in the dashboard.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/53-weather-spray-stop-breaches-farmer.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 179 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The spray ticket shows stop rules, buffer, drift terms and rainfast interval | gap holds | gap: the label catalog is per product, not a per-job spray ticket - field, product, rate and window are spread across the generic spray_field form with no buffer or stop-rule summary (action-fields.ts:544-556) [assertion: Error: expect(locator).toBeVisible() failed] |
| A wind or rain rule trip offers stop or a priced breach, never a silent continue | UNEXPECTED FAIL | Error: POST /sessions/2fde4c22-c285-44b4-8b0a-7f97bd808b2c/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_b8ff2f5e-7ff9-4b56-8c56-037b6160620b","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_spray_stop_status","message":"Unknown argument fieldId"},{"index":0,"name":"get_spray_st… (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-53-w-6299d-ch-never-a-silent-continue-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-53-w-6299d-ch-never-a-silent-continue-/error-context.md) |
| The breach receipt itemizes the penalty and the drift factor | gap holds | gap: no breach receipt exists - the 3,000c rebook debit (2 h x 1,500c) and the compliance penalty are split engine numbers that never appear before or after as one itemized receipt (crop-operations.ts:127,1238; compliance.ts:832; WSS-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| Rain inside the rainfast interval forces rework with its cost shown | gap holds | gap: rainfast is a label magnitude with no countdown, rain probability or rework cost - the washout consequence is engine-side only, and rain after application never revokes efficacy or forces rework (application-constraints.ts:294-300; WSS-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forecast uncertainty is shown on the gauge and window | gap holds | gap: there is no spray gauge or spray window, so neither can carry a forecast uncertainty band - the weather strip spray chip is today-only and names no rule (weather-strip.tsx:143-159); the stop check also reads regime-blind weather (WSS-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw field or product id appears; field, product and window are pickers and the… | gap holds | gap: no spray ticket form exists with field, product and window pickers or a bounded optional reason note - the label panel itself prints the raw product id [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| The breach price and drift factor appear in the stop dialog before Continue, and the… | gap holds | gap: there is no stop dialog, so the breach price and drift factor are never shown before a Continue choice; the penalty is flat at 3,000c regardless of exceedance (WSS-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| STOP is the default and primary action; continuing requires an explicit acknowledgement | gap holds | gap: there is no stop dialog with STOP as the primary action and an acknowledgement before continuing [assertion: Error: expect(locator).toBeVisible() failed] |
| The gauge carries the measured value with units and the forecast band's time, and… | UNEXPECTED FAIL | Error: POST /sessions/dc0d85dc-7837-4258-9a97-3a2dbc65e7e4/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_0945c472-f990-4939-95e1-d10f52bc9daa","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_spray_stop_status","message":"Unknown argument fieldId"},{"index":0,"name":"get_spray_st… (artifact: ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-53-w-bff29-and-nothing-is-colour-only-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-024/environmental-prompts-53-w-bff29-and-nothing-is-colour-only-/error-context.md) |
| A test names the stop-not-failure copy and asserts the job is held, not failed | gap holds | gap: no mid-job stop exists and a stopped job is not modelled as held - there is no job state, remaining area, next window or resume verb (the pause exists only under the opt-in strict policy, WSS-03) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `A wind or rain rule trip offers stop or a priced breach, never a silent continue` fails before its gap marker: Error: POST /sessions/2fde4c22-c285-44b4-8b0a-7f97bd808b2c/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_b8ff2f5e-7ff9-4b56-8c56-037b6160620b","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_spray_stop_status","message":"Unknown argument fieldId"},{"index":0,"name":"get_spray_st….
- **New truth** - `The gauge carries the measured value with units and the forecast band's time, and…` fails before its gap marker: Error: POST /sessions/dc0d85dc-7837-4258-9a97-3a2dbc65e7e4/turn failed with 400: {"kind":"api_error","schemaVersion":1,"requestId":"req_0945c472-f990-4939-95e1-d10f52bc9daa","code":"TURN_INVALID","message":"Invalid tool calls","details":{"errors":[{"index":0,"name":"get_spray_stop_status","message":"Unknown argument fieldId"},{"index":0,"name":"get_spray_st….



### Notes

- 2 tests (`A wind or rain rule trip offers stop or a priced breach, never a silent continue`, `The gauge carries the measured value with units and the forecast band's time, and nothing is colour-only.`) share one cause: the shared `sprayStop` helper submits `get_spray_stop_status` with `{ fieldId, stopRule }` and the turn validator rejects both keys (`Unknown argument fieldId`, `Unknown argument stopRule`) even though the handler reads them (observability.ts:2827-2832).
<!-- test-run-evidence:end -->

## What the prompt asks for

- The spray ticket with its stop rules (rain, wind), buffer, drift terms and rainfast interval.
- A mid-job stop when wind or rain crosses the rule, with the job held rather than failed.
- The breach penalty priced before the choice to continue, not after.
- Drift shown as a factor and a buffer, so a violation has a physical cause.
- Rainfast respected: rain inside the interval revokes efficacy and forces rework, shown as a countdown.
- A receipt with product used, hours, any breach and the crop-protection result.
- A season recap that compares stopped and breached jobs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray ticket: stop rules, buffer, drift, rainfast | partial | partial | partial | Label catalog `pest-desk.tsx:1948-2067`, wind cap/rainfast/buffer at `1973-1979`; no per-job ticket |
| Live gauge GO / CAUTION / STOP | no | no | partial | `get_spray_stop_status` at `observability.ts:2821-2890`; weather strip work window `weather-strip.tsx:143-159` |
| Mid-job stop, job held not failed | no | no | partial | Breach priced at completion `crop-operations.ts:1214-1280`; no held state or resume |
| Breach price before the choice | no | partial | partial | $15/h rebook `crop-operations.ts:127,1238`; $60 compliance penalty `compliance.ts:832`; no dialog |
| Drift panel: cone, buffer, factor | no | no | no | `driftOffTarget` `application-constraints.ts:459-481`; `bufferMet` `application-constraints.ts:335-346` |
| Rainfast countdown and rework cost | no | no | partial | `rainfastMet` `application-constraints.ts:294-300`; rainfast hours shown at `pest-desk.tsx:1978` |
| Receipt: product, hours, breach, result | partial | partial | partial | Generic receipt `action-dialog.tsx:86,883-980`; settlement lines `settlement-preview.ts:38-66` |
| Season stopped vs breached | no | no | no | No spray comparison in `season-recap.ts` |
| Forecast uncertainty on gauge/window | partial | partial | partial | Weather band and estimate labels `weather-strip.tsx:50-61,170-173`; work window today only `155-157` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- There is no live gauge. `get_spray_stop_status` returns the spray work-window verdict, the formatted stop rule and a breach check (`observability.ts:2821-2890`), but it has no `action-catalog.ts` entry; the only visible condition is the weather strip's spray chip, which is today-only, has no wind number and names no rule (`weather-strip.tsx:143-159`).
- The stop is not a decision. The breach is detected and priced when the work order completes (`crop-operations.ts:1214-1280`), so the player never chooses to stop or continue with a price in front of them.
- The breach price is split and hidden. The rebook debit is `stopCostHours x $15` (`crop-operations.ts:127,1238`; `spray-ticket-terms.ts:287-339`) and compliance adds a separate penalty (`compliance.ts:804,832`); neither figure appears before the pass, and the notice at `crop-operations.ts:1246-1258` is after the fact.
- Drift exists only as a refusal string. `driftOffTarget` and `sprayAdjacentSensitive` decide the wind/direction/buffer risk (`application-constraints.ts:459-481,335-346`), but there is no cone, buffer line, deposition factor or named neighbour anywhere in the dashboard.
- Rainfast is a label magnitude (`pest-desk.tsx:1978`) with no countdown, rain probability or rework cost; the washout consequence is engine-side only (`application-constraints.ts:294-300`).
- A stopped job is not modelled as held: there is no job state, remaining area, next window or resume verb, so the prompt's central "held, not failed" promise cannot be seen.
- No spray ticket per job: the label catalog is per product, and field, product, rate and window are spread across the generic `spray_field` form (`action-fields.ts:544-556`) with no buffer or stop-rule summary.
- No season recap row compares stopped and breached jobs.
- The glossary has no rainfast, drift or breach entry.
- What already works honestly should be kept: the bloom-spray hazard is stated plainly with an alternative (`pest-desk.tsx:1582-1590`), and the label panel marks its magnitudes "provisional" with a basis line (`pest-desk.tsx:2016,2059-2063`).

## Proposed UX

- **Spray desk > Job card** for each planned or running spray: field name with acres, product with rate and buffer, one stop-rule line each for wind and rain, and the rainfast interval. The card is the ticket.
- **Live gauge** on the job card: a wind number with units, a direction arrow, a rain outlook chip, and one state word `GO / CAUTION / STOP` with the rule named (`wind 22 km/h over the 20 km/h label limit`). The measured value is labelled `at the field`; the forecast is a band with its timestamp.
- **Stop dialog** when the rule trips: `Wind 22 km/h, over the 20 km/h label limit. Stop the job or continue at the breach price?` with two buttons - `Stop` primary and `Continue - $90 breach` secondary. Continue requires an acknowledgement and an optional bounded reason note.
- **Breach preview inside the dialog** before Continue: the priced penalty, the buffer distance, the drift factor and the neighbour or regulator line - never only on the receipt afterwards.
- **Drift panel**: a simple downwind cone with the buffer line, the deposition factor at the edge, and the nearest sensitive neighbour named with distance.
- **Rainfast countdown** on the job card: hours remaining, rain probability with uncertainty, and the rework cost if washed off.
- **In-dialog receipt** after stop or breach: stopped or breached, area covered, product used, the price applied, drift factor and neighbour line, with `Resume tomorrow` or `Done`. A stopped job stays on the card as `Held at 60% · next window tomorrow morning`.
- **Season recap**: stopped jobs, breached jobs, breach spend and rework cost, with one sentence on the difference.

Primary flow: ticket -> gauge -> start -> rule trips -> stop dialog with price -> stop (held) or priced breach -> receipt -> resume or rework.

## Data and server needs

- Surface `get_spray_stop_status` in `action-catalog.ts` as a read-only job check, and give the spray job card the same verdict it returns (`observability.ts:2821-2890`).
- A spray job state that can be `held` with remaining area and a next window - work orders already carry field and effect data (`spray-ticket-terms.ts:341-367`), so the held state should be a first-class order status, not a client label.
- The breach price must be published before completion: the rebook debit (`crop-operations.ts:1238`), the compliance penalty (`compliance.ts:832`) and the drift factor (`spray-ticket-terms.ts:287-339`) as one preview object.
- Drift geometry (wind direction, sensitive neighbour bearing and distance) from the engine (`application-constraints.ts:71-100`), not a client computation.
- Rainfast remaining hours and rain probability with the forecast timestamp from engine weather.
- Recap rows from the ledger and compliance notices.

## Accessibility

- The gauge has a numeric readout plus a text state, never colour alone, and its accessible text includes the wind number, the unit and the rule that tripped.
- Breach price and drift factor use units and tabular figures.
- The stop dialog is keyboard reachable, has `Stop` as the safe default, and `Escape` returns to the job without committing.
- Reduced motion: the wind arrow updates without spinning.
- Plain-language tooltips for rainfast, drift and breach.
- At 360 px the stop dialog keeps STOP as the primary full-width control and Continue as a secondary outlined one with no horizontal overflow; both are 44 px.
- Axe: no serious or critical violations with the stop dialog open.

## Player mental model and learnability

- **Prerequisites:** wind and rain affect spraying; labels have limits; drift can affect neighbours.
- **Likely misconception:** "A small rain after spraying is fine." Rainfast is a minimum dry period - the countdown shows what remains.
- **First success:** stopping a job when the gauge trips and resuming cleanly.
- **Teaching order:** ticket -> gauge -> stop -> breach price -> drift -> rainfast -> rework.
- **Safe practice:** practice mode with a calm field and a low breach price.

## Usability risks

- **The stop is read as a failure** - prevention: "held", not "failed", with the next window; recovery: resume.
- **The breach price is discovered after continuing** - prevention: priced in the dialog; recovery: the receipt itemizes it.
- **Drift is only a number** - prevention: the cone and buffer make it spatial; recovery: the panel names the neighbour.
- **Trust risk: the gauge disagrees with the forecast** - prevention: label the gauge as measured at the field and the forecast as a band with a time; recovery: both stay visible.
- **The breach button is hit by reflex** - prevention: it is secondary, labelled with the price, and needs an acknowledgement; recovery: the receipt itemizes what was charged.
- **A held job is forgotten** - prevention: the held state stays on the job card with the next window; recovery: the journal and resume.

## Emotional experience and pacing

- **Before:** professional caution.
- **During:** alertness as the wind moves and the window narrows.
- **After:** either the quiet pride of a clean receipt or the weight of a priced breach.
- **Peak and ending:** the peak is the stop decision; the ending is the receipt. Remove the thrill of "getting away with it".

## Juice and feedback moments

- **Gauge crosses the rule** (level 2): the state chip flips to STOP with the rule named; reduced motion: static chip; sound: one alert tone, opt-in.
- **Clean spray completes** (level 2): the receipt posts with a check and the area covered; reduced motion: static check; sound: one pass, opt-in.
- **Rainfast expires** (level 3): the countdown clears and the block is marked protected; reduced motion: static mark; sound: a soft chime, opt-in.

## Open questions

- Is the breach price a flat fee, a scaling penalty, or both?
- How should a mid-job stop split the remaining area - resume or restart?
- Should the neighbour consequence of drift appear in the same session or later?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spray ticket shows stop rules, buffer, drift terms and rainfast interval.
- [ ] A wind or rain rule trip offers stop or a priced breach, never a silent continue.
- [ ] The breach receipt itemizes the penalty and the drift factor.
- [ ] Rain inside the rainfast interval forces rework with its cost shown.
- [ ] Forecast uncertainty is shown on the gauge and window.
- [ ] No raw field or product id appears; field, product and window are pickers and the reason note is bounded and optional.
- [ ] The breach price and drift factor appear in the stop dialog before Continue, and the receipt itemizes them.
- [ ] STOP is the default and primary action; continuing requires an explicit acknowledgement.
- [ ] The gauge carries the measured value with units and the forecast band's time, and nothing is colour-only.
- [ ] A test names the stop-not-failure copy and asserts the job is held, not failed.

## Core dependencies (out of scope)

- Stop rules, breach pricing, drift deposition and rainfast are engine authority (`application-constraints.ts`, `spray-ticket-terms.ts`, `crop-operations.ts`); the UI presents them.
- Field weather comes from the engine; the UI shows measured conditions and forecast bands, never its own forecast.
- Community or regulator consequences of a breach are engine records (`compliance.ts:866-890`); the UI presents them.
