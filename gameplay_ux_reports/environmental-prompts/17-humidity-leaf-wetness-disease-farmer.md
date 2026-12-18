# Humidity, leaf wetness and disease - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/17-humidity-leaf-wetness-disease-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Pest desk is much closer than the old verdict suggested: it renders a real pressure-versus-threshold `progressbar` with a plain sentence (`src/_astro/src/components/game/pest-desk.tsx:140-154,1666-1714`), a decide view that names `Leaf-wetness threshold {h} h/day` and says when no live pressure exists (`:1535-1571`), and treatment options with disabled reasons (`:1471-1480,1574-1604`). The Greenhouse board shows inside humidity against a target and a `Disease factor ×N` (`src/_astro/src/components/game/field-desk.tsx:349-438`). The decisive gap is a unit-and-projection mismatch: the server publishes settled/predicted humidity (`src/_elysia/app/src/protocol.ts:2636-2656,3685-3707`) and a real `leafWetnessThresholdHours` (`src/_elysia/app/src/sessions/observation.ts:4494-4508`), but no `leafWetnessHours`, `infectionPressure` or greenhouse disease factor reaches a client view. Guided Farm hides humidity entirely (`src/_astro/src/components/game/weather-strip.tsx:43-67`) while Manual shows a bare `humidity {n}%` chip (`src/_astro/src/components/play/weather-card.tsx:81,105-109`). There is no canopy wetness strip, five-step pressure band, scout report with severity/confidence, rainfast treatment preview or in-dialog scout/spray receipt.

## What the prompt asks for

- Daily relative humidity and rain on the field card, distinct from a neutral default, so dry spells and disease weeks look different.
- Leaf-wetness hours rising after humid nights and rain and falling on dry, windy days, shown as hours, not a badge.
- Wetness hours converting into a five-step pressure band on the stand, with the driver named (hours, temperature, crop stage).
- Scout, then treat or hold, with cost, window and expected effect previewed before commit.
- Covered crops showing their own humidity-driven disease factor, with vent/heat levers and an effect preview.
- Disease-attributed quality and yield loss carried into the harvest summary and reconciled.
- A season recap saying whether the treated block beat the held one.
- A treatment dialog with preselected field, read-only acres, product picker with label rate and rainfast interval, and a bounded rate stepper.
- Scout options grouped by availability with a visible "busy until tomorrow" reason; missing wetness hours read "not reported", not dry.
- Empty/unavailable states and honest estimate labels for pressure, spray effect and greenhouse factor.
- Keyboard path, focus trap, tabular units, 360 px reflow, 44 px targets and axe-clean with the treatment dialog open.
- Brief Manual forms and AI-cockpit views exposing humidity, pressure, scout and treatment deltas.

## Current UX support

Legend: yes = a dedicated, labelled player-facing surface; partial = the value is reachable through a generic meter, row or wizard; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Daily humidity and rain on the field card | partial | partial | partial | Guided `weather-strip.tsx:43-67` has rain mm but no humidity; Manual `play/weather-card.tsx:81,105-109` `humidity {n}%`; server carries it (`protocol.ts:3692,2636-2656`). |
| Leaf-wetness hours as a rising total | no | no | no | `pest-desk.tsx:1561-1563` shows only a `Leaf-wetness threshold {h} h/day`; no accumulated-hours view or projection in `src/_elysia/app/src`. |
| Five-step pressure band with driver | partial | no | no | `pest-desk.tsx:1666-1714` is a two-value Pressure/threshold meter with `aria-valuetext`, not a five-step band; `field-stand-card.tsx:303-396` pest row shows `pressure vs threshold · provisional`. |
| Scout with report severity/confidence | partial | partial | partial | `pest-desk.tsx:1454-1480` re-scout option; `src/_astro/src/components/game/pest-triage-wizard.tsx:300-305` "Triage review" with `state="estimate"`; no severity/confidence rows. |
| Treat / hold with cost and window preview | partial | partial | partial | `pest-desk.tsx:1574-1604` compares spray/release/wait with costs; `src/_astro/src/game/pest-plan.ts` `protectionCompare`; no rainfast step or hot-spot hold receipt. |
| Product picker, rate, rainfast interval | partial | partial | partial | `pest-desk.tsx:1992-1999` shows label rate, PHI, REI, rainfast, buffer, wind cap as facts; `src/_astro/src/game/action-fields.ts:566` `rate_l_ac` with `L/ac`; acres are not read-only derived. |
| Greenhouse humidity and disease factor | yes | partial | no | `field-desk.tsx:281-348,349-438` `Humidity` gauge with target `%`, `Disease factor ×N`, setpoint, degree-hours, sticky traps. |
| Greenhouse vent/heat levers with preview | no | no | no | `field-desk.tsx:418-430` has one generic greenhouse button with no vent/heat steppers or effect preview. |
| Harvest disease-attributed loss | partial | no | no | `crop-desk.tsx:1386-1425` `~{n}% reported loss · estimate`; `src/_astro/src/game/harvest-attribution.ts:176-190,235-307` names causes, no wet-week line. |
| Season recap treated vs held | no | no | no | `src/_astro/src/game/season-recap.ts:393-452` weather rows only; decisions are category counts (`:379-385`). |
| Estimate vs settled honesty | yes | partial | partial | `pest-desk.tsx:1474` "estimate/low and never settles", `:1531` "provisional · no settlement", `:462` "Advisory forecast - not a loss estimate"; `game-flows.tsx:20-24,64-68` estimate/settled chips. |
| Missing values as unavailable | yes | partial | partial | `pest-desk.tsx:1544-1545,1558-1560,1667-1670`; `field-stand-card.tsx:474-492,527` "not reported"/"not published". |
| Disabled option with visible reason | yes | partial | n/a | `pest-desk.tsx:1471-1480` `disabledReason` on OptionCard; `field-desk.tsx:418-430` `title={action.reason ?? action.description}`. |
| Scout suggestion / inbox | partial | partial | partial | `src/_astro/src/game/suggestions.ts:171-177` "Pest pressure is building; scout the field before it spreads."; no "busy until tomorrow" grouping. |
| In-dialog receipt with wetness + band before→after | no | no | no | Generic `Tool receipt` (`src/_astro/src/components/common/game-ui.tsx:489-490`); no disease-specific receipt. |
| Glossary first-use terms | no | n/a | n/a | `src/_astro/src/game/glossary.ts` has no leaf wetness, infection pressure or rainfast entry (environment terms only `:293-333,588-593`). |
| 360 px / 44 px / axe | partial | n/a | n/a | `pest-desk.tsx:1696-1705` labelled progressbar; tabular figures `:1611,1694`; 10 px text and `size="xs"` buttons `field-stand-card.tsx:599-608`; no 44 px rule in these surfaces. |

## Gaps

- **Humidity is published but hidden in Guided Farm.** `observation.ts:5747-5817` puts humidity in each day and the server declares a settled `relativeHumidityPct` view (`protocol.ts:2636-2656`), but `weather-strip.tsx:43-67` never reads it; Manual shows only a chip (`play/weather-card.tsx:105-109`). A dry spell and a humid week look identical on the main game surface.
- **A threshold without the hours.** `pest-desk.tsx:1561-1563` prints `Leaf-wetness threshold 8 h/day` but never the accumulated hours. The engine computes `leafWetnessHours` and `infectionPressure` (`src/farmbench/engine/agronomy.ts:1610-1611,1980-1981`), while the Elysia layer projects only the threshold (`observation.ts:4494-4508`). The player sees the rule and never the state.
- **Two-value meter instead of a five-step band.** `pest-desk.tsx:1666-1714` shows pressure against a threshold with `aria-valuetext`, and the pressure sentence (`:140-154`) names "at or above"/"below", but there is no `low / watch / moderate / high / severe` band, no open date and no driver line tying hours and temperature to the stand.
- **Greenhouse stops at read-only.** `field-desk.tsx:349-438` has humidity, target, disease factor and traps, but a single generic action button (`:418-430`) — no vent/heat steppers, no preview of the humidity or factor change, and no cross-desk alert that a house is above threshold while the player is in the field.
- **Scout report is a wizard, not a report.** `pest-triage-wizard.tsx:300-305` has a review step; there are no rows with disease found, severity, plants sampled or an unreachable-block note, and no confidence note on the band.
- **Rainfast is a fact, not a decision.** `pest-desk.tsx:1992-1999` lists `Rainfast 6 h` among label facts; no treatment preview warns that rain is expected inside the interval or offers the next label window.
- **No disease-attributed harvest line.** `crop-desk.tsx:1386-1425` says `~n% reported loss · estimate` but does not connect it to a wet week; `harvest-attribution.ts:235-307` names causes generically.
- **No recap.** `season-recap.ts:393-452` has no treated-versus-held tally.
- **Raw ids and target sizes.** `pest-desk.tsx:1521,2059` print `productId`; `field-desk.tsx:367` prints greenhouse `fieldId`; buttons use 10 px text and `size="xs"` (`field-stand-card.tsx:599-608`; `button.tsx:21-31`), below 44 px.
- **Escape.** `action-dialog.tsx:262-271` opens a discard prompt only when dirty and never from the receipt.

## Proposed UX

- **Add a Canopy block to the existing Field desk / Crop desk**, not a new desk. A 14-day strip of humidity and rain above a wetness-hours bar, with the current hours large: `11 leaf-wet hours at 14 °C after a warm humid night (estimate)`. Reuse `MetricGauge` and `NotPublished` (`game-ui.tsx:138-226`); when the engine publishes no hours, say `Leaf wetness not reported`, never 0.
- **Pressure band beside wetness.** Five named steps (low, watch, moderate, high, severe) with colour *and* label, the pressure value tagged `estimate`, and the date the window opened. Replace the two-value meter (`pest-desk.tsx:1666-1714`) with the band, keeping the existing `aria-valuetext` pattern and extending it to the level word plus value.
- **Scout report rows.** Add a report panel per field with disease found, severity, plants sampled and a confidence note; a block that could not be reached keeps a plain sentence. The scout picker groups busy/off-shift scouts with "busy until tomorrow" and defaults to the first free one, reusing `workerOptions` (`src/_astro/src/game/entity-options.ts:34-139`).
- **Treatment dialog.** Preselect the field from the canopy card, show the pressure band, derive acres read-only, offer a product picker with label rate and rainfast interval, and a bounded rate stepper with `L/ac` (`action-fields.ts:566`). Before Review show `Pressure 62 → expected 38 (estimate) · cost $240 · rainfast 6 h · next label window day N`. Warn if rain is expected inside the interval.
- **In-dialog receipt.** Scout and spray end on the existing receipt stage (`action-dialog.tsx:1043-1108`) with field, wetness hours at the time, pressure band before → after and cost posted, plus "Do another field" / "Done" — not a toast.
- **Greenhouse air panel.** Extend `GreenhouseBoard` (`field-desk.tsx:349-438`) with vent and heat setpoint steppers, an effect preview of humidity and disease factor, and a cross-desk alert naming the house, factor and enabling action. Add a text note that glass changes the physics, not just the number.
- **Harvest and recap lines.** In Field performance add `Disease: 11 wet hours, pressure high, treated — quality −9% (estimate)`; in the recap add treated/held/neglected blocks with pressure days.
- **Primary flow:** Field card → canopy strip → pressure band → scout → read report → preview treat or hold → confirm → read receipt → follow to harvest → compare in recap.

## Data and server needs

- Project `leafWetnessHours` and `infectionPressure` with `basis: 'estimate'|'settled'`, crop stage, temperature and window-open day into the field observation; today only `leafWetnessThresholdHours` is projected (`observation.ts:4494-4508`). Engine owns the values (`src/farmbench/engine/agronomy.ts:1610-1611,1980-1981`).
- Project an hourly/daily humidity series with rain; `WeatherDayView` has `relativeHumidityPct` but its `band` omits humidity (`protocol.ts:3702-3706`), and `FieldWeatherOutlookView` has a settled humidity (`protocol.ts:2636-2656`).
- Project a greenhouse `diseaseFactor` with its inputs and an `airQuote` (vent/heat effect) so the effect preview is an engine estimate; `GreenhouseBoard` currently reads a bare number (`field-desk.tsx:396-405`).
- Project scout report fields (found, severity, sampled, confidence, unreachable reason) through a typed desk view rather than generic records; keep the 14-field cap in mind (`records.ts:167,216-232`).
- Add a named `treatmentQuote` so `previewDetails` (`preview-details.ts:20-64`) can carry cost, rainfast, expected pressure reduction and next window with units, labelled estimate.
- Add a decision record (scout/treat/hold) with pressure before/after so the recap can compare; seed keys remain redacted (`preview-details.ts:8,30`).
- Redaction: humidity/field data are session data; keep provenance to the allowlist in `src/_elysia/app/src/redact.ts:25-45`.

## Accessibility

- Keyboard path: field card → canopy → scout/treat → confirm, with `useFocusTrap` (`use-focus-trap.ts:7-59`) restoring focus to the canopy card. Add a plain Escape close with a dirty guard (`action-dialog.tsx:262-271`).
- Pressure, moisture and disease status use icon plus text, never colour alone; the band names its level, and the meter's `aria-valuetext` extends to `moderate, 62`.
- Tabular figures with units for hours, %, °C and money (`pest-desk.tsx:1611,1694`; `field-desk.tsx:377-394`); estimates are visibly tagged and distinct from settled values.
- Reduced motion: the wetness bar snaps to its value and the band cross-fades without sliding; `global.css:216-236` disables keyframe classes.
- Plain 8th-grade copy with first-use tooltips for leaf wetness, infection pressure, rainfast and disease factor; add glossary entries (`glossary.ts` has none).
- 360 px: canopy card, greenhouse card and treatment dialog reflow to one column with no horizontal overflow; band steps and product rows are ≥44 px (current 10 px text and `size="xs"` buttons at `field-stand-card.tsx:599-608`).
- Axe: not run in this static pass. Scan the new dialog for labelled pickers, the band's accessible name, product id removal from player copy and focus return.
- Sound is opt-in and no result is conveyed by sound alone.

## Player mental model and learnability

- **Prerequisites:** humidity and rain wet the leaves; wet leaves plus warmth let disease infect; a fungicide protects for a while and rain can wash it off.
- **Likely misconception:** "If it rained, the crop is fine." The canopy card separates rainfall from wetness hours and names the pressure driver, so rain can be seen opening a window.
- **First success:** scouting after a humid night and watching the band move with the report.
- **Teaching order:** humidity → wetness hours → pressure band → scout → treat → rainfast → greenhouse → harvest reconciliation.
- **Safe practice:** Practice mode on a small block; the first scout is free and sprays are previewed and cancelable before the window closes.

## Usability risks

- **Pressure read as a diagnosis** - prevention: label it an estimate with inputs and make the scout the confirmation path (`pest-desk.tsx:1474,1531` already say no settlement); recovery: the scout report reconciles the band.
- **Spray treated as a guaranteed save** - prevention: preview a cost and an expected reduction range, not a promise; recovery: the harvest line reconciles treated against untreated.
- **Greenhouse spike missed in the field** - prevention: a cross-desk alert naming house, factor and enabling action; recovery: the greenhouse card opens from the alert.
- **Trust risk — pressure number with no source** - prevention: every number names weather inputs and stand stage, and unavailable values say so (`pest-desk.tsx:1558-1560`); recovery: the scout report settles it.
- **Scout option disabled with no visible reason** - prevention: busy/off-shift scouts stay grouped with "busy until tomorrow" (`entity-options.ts:84-115` is the pattern); recovery: nearest window is offered.
- **Missing wetness hours read as dry** - prevention: "not reported" renders distinctly from 0 hours; recovery: the band driver names what is unknown.
- **Rain inside rainfast unnoticed** - prevention: warn before commit and offer the next label window; recovery: the receipt keeps the rainfast interval used.

## Emotional experience and pacing

- **Before:** calm vigilance — a humid forecast and time to act.
- **During:** focused attention as the wetness bar climbs, the scout walks and the spray window narrows.
- **After:** satisfaction at a treated hot spot or the honest weight of a missed window.
- **Peak and ending:** the scout report landing on a high-pressure day is the peak; the harvest line attributing quality and loss is the ending. Remove panic: no flashing red and no auto-spray.

## Juice and feedback moments

- **Wetness bar climbs overnight** (level 2): the bar fills to the new hours with humidity and rain ticks; reduced motion: final bar with the number; sound: soft night insects, opt-in.
- **Scout report lands** (level 2): the report unfolds with a severity stamp and the band steps; decision surface stays calm; reduced motion: static stamp; sound: one paper rustle, opt-in.
- **Spray pass completes** (level 3, earned): a brief protective sheen and the band settles; reduced motion: final band and a 150 ms highlight; sound: one engine pass, opt-in.
- **Rainfast warning** (level 1): the interval chip turns amber with a plain sentence; reduced motion: static chip; sound: none.

## Open questions

- Is a five-step band the right resolution, or does the student need the raw pressure number beside it?
- Should greenhouse humidity share the field pressure model or read as a separate "under glass" factor?
- How early must harvest attribution appear for a humid week to connect with a grade drop?
- Can a scout report carry a confidence note without implying a diagnosis the engine has not settled?

## Acceptance criteria

- [ ] A student can complete scout and treat without reading JSON, a tool name or a product id.
- [ ] Every expensive or irreversible action has a preview and a confirmation and ends in a receipt.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows humidity, rain and leaf-wetness hours as engine values, not a constant or neutral default.
- [ ] Infection pressure is a labelled estimate with its driver, and scouting is the confirmation path.
- [ ] A spray previews cost, rainfast interval and expected pressure reduction before commit.
- [ ] The greenhouse shows its own humidity-driven disease factor plus vent/heat levers with an effect preview.
- [ ] Disease-attributed quality and yield loss appear in the harvest summary and the recap compares treated, held and neglected blocks.
- [ ] Missing wetness hours read `not reported`, distinct from 0; an unavailable greenhouse factor says so.
- [ ] A busy scout is a disabled option grouped with its reason, and the default skips it.
- [ ] The treatment dialog preselects the field, derives acres read-only, uses a product picker with label rate/rainfast and a bounded stepper with `L/ac`.
- [ ] At 360 px the dialog has no horizontal overflow, rows are 44 px, axe reports no serious/critical violations, and Escape returns focus to the canopy card.
- [ ] A test names the behaviour: a spray inside the rainfast interval warns and offers the next window before commit.

## Core dependencies (out of scope)

- Daily humidity, rain and leaf-wetness hours are engine weather and pest model outputs; the UI displays them (`src/farmbench/engine/agronomy.ts:1610-1611,1980-1981`).
- Infection pressure, the greenhouse disease factor and their effect on quality and yield are engine calibration.
- Spray efficacy and rainfast rules are engine authority; the UI shows the window, not its own chemistry.
- Pest advisory and observation alerts come from the engine alert system; the UI presents them with source and time.
