# Ambient humidity aeration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the storage desk's lot passport shows moisture, holding temperature, RH, wet hours, mycotoxin risk and silo heating, and the engine computes aeration equilibrium, prices fan hours and dryer fuel, and settles moisture and damage at sale, but the equilibrium comparison, the 7-day aeration window, the fan-hours control and the dryer preview never reach the player.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/52-ambient-humidity-aeration-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 200 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The bin card shows moisture, target, ambient temperature and humidity, and the… | UNEXPECTED FAIL | Error: the farm holds grain lots · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-52-a-0e8a9-d-the-equilibrium-estimate-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-52-a-0e8a9-d-the-equilibrium-estimate-/error-context.md) |
| Aeration on a humid night is warned against, and the moisture effect is shown | gap holds | gap: there is no aeration window card, no humid-night warning and no moisture-direction readout (down or up) before the fan starts - aeration on a wetting night raises moisture, charges the fan and gives no warning or refusal (AHA-02) [assertion: Error: expect(locator).toBeVisible() failed] |
| The dryer previews fuel, final moisture and heat-damage risk | gap holds | gap: the dryer is a generic manage_storage verb - there is no batch dialog previewing fuel, final moisture and heat-damage risk (action-catalog.ts:830-838; drying.ts:754-850); the heat share is always 0 because nothing can set the dryer above the 60 C ceiling (AHA-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| The settlement ticket attributes moisture and heat dockage | gap holds | gap: no grain settlement ticket separates moisture dockage from heat dockage and attributes each to the lot or batch that caused it (settlement-preview.ts:358-366); heat dockage cannot occur at all (AHA-01) [assertion: Error: expect(locator).toBeVisible() failed] |
| Forecast windows show uncertainty, and unpublished values show unavailable | gap holds | gap: there is no 7-day aeration window strip with an uncertainty note, and unpublished forecast values are not marked unavailable (weather-strip.tsx:161-173); humidity is a provisional daily mean with no hourly window (AHA-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw bin or lot id appears; bins and lots are pickers and the night is chosen from… | gap holds | gap: there is no bin/lot picker and no rated 7-day night strip; storage records are listed by raw id [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| Fan hours are bounded and defaulted, and the cost updates before the fan starts | gap holds | gap: the manage_storage form exposes no fan-hours stepper (the engine defaults to 24 h and caps it at AERATION_MAX_AIRFLOW_HOURS_PER_CALL) and no live fan cost line (action-fields.ts:715-728) [assertion: Error: expect(locator).toBeVisible() failed] |
| The equilibrium target and moisture direction are shown next to the current moisture… | gap holds | gap: there is no pre-start summary pairing current moisture with the equilibrium target and the moisture direction [assertion: Error: expect(locator).toBeVisible() failed] |
| The fan and dryer end in an in-card receipt reconciling the estimate with the settled… | gap holds | gap: no in-card fan or dryer receipt exists to reconcile estimated moisture with settled values and the power or fuel cost, and the dryer estimate can use a different capacity than the live batch (AHA-07) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the humid-night warning and asserts the fan start is not silent | gap holds | gap: the fan cannot be started from the desk, so a humid night produces no warning before the start control - the engine charges the fan even when equilibrium is above the lot moisture (AHA-02) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The bin card shows moisture, target, ambient temperature and humidity, and the…` fails before its gap marker: Error: the farm holds grain lots · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.



### Notes

- 1 test fails on an empty grain-lot list: `air.lots.length` is `0` ("the farm holds grain lots", `Expected: > 0`, `Received: 0`), so the per-lot moisture and equilibrium assertions never run.
<!-- test-run-evidence:end -->

## What the prompt asks for

- A bin read: grain moisture, target moisture, ambient temperature and RH, and whether the fan is running.
- Equilibrium shown next to current moisture, so the player sees whether tonight's air helps or hurts.
- Aeration done wisely: start, stop and schedule the fan, with hours and cost visible.
- Drying done deliberately: fuel per batch, target moisture and heat risk previewed.
- Heat damage made visible before the batch, with its price effect.
- Honest settlement: final moisture and damage attributed in the delivered bushels and revenue ticket.
- The weather rhythm taught: humid nights are bad for aeration, and the week strip shows the good windows.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin read (moisture, target, ambient, fan) | partial | partial | partial | Lot passport `lot-quality.ts:428-505`; storage hints `storage-desk.tsx:241-352`; no target or fan state line |
| Equilibrium beside current moisture | no | no | partial | Computed at `observability.ts:270-273`; returned by aeration at `storage.ts:1720-1738`; no client reader |
| Aerate: start / stop / schedule, cost | no | partial | partial | `aerateStorage` at `storage.ts:1698-1740`; `manage_storage` fields `action-fields.ts:715-728`; no stop or schedule verb |
| Dry a batch with preview | partial | partial | partial | `dry-grain` action `action-catalog.ts:830-838`; dryer engine `drying.ts:38-106,556-621` |
| Heat-damage share and price effect | no | partial | partial | Dryer engine settles damage (`drying.ts:754-850`); no preview in the desk |
| Settlement ticket attribution | partial | partial | partial | Grain sale wizard `grain-sale-wizard.tsx:153-158`; dockage explanations `settlement-preview.ts:38-66,358-366` |
| 7-day humidity window rating | no | no | no | Weather strip shows temp and rain only (`weather-strip.tsx:161-173`) |
| Humid-night warning | no | partial | partial | No UI; the engine's equilibrium result is the only signal (`drying.ts:1192-1230`) |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- Equilibrium moisture is never shown. It is computed for the storage status (`observability.ts:270-273`) and returned after aeration (`storage.ts:1720-1738`), but no Astro module reads it - a search for `equilibrium` in `src/_astro` returns nothing - so the central lesson ("the fan can wet grain") has no surface.
- Fan hours are not a control. The `manage_storage` form exposes only action, structure, lot and target moisture (`action-fields.ts:715-728`); `aerateStorage` defaults to 24 hours (`storage.ts:1705`) and caps at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL` (`drying.ts:592`), so the player can neither pick 4 hours nor see the cost change with the stepper.
- There is no fan state, stop or schedule. The action list in `action-fields.ts:181-194` has `aerate` but no hold/stop, and the lot passport only shows `ventilationOn` when the projection happens to publish it (`lot-quality.ts:480-483`).
- There is no 7-day aeration strip. The weather strip's outlook is temperature and precipitation per day (`weather-strip.tsx:161-173`); no night is rated good, marginal or poor by drying potential, and no uncertainty note is attached.
- The dryer is a generic verb. `action-catalog.ts:830-838` opens `manage_storage` with `dry_batch`; there is no batch card with capacity, fuel, hours, moisture in/out, or the heat-damage share and price effect that the engine settles (`drying.ts:754-850`).
- Heat damage is discovered at sale: the settlement explanations exist (`settlement-preview.ts:358-366`) but nothing ties a dryer batch to the delivered bushels and net revenue afterwards.
- The lot-heating suggestion points at `store-grain` (`suggestions.ts:30,218-230`), the wrong verb for a hot lot - it should open aeration or drying.
- No season comparison of aeration against drying cost exists (`season-recap.ts:512-524` covers irrigation only).
- The glossary has no equilibrium, aeration or dockage entry (`glossary.ts` water entries are ditch, culvert and retention at 500-542).

## Proposed UX

- **Grain desk > Bin card**: a moisture dial with the target line, an equilibrium marker for tonight labelled `Tonight's air settles to 13.8% (estimate)`, temperature and RH chips, `Fan: idle / running 4 h`, and hours run today. The dial's accessible name is the moisture number with its unit.
- **Aeration window card**: a 7-day strip, each night rated `good / marginal / poor` with an icon and a word, a one-line reason (`air 62% RH at 12 °C - drier than the grain`), and an uncertainty note with the time the forecast was made. Poor nights are disabled with their reason in the night picker.
- **Run the fan form**: lot picker (name, crop, moisture), hours as a bounded stepper (1-24, default 4) with the cost per hour updating, and a summary above the start button: hours, cost, equilibrium target and the moisture direction (`down` or `up`). A humid night shows `up` and a warning before the fan starts.
- **In-card receipt** after the run: hours run, moisture before -> after, equilibrium reached toward, power cost, and a journal link - not a toast.
- **Dryer batch dialog**: capacity bu/h, batch size, fuel, hours, moisture in/out, heat-damage share and a price-impact estimate; the confirm repeats them. The receipt posts final moisture, damage and cost.
- **Settlement ticket**: delivered bushels, moisture, heat damage, dockage and net revenue, every line attributable to the lot and batch that caused it.
- **Alert**: `Humid night: the fan would add moisture. The next dry night is Thursday.` with a one-click jump to that window.

Primary flow: bin card -> moisture vs equilibrium -> window card -> pick a good night -> fan-hours summary -> run -> in-card receipt -> dryer only when the weather refuses -> settlement ticket.

## Data and server needs

- Project per-lot `equilibriumMoisturePct`, fan state, hours run today and target moisture into the storage desk context (`observability.ts:240-400` is the source of the equilibrium; `storage.ts:1698-1740` is the source of fan cost and exchange rate).
- Add `airflowHours` (bounded 1-24, default 4) to `action-fields.ts:715-728` and echo the engine cap.
- A rated 7-day humidity strip from engine weather - the drying potential of each night - with a forecast timestamp and band, never a client-side forecast (`weather.ts` owns daily humidity).
- Dryer batch projection (fuel, final moisture, heat-damage share, price impact) from the same engine functions that settle the batch (`drying.ts:556-850`).
- Settlement lines linked to the batch id so the ticket can attribute dockage (`settlement-preview.ts:66,358-366`).
- Recap rows comparing aeration power cost with dryer fuel and dockage.
- Glossary entries for equilibrium, aeration and dockage.

## Accessibility

- The moisture dial also reads as a number with units and a text status (`13.8% - below target`), and the equilibrium marker has a text equivalent.
- Good, marginal and poor nights are icon plus word, never colour alone.
- Fuel, power and money use tabular figures; hours are integers with `h`.
- Reduced motion: the dial snaps to the new value and the airflow indicator holds static.
- Plain-language tooltips for equilibrium, aeration and dockage.
- At 360 px the bin card keeps the moisture number, unit and status above the dial with no horizontal overflow; start, stop and the hour stepper are at least 44 px.
- Axe: no serious or critical violations on the grain desk; the dial's accessible name matches its visible number.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; air can dry or wet grain; heat dries fast but can damage.
- **Likely misconception:** "Running the fan always dries grain." If the air is more humid than the grain, the fan wets it - the equilibrium marker shows this directly.
- **First success:** comparing equilibrium with bin moisture and choosing a good night.
- **Teaching order:** moisture -> equilibrium -> fan window -> cost -> dryer -> heat damage -> settlement.
- **Safe practice:** practice mode with a small bin and a cheap fan run.

## Usability risks

- **The fan is run on a humid night** - prevention: the window rating and a warning before start; recovery: stop and show the moisture rise.
- **The moisture estimate is read as final** - prevention: label estimates and distinguish them from the settled ticket; recovery: the settlement reconciles.
- **Heat damage is discovered only at sale** - prevention: show the share in the dryer preview; recovery: stop the batch and see the settled damage.
- **Trust risk: a forecast flips silently** - prevention: show the band and the time the forecast was made; recovery: the strip marks the changed night.
- **The fan cost is assumed zero** - prevention: the cost line updates with the hour stepper; recovery: the receipt posts the actual power cost.
- **A scheduled night silently becomes a no-op** - prevention: a poor night is disabled with `air too humid - next good night Thursday`; recovery: the next good window is one click away.

## Emotional experience and pacing

- **Before:** quiet responsibility for a full bin.
- **During:** a patient, weather-watching rhythm with small satisfying decisions.
- **After:** either the calm of a bin at target or the sting of a dockage.
- **Peak and ending:** the peak is a dry night that brings the bin to target; the ending is the settlement ticket. Remove the feeling that the fan is free.

## Juice and feedback moments

- **Fan starts on a good night** (level 2): the airflow indicator turns and the equilibrium marker glows; reduced motion: static indicator; sound: a soft fan hum, opt-in.
- **Moisture reaches target** (level 3): the dial settles on target with a check; reduced motion: final number; sound: one gentle chime, opt-in.
- **Settlement ticket** (level 2): each dockage line posts in turn and the net settles; reduced motion: all lines at once; sound: a ledger click, opt-in.

## Open questions

- Should equilibrium be shown as a number, a marker, or both?
- How much forecast uncertainty is useful before the window rating feels mushy?
- Is the dryer a per-bin tool or a shared machine in this game?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The bin card shows moisture, target, ambient temperature and humidity, and the equilibrium estimate.
- [ ] Aeration on a humid night is warned against, and the moisture effect is shown.
- [ ] The dryer previews fuel, final moisture and heat-damage risk.
- [ ] The settlement ticket attributes moisture and heat dockage.
- [ ] Forecast windows show uncertainty, and unpublished values show unavailable.
- [ ] No raw bin or lot id appears; bins and lots are pickers and the night is chosen from the rated 7-day strip.
- [ ] Fan hours are bounded and defaulted, and the cost updates before the fan starts.
- [ ] The equilibrium target and moisture direction are shown next to the current moisture before commitment.
- [ ] The fan and dryer end in an in-card receipt reconciling the estimate with the settled values.
- [ ] A test names the humid-night warning and asserts the fan start is not silent.

## Core dependencies (out of scope)

- Equilibrium moisture, aeration effect, drying fuel and heat damage are engine models (`drying.ts:1192-1355`); the UI displays them.
- Daily humidity and temperature come from engine weather; the UI never computes its own forecast.
- Settlement and dockage rules remain engine authority (`settlement-preview.ts` reads them, never re-derives them).
