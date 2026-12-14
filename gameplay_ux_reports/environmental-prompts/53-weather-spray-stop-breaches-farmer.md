# Weather spray stops and breaches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already projects a live `sprayStop` per field and prices stop-rule breaches, drift and rainfast, but the dashboard exposes none of it as a spray decision: no gauge, no stop dialog, no breach price, no drift cone and no rainfast countdown.

## What the prompt asks for

- A spray ticket showing product, rate, buffer, stop rules, drift terms and the rainfast interval before a job starts.
- A live gauge: wind speed and direction, rain outlook, and a GO / CAUTION / STOP state that names the rule that tripped.
- A mid-job stop that holds the job at its remaining area, records the reason, and offers resume when the window clears.
- A breach choice that is priced before the player continues, then itemized on a receipt with the buffer and drift factor.
- A drift picture: downwind cone, buffer line, deposition factor and the affected neighbour.
- A rainfast countdown: hours remaining, rain probability with uncertainty, and the rework cost if it washes off.
- A settled receipt: area, product used, hours, breach or clean result, crop-protection outcome.
- Warnings for wind rising, rain inside the interval, a neighbour downwind, and a job that will finish after the window closes.
- A season recap that compares stopped and breached jobs, and a journal entry for every refusal with the next valid action.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray ticket terms | partial | partial | no | Curated spray action `action-catalog.ts:106-110`; generic schema form `action-dialog.tsx:88-110`; PHI/REI/buffer label checks `crop-desk.tsx:508-520`, `input-plan.ts:552-600`; no ticket card anywhere |
| Live conditions gauge | no | partial | no | Manual weather card shows wind/humidity/forecast band `weather-card.tsx:74-107`; machine dossier wind warning `machine-dossier.ts:1232-1244`; Guided top bar only high/low/rain `farm-summary.tsx:83-88` |
| Mid-job stop, held and resumed | no | partial | no | Work-order `paused_weather` copy and resume plan `machine-dossier.ts:516-517`, `machine-dossier.ts:547`; no spray-specific stop dialog |
| Breach priced before continuing | no | no | no | Engine `priceSprayStopBreach` `spray-ticket-terms.ts:282-340` is never rendered |
| Drift cone, buffer, deposition | no | partial | no | `get_drift_risk` form only `community.ts:1864-1904`; buffer in glossary `glossary.ts:409-415`; no spatial panel |
| Rainfast countdown and rework | no | partial | no | Rainfast is only a schema field on `spray_field` `field-work.ts:374`; no countdown or rework cost |
| Settled receipt | partial | partial | partial | Generic settlement ticket `action-dialog.tsx:88-110`; transcript lists calls `RunDetail.tsx:607-620`; no spray-specific receipt |
| Warnings before commitment | partial | partial | no | Suggestions only route frost/heat/pest `suggestions.ts:76-95`; spray hint `hints.ts:9-10` |
| Season recap stopped vs breached | no | no | no | Recap rows are money/score/decision categories `season-recap.ts:19-40` |

Legend: yes = first-class surface for the requirement; partial = data, a generic form or a fragment exists; no = nothing in the dashboard.

## Gaps

- `sprayStop` is projected per field with the work-window status, code, enabling tool, forecast band and drift decision (`observe-views.ts:3120-3165`, typed at `observe.ts:1208-1227`), but no frontend file reads it; `field-desk.tsx` flattens nested objects one level (`field-desk.tsx:116-126`) and only displays `HINT_GROUPS` matches (`field-desk.tsx:80-96`, `field-desk.tsx:216-227`), so the stop state is invisible.
- The Manual weather card shows the spray window chip (`weather-card.tsx:137-151`) but not the drift decision, the label wind limit or the rainfast requirement; the Guided Farm has no weather strip at all.
- `get_spray_stop_status` returns the work window, the formatted stop rule and the breach reasons (`observability.ts:2825-2893`), yet the action dialog treats it as an unlabeled specialist tool with no readout of the result.
- The breach price exists only after the fact: `sprayStopBreach` and `priceSprayStopBreach` (`spray-ticket-terms.ts:263-340`) are not previewed in the confirm step, and the settlement ticket does not itemize wind/rain breach, buffer or drift.
- Rainfast is enforced in the engine (`application-constraints.ts:209-218`, `application-constraints.ts:295-300`) but the UI never shows hours remaining or the rework cost; the glossary defines PHI but not rainfast (`glossary.ts:142-149`).
- There is no spray job card: the pest triage wizard ends at "Open treatment form" (`pest-triage-wizard.tsx:270-287`) and hands off to the generic action dialog.
- `get_drift_risk` accepts caller wind values that the engine deliberately ignores (`community.ts:1882-1904`); the generic form still invites them, which teaches a false cause.
- The season recap has no spray discipline row, so a stopped job and a breached job look identical in the end-of-year story.

## Proposed UX

Primary flow, spray job card on the Crop desk (one card, three layers):

1. **Ticket header** - field, product, rate, acres, and three read-only chips: `Buffer 15 m`, `Rainfast 6 h`, `Wind limit 20 km/h`. Each chip opens a one-line explanation; the full ticket sits one layer down in a details drawer.
2. **Gauge row** - a small compass arrow (static glyph when reduced motion), `Wind 14 km/h from SW`, `Rain 0.4 mm`, and a state chip `GO` / `CAUTION` / `STOP · wind`. The state is word + icon + number, never colour alone. The forecast band is drawn beside it as a faint range with "forecast, issued today" so a measured gauge and a forecast are never conflated.
3. **Start** - the primary button. Confirm step previews the drift factor at the buffer edge, the rainfast interval against tonight's rain chance, and the expected finish day versus the window. Everything numeric is labeled `estimate` until settlement.
4. **Mid-job stop dialog** - when the rule trips: "Wind 22 km/h, over the 20 km/h label limit. The job is held at 60% (2.4 ac left)." Two buttons: `Stop and hold` (safe default, shows the resume window) and `Continue - breach price $180 + standing hit` (secondary, styled as a deliberate risk). The breach price, the neighbour line and the drift factor are in the dialog, not after it.
5. **Receipt** - posted to the journal and openable: area, product litres, machine hours, `clean` or `breached (wind)`, the penalty line, the drift factor, and the crop-protection result. A wet-window job adds `Rainfast not met: rework 1.2 ac - $95`.
6. **Resume** - the held job stays on the plan tray with "next window: tomorrow 06:00-10:00" and a single `Resume` verb.

Progressive disclosure: new players see the ticket chips and the gauge only; the drift panel, breach price and rainfast countdown unlock at the first CAUTION or after the first tutorial spray. The season recap gains one row: `Spray discipline: 6 clean, 2 held, 1 breach`.

## Data and server needs

- A typed frontend read of the existing `sprayStop` field projection (`observe.ts:1208-1227`): work-window status/code, enabling tool, forecast band, drift decision code/risk/tolerance.
- The label terms needed for the ticket (max wind, rainfast hours, buffer) from the spray label record already parsed by `labelChecks` (`input-plan.ts:552-600`); expose them as a label view instead of re-parsing fields in the UI.
- The breach preview should call the existing stop-rule comparison (`spray-ticket-terms.ts:263-278`) server-side and return breached reasons plus the priced amount, so the dialog never re-implements the rule.
- Work-order stop state (status, remaining acres, resume window) on the plan-tray projection; the machine dossier already reads `paused_weather` (`machine-dossier.ts:516-517`).
- Settlement ticket fields for product used, hours, breach penalty, drift factor and crop result; the season recap needs stopped/breached counters from the journal.
- Redactions: keep neighbour identity behind the existing community redaction; show "a neighbour downwind" when the id is withheld.

## Accessibility

- The gauge exposes the numeric wind, direction text and the state word; the arrow is decorative with `aria-hidden`.
- Keyboard path: ticket chips -> gauge -> Start -> confirm -> stop dialog -> receipt; focus returns to the job card after each dialog.
- The stop dialog defaults to `Stop and hold`; `Continue` requires the reason note and is never auto-focused.
- Reduced motion: the direction arrow snaps without spinning and the state chip changes without a pulse.
- Money, rates and buffers use tabular figures with units (`km/h`, `m`, `h`, `L`); the drift factor is `0.82x` with a text explanation.
- Glossary entries for rainfast, drift and breach are linked from every use.

## Player mental model and learnability

- **Prerequisites:** wind and rain affect spraying; a label has limits; drift can reach a neighbour.
- **Likely misconception:** "A small rain after spraying is fine." The rainfast chip and countdown show a minimum dry period, not a suggestion.
- **First success:** stopping a job when the gauge trips, then resuming it cleanly the next morning.
- **Teaching order:** ticket -> gauge -> stop -> breach price -> drift -> rainfast -> rework.
- **Safe practice:** practice mode with a calm field, a low breach price, and one scripted wind shift so the stop dialog is seen once before it matters.

## Usability risks

- **The stop reads as a failure** - prevention: "held", not "failed", with the remaining area and next window; recovery: one Resume verb on the plan tray.
- **The breach price is discovered after continuing** - prevention: it is a line in the stop dialog and repeated on the receipt; recovery: the receipt itemizes the penalty.
- **Drift stays an abstract number** - prevention: the cone, buffer line and deposition factor are spatial; recovery: the panel names the affected neighbour or says it is withheld.
- **Trust risk: the gauge disagrees with the forecast** - prevention: label the gauge "measured at the field" and the band "forecast issued today"; recovery: both remain visible side by side.

## Emotional experience and pacing

- **Before:** professional caution - check the ticket, read the sky.
- **During:** alertness as the wind moves and the window narrows; the stop dialog is a responsible pause, not a punishment.
- **After:** quiet pride on a clean receipt, or the weight of a priced breach.
- **Peak and ending:** the peak is the stop decision; the ending is the receipt. Remove the thrill of "getting away with it" by making the breach price boringly explicit.

## Juice and feedback moments

- **Gauge crosses the rule** (level 2): the state chip flips to `STOP` with the rule named and the chip gets one short rise; reduced motion: static chip; sound: one alert tone, opt-in.
- **Clean spray completes** (level 2): the receipt posts with a check and the area covered; reduced motion: static check; sound: one soft pass tone, opt-in.
- **Rainfast expires** (level 3): the countdown clears and the block is marked protected; reduced motion: static mark; sound: a soft chime, opt-in. Milestone only - not on every spray.

## Open questions

- Is the breach price a flat fee, a scaling penalty, or both - and should the dialog show the standing hit separately from the cash hit?
- A mid-job stop: resume on the same order or restart the pass, and who decides?
- Should the neighbour consequence of drift appear in the same session or as a later complaint card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spray ticket shows stop rules, buffer, drift terms and the rainfast interval.
- [ ] A wind or rain rule trip offers stop or a priced breach, never a silent continue.
- [ ] The breach receipt itemizes the penalty and the drift factor.
- [ ] Rain inside the rainfast interval forces rework with its cost shown.
- [ ] Forecast uncertainty is shown on the gauge and the window.

## Core dependencies (out of scope)

- Stop rules, breach pricing, drift deposition and rainfast are engine authority (`spray-ticket-terms.ts`, `application-constraints.ts`); the UI only presents their verdicts.
- Field weather comes from the engine's seeded weather and field weather (`agronomy-field-weather.ts`); the UI shows measured conditions and forecast bands.
- Community and regulator consequences of a breach are engine records (`community.ts`); the UI presents them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - `sprayStop` is projected per field with the work-window status, code, enabling tool, forecast band and drift decision (`observe-views.ts:3120-3165`, typed at `observe.ts:1208-1227`), but no frontend file reads it; `field-desk.tsx` flattens nested objects one level (`field-desk.tsx:116-126`) and only displays `HINT_GROUPS` matches (`field-desk.tsx:80-96`, `field-desk.tsx:216-227`), so the stop state is invisible.
  - The Manual weather card shows the spray window chip (`weather-card.tsx:137-151`) but not the drift decision, the label wind limit or the rainfast requirement; the Guided Farm has no weather strip at all. - likely addressed - verify (matches delivered: weather strip)
  - `get_spray_stop_status` returns the work window, the formatted stop rule and the breach reasons (`observability.ts:2825-2893`), yet the action dialog treats it as an unlabeled specialist tool with no readout of the result.
  - The breach price exists only after the fact: `sprayStopBreach` and `priceSprayStopBreach` (`spray-ticket-terms.ts:263-340`) are not previewed in the confirm step, and the settlement ticket does not itemize wind/rain breach, buffer or drift.
  - Rainfast is enforced in the engine (`application-constraints.ts:209-218`, `application-constraints.ts:295-300`) but the UI never shows hours remaining or the rework cost; the glossary defines PHI but not rainfast (`glossary.ts:142-149`).
  - There is no spray job card: the pest triage wizard ends at "Open treatment form" (`pest-triage-wizard.tsx:270-287`) and hands off to the generic action dialog.
  - `get_drift_risk` accepts caller wind values that the engine deliberately ignores (`community.ts:1882-1904`); the generic form still invites them, which teaches a false cause.
  - The season recap has no spray discipline row, so a stopped job and a breached job look identical in the end-of-year story.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
