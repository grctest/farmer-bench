# Weather spray stops and breaches - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/53-weather-spray-stop-breaches-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and strongly so on the *label*, weakly on the *decision*. The Pest desk's protection-label catalog publishes exactly the terms the prompt asks to show: max rate, wind cap in mph and m/s, PHI, REI, rainfast hours and buffer metres (`src/_astro/src/components/game/pest-desk.tsx:1968-1999`), sourced from `protectionLabelCatalog()` which reads `maxWindMs`, `maxWindMph`, `rainfastHours`, `bufferM` and `stageWindow` from the observation (`src/_astro/src/game/pest-plan.ts:483-572`). The `StageWindowStrip` renders stage/PHI windows (`pest-desk.tsx:288-291,447,1865-1878`) and the crop-protection view offers Spray / Wait / Release with "loss band is advisory" (`pest-desk.tsx:1312-1383,1454-1474`). But there is no live wind/rain gauge, no GO / CAUTION / STOP state, no mid-job stop verb, no priced breach choice, no downwind drift cone, no rainfast countdown and no in-dialog receipt. Spray is a one-shot action form: `spray_field` takes rate, water volume and an optional nozzle id, with machine, operator, product and rate as extra inputs (`src/_astro/src/game/action-fields.ts:565-577`; `src/_astro/src/game/action-catalog.ts:235-242`). The weather surface states "Today only - the engine publishes no future-day verdict" (`src/_astro/src/components/game/weather-strip.tsx:163-169`), so a rain-risk band inside a rainfast window cannot be shown honestly. Obeying a stop currently has no surface on which to happen.

## What the prompt asks for

- A spray ticket showing product, rate, buffer, stop rules (rain/wind), drift terms and rainfast interval.
- A live gauge with wind speed/direction, rain band and a word state (GO / CAUTION / STOP) naming the rule that tripped.
- A mid-job stop that holds the job at the covered area rather than failing it, with a resume window.
- A breach choice priced *before* Continue, with an explicit acknowledgement and a secondary button.
- A drift panel showing a downwind cone, buffer line and deposition factor at the edge.
- A rainfast countdown with rain probability, uncertainty and rework cost.
- A receipt itemizing area covered, product used, price applied, drift factor and neighbour/regulator line.
- Held jobs remaining visible on the job card with the next window; all refusals journaled.
- Work orders with an operator and machine; automation pauses on the stop rule but never continues without a priced human choice.
- Pickers for field, product and window; a bounded optional breach-reason note; no raw ids.
- Accessibility: numeric gauge + text state, tabular breach price and drift factor, keyboard-safe dialog with STOP default, 360 px, 44 px, axe clean.
- Season recap comparing stopped and breached jobs.

## Current UX support

Legend: yes = dedicated labelled surface; partial = reachable through a generic card, form or log; no = absent from the current client.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Product rate, buffer, rainfast, wind cap | partial | partial | partial | `src/_astro/src/components/game/pest-desk.tsx:1968-1999` renders Wind cap, PHI, REI, Rainfast and Buffer from `src/_astro/src/game/pest-plan.ts:483-572`. |
| Stop rules named as a ticket | no | no | no | No `STOP`/`CAUTION` state or rule text exists; `pest-desk.tsx:1312-1383` offers Spray/Wait/Release only. |
| Live wind-speed and direction gauge | no | no | no | `weather-strip.tsx:173-186` shows seeded day bands, not a measured field gauge or direction arrow. |
| Rain radar / rainfast countdown | no | no | no | `pest-plan.ts:487` publishes `rainfastHours` as a label constant; no countdown or rain probability is rendered. |
| Start a spray job | partial | partial | partial | Curated `spray` action (`src/_astro/src/game/action-catalog.ts:235-242`) with bounded rate (`src/_astro/src/game/action-fields.ts:565-577`). |
| Mid-job stop / hold, not fail | no | no | no | No stop verb in `action-catalog.ts`; `src/_astro/src/game/language.ts` has no held-job code. |
| Priced breach before Continue | no | no | no | No breach price appears in any frontend view; `language.ts:230,516,527,629` mention covenant/CRP/GVW breaches, not spray. |
| Drift cone, buffer line, deposition factor | no | no | no | `language.ts:161-162` has `DRIFT_RISK_EXCEEDED` copy but no spatial panel; `pest-plan.ts:567` publishes a buffer number only. |
| Breach receipt with neighbour line | no | no | no | Shared `ToolReceipt` (`src/_astro/src/components/game/action-dialog.tsx:1043-1129`) has no breach/drift lines. |
| Bloom-spray hazard warning | partial | partial | partial | `pest-desk.tsx:1591-1594`: "Bloom spray hazard: foraging hives are beside this field. Do not spray at bloom." |
| Last spray mode and day | partial | partial | partial | `pest-desk.tsx:1633-1635,1913-1947` shows last mode/day and resistance history. |
| Forecast uncertainty shown | partial | partial | partial | `weather-strip.tsx:168-186`: "estimate · seeded", bands from a 3-day outlook, uncertainty not published for some days. |
| Field/product/window pickers | partial | partial | partial | `src/_astro/src/game/entity-choices.ts:39` supplies field choices; action form uses labels (`action-fields.ts:753-754`), but the job form prints raw ids in many panels (`pest-desk.tsx:410`). |
| In-dialog receipt and next window | partial | partial | partial | Receipt stage exists (`action-dialog.tsx:1043-1129`) but cannot carry a hold/resume decision. |
| 360 px / 44 px / axe | partial | n/a | n/a | `src/_astro/src/components/ui/button.tsx:21-31` gives h-6 to h-9 controls, below 44 px. |

## Gaps

- **The label is published but never becomes a stop rule.** `src/_astro/src/game/pest-plan.ts:483-572` computes the wind cap, buffer and rainfast from the catalog; `src/_astro/src/components/game/pest-desk.tsx:1968-1999` prints them in a catalog panel, but the spray form (`action-fields.ts:565-577`) never checks a live reading against them, so no GO / STOP state exists.
- **No live conditions.** The weather strip offers seeded bands and explicitly withholds future-day verdicts (`weather-strip.tsx:163-186`); there is no field-measured wind arrow or radar band to compare with `maxWindMph`.
- **No mid-job state machine.** `action-catalog.ts` lists one-shot verbs; no `stop_spray`, `resume_spray` or held-job record reaches the UI, and `language.ts` has no "held" copy.
- **No breach price or acknowledgement.** No priced Continue exists in `action-fields.ts` or the preview lines (`src/_astro/src/game/settlement-preview.ts:64-92`); the prompt's central ethical choice is unrepresentable today.
- **Drift is a number, not a picture.** `language.ts:161-162` names drift risk and `pest-plan.ts:567` publishes buffer metres, but no cone or neighbour line is drawn anywhere in `src/_astro/src/components/game`.
- **Rainfast is a label constant, not a clock.** `pest-plan.ts:487` publishes `rainfastHours`; no countdown, rain probability or rework cost is rendered, so "a small rain after spraying is fine" goes uncorrected.
- **Advisory, not settled.** Crop protection views say "loss band is advisory" (`pest-desk.tsx:1364`) and "Provisional profile ... never settles" (`:1474`); there is no job receipt to settle.
- **Raw ids in the desk.** `pest-desk.tsx:410` offers "Copy id", and record rows print ids, unlike the prompt's picker-only rule.
- **No season comparison of stopped vs breached jobs.** `src/_astro/src/game/season-recap.ts:810-816` has no spray-compliance panel.

## Proposed UX

- **Reuse the Pest desk as the spray job card.** Add a `Ticket` section that assembles the already-published label terms (`pest-desk.tsx:1968-1999`) into one ticket: product + rate, wind cap, rainfast interval, buffer and the stop rules in plain words. No new desk.
- **Live gauge.** Beside the ticket, show measured wind speed with a direction arrow and a word state `GO / CAUTION / STOP` with the tripped rule named ("Wind 22 km/h over the 20 km/h label limit"). If the engine publishes no field measurement, show "Conditions not published" and disable Start rather than guessing — mirroring `weather-strip.tsx:163-169`.
- **Stop dialog with a safe default.** While a job is running, a gauge trip opens a dialog: primary full-width `STOP`, secondary outlined `Continue and breach · $X`. The price, buffer and drift factor are printed in the dialog *before* Continue, plus an acknowledgement checkbox. STOP holds the job at the covered area and shows the next window; it never says "failed".
- **Drift panel.** A small downwind cone with the buffer line and the deposition factor at its edge, paired with a text equivalent ("downwind neighbour at 40 m · deposition factor 0.18") so nothing is colour-only.
- **Rainfast countdown.** Hours remaining, rain probability with its band and timestamp, and the rework cost, using the `rainfastHours` label (`pest-plan.ts:487`). When the engine withholds a probability, say "not published", never 0%.
- **In-dialog receipt.** The stop dialog settles into a receipt — stopped or breached, area covered, product used, price applied, drift factor, neighbour line — with `Resume tomorrow` and `Done`, reusing `ToolReceipt` (`action-dialog.tsx:1043-1129`).
- **Plan queue and automation.** Held jobs appear as a stranded row in `src/_astro/src/components/game/work-orders-desk.tsx:222-248` with the resume window; automation shows "pauses on stop rule" and any auto-continue is a priced human confirmation.
- **Season recap.** Add stopped-vs-breached counts, price paid and rework cost to `season-recap.ts:810-816`.
- **Empty state:** "No spray jobs today. The ticket card opens when a spray is planned."

## Data and server needs

- Publish a field-level `sprayConditions` observation: measured wind speed and direction, rain band, measured-at time and a `GO/CAUTION/STOP` verdict with the rule name, so the gauge can compare against `maxWindMph`/`maxWindMs` already in `pest-plan.ts:483-486`.
- Publish a breach price with its basis and a `breachReceipt` line (penalty, drift factor, buffer, neighbour/regulator record) in the action preview (`src/_elysia/app/src/sessions/preview-details.ts:20-64`).
- Publish job state (`areaCoveredPct`, `held`, `resumeWindow`) and a `rainfastCountdown` with rain probability band and rework estimate; the client must not derive them from the label constant.
- Keep `src/_astro/src/game/entity-choices.ts:39` field choices and `entity-options.ts:171` as the source of named pickers; replace raw id copy (`pest-desk.tsx:410`) with display names.
- Seed redaction stays in force (`preview-details.ts:8,30`); no breaker calls or pasted tool names on player surfaces.

## Accessibility

- Keyboard path: Pest desk → ticket → gauge → Stop dialog → STOP/Continue → receipt; focus the default STOP control on open and restore to the job card on close (`action-dialog.tsx:282-285`).
- Gauge carries a numeric readout plus text state; wind unit (km/h or m/s) and rule name are in the accessible name; colour is never the only carrier.
- Breach price and drift factor use tabular figures with units (`src/_astro/src/game/action-fields.ts:71` already unit-tags numeric keys).
- Reduced motion: the wind arrow updates without spinning and the STOP chip is static (`src/_astro/src/styles/global.css:216-218,263-264`).
- 360 px: STOP is primary full-width, Continue secondary outlined, both ≥44 px; current buttons are h-6/h-9 (`src/_astro/src/components/ui/button.tsx:21-31`).
- Axe serious/critical clean with the stop dialog open; the gauge's accessible text names the wind reading, unit and tripped rule.
- Plain copy: add Rainfast, Drift deposition and Breach price to the glossary — it has Buffer (spray) (`src/_astro/src/game/glossary.ts:661`) and Hazard factor (`:826`) but none of the three.

## Player mental model and learnability

- **Prerequisites:** wind and rain affect spraying; labels have limits; drift can reach neighbours.
- **Likely misconception:** "A small rain after spraying is fine." The countdown shows the remaining dry period and the rework cost.
- **First success:** stopping a job when the gauge trips and resuming cleanly, with a held-state receipt.
- **Teaching order:** ticket → gauge → stop → breach price → drift → rainfast → rework.
- **Safe practice:** Practice mode with a calm field and a low breach price, so both paths can be seen without real loss.

## Usability risks

- **The stop is read as a failure** - prevention: "held at 60%" with the next window; recovery: Resume. Today no held state exists.
- **The breach price is discovered after continuing** - prevention: priced in the dialog before Continue; recovery: itemized receipt. No price is published in the current tree (`action-fields.ts:565-577`).
- **Drift is only a number** - prevention: cone + buffer + named neighbour; recovery: the panel shows which neighbour and the factor.
- **Trust risk: gauge disagrees with the forecast** - prevention: label the gauge "measured at field" and the forecast a band with a timestamp; today the forecast says "estimate · seeded" and refuses future-day verdicts (`weather-strip.tsx:163-186`).
- **Continue hit by reflex** - prevention: secondary, price-labelled, acknowledgement required; recovery: receipt itemizes the charge.
- **A held job forgotten** - prevention: held row on the job card with the next window; recovery: journal and Resume action.

## Emotional experience and pacing

- **Before:** professional caution, with the ticket and gauge in view.
- **During:** alertness as wind moves and the window narrows; the dialog is calm (level 1) so the choice is readable.
- **After:** quiet pride in a clean receipt, or the weight of a priced breach.
- **Peak and ending:** the peak is the stop decision; the ending is the receipt. Remove the thrill of "getting away with it".
- Keep the stop dialog at level 1 and never celebrate a breach (`src/_astro/src/game/juice.ts:7-16`).

## Juice and feedback moments

- **Gauge crosses the rule** (level 2): the state chip flips to STOP with the rule named; reduced motion: static chip; sound: one alert tone, opt-in.
- **Clean spray completes** (level 2): receipt posts with area covered; reduced motion: static check; sound: one pass, opt-in.
- **Rainfast expires** (level 3, earned): countdown clears and the block is marked protected; reduced motion: static mark; sound: soft chime, opt-in.
- No celebration on the priced-breach path; the receipt is sober by policy (`juice.ts:7-16`).

## Open questions

- Is the breach price a flat fee, a scaling penalty, or both — and does the label catalog need a price field?
- How should a mid-job stop split the remaining area: resume from 60% or restart the pass?
- Should the neighbour consequence land this session or later, and can the AI cockpit show it without implying the model caused it?
- Can a rain probability be shown at all when the weather surface publishes no future-day verdict (`weather-strip.tsx:163-169`)?

## Acceptance criteria

- [ ] A student completes the core task without JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The spray ticket shows stop rules, buffer, drift terms and rainfast interval.
- [ ] A wind/rain rule trip offers STOP or a priced breach, never a silent continue.
- [ ] The breach receipt itemizes the penalty and drift factor.
- [ ] Rain inside the rainfast interval forces rework with its cost shown.
- [ ] Forecast uncertainty is labelled; unpublished values show `NotPublished`, not zero.
- [ ] No raw field, product or tool id appears; field, product and window are pickers and the reason note is bounded and optional.
- [ ] STOP is the default and primary action; continuing needs an explicit acknowledgement.
- [ ] The gauge names its measured value, unit and tripped rule, and nothing is colour-only.
- [ ] At 360 px the dialog stacks with no overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test names the "held, not failed" copy and asserts the job is held.

## Core dependencies (out of scope)

- Stop rules, breach pricing, drift deposition and rainfast are engine authority; the UI reads and prices them from the projection.
- Field wind and rain come from the weather engine; the UI may not invent a measured gauge or a future-day verdict the engine withholds.
- Neighbour and regulator consequences are engine records; the UI presents them.
- Work-order hold/resume and rework settlement are engine state transitions; the UI exposes verbs and receipts only.
